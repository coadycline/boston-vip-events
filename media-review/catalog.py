#!/usr/bin/env python3
"""Merge inventory, probe results, visual reviews and events into one catalog (JSON + CSV).

Nothing here talks to Drive: it proposes, it never moves or edits. A file nobody looked
at gets no score, only a review priority, so guesses cannot pass for findings.
"""
import argparse, collections, csv, json, os, re, sys
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

LEVEL = ["Unknown", "Low", "Medium", "High"]
HERE = os.path.dirname(os.path.abspath(__file__))
COLS = ["id", "title", "kind", "size_mb", "created_et", "night", "coverage", "venue", "venue_confidence", "event",
        "event_confidence", "class_basis", "subject", "description", "score", "tier", "status", "flags", "evidence",
        "review_priority", "duplicate_group", "live_photo_of", "proposed_folder", "proposed_name", "captured", "camera", "width",
        "height", "orientation", "duration_s", "fps", "codec", "sharpness", "brightness", "gps_present", "url"]


def load_reviews(paths):
    out = {}
    for p in paths:
        for n, line in enumerate(open(p, encoding="utf-8"), 1):
            if not line.strip() or line.startswith("#"): continue
            r = line.rstrip("\n").split("\t")
            if len(r) != 7: raise ValueError(f"{p}:{n}: expected 7 columns, got {len(r)}")
            c, f = int(r[3]), int(r[4])
            if not (0 <= c <= 5 and 0 <= f <= 5): raise ValueError(f"{p}:{n}: scores must be 0-5")
            if r[0] in out: raise ValueError(f"{p}:{n}: {r[0]} reviewed twice")
            out[r[0]] = {"subject": r[1], "description": r[2], "comp": c, "fit": f,
                         "flags": [x for x in r[5].split(",") if x], "evidence": r[6]}
    return out


def local(created, cfg):
    return datetime.fromisoformat(created.replace("Z", "+00:00")).astimezone(ZoneInfo(cfg["timezone"]))


def night_of(t, cfg):
    return (t - timedelta(hours=cfg["night_rollover_hour"])).strftime("%Y-%m-%d")


def technical(p):
    """0-1 from measured resolution, sharpness and exposure. Unknown is neutral."""
    if not p or "error" in p: return .5
    short = min(p["width"], p["height"])
    res = 1 if short >= 1080 else .7 if short >= 720 else .3
    sharp = min(1, p["sharpness"]/150)
    expo = 1 if 35 <= p["brightness"] <= 190 and p["clipped_pct"] < 12 else .5
    return .45*res + .3*sharp + .25*expo


def score(r, p, cfg):
    w = cfg["weights"]
    s = w["composition"]*r["comp"]/5 + w["brand_fit"]*r["fit"]/5 + w["technical"]*technical(p)
    s += w["vertical"]*(bool(p) and p.get("orientation") == "portrait")
    s += w["content_gap"]*(r["subject"] in cfg["gap_subjects"])
    s -= sum(cfg["penalties"].get(f, 0) for f in r["flags"])
    return max(0, min(100, round(s)))


def status(flags, cfg):
    f = set(flags)
    if f & set(cfg["do_not_use"]): return "Do not use"
    if f & set(cfg["rights_hold"]): return "Rights hold"
    if f & set(cfg["consent"]): return "Needs consent"
    if f & set(cfg["licence_check"]): return "Check licence"
    return "No flag seen"


def classify(fid, title, t, night, rev, ev, cfg):
    e = ev.get("files", {}).get(fid)
    if e: return e["venue"], e["venue_conf"], e["event"], e["event_conf"], "file-specific: " + e.get("basis", "")
    e = next((x for x in ev.get("nights", {}).get(night, []) if x.get("from", 0) <= t.hour < x.get("to", 24)), None)
    if not e: return "Unknown", "Unknown", "Unknown", "Unknown", "no event evidence for this date"
    vc, ec = LEVEL.index(e["venue_conf"]), LEVEL.index(e["event_conf"])
    if rev:
        if re.search(cfg["weak_evidence"], rev["evidence"], re.I):
            vc, ec, how = min(vc, 2), min(ec, 2), "viewed, but the venue or event rests on same-night files"
        else: how = "viewed; visible evidence"
    else:
        camera = bool(re.match(r"IMG_\d+", title))
        cap = 2 if camera and not e.get("mixed") else 1
        vc, ec = min(vc, cap), min(ec, cap)
        how = "not viewed; inferred from date" + ("" if camera else "; file name suggests a later export")
    return e["venue"], LEVEL[vc], e["event"], LEVEL[ec], f"{how}. {e.get('basis', '')}"


def duplicates(media, probe):
    """Groups by identical size+type, or near-identical picture hash on the same kind of file."""
    parent = {k: k for k in media}
    def find(x):
        while parent[x] != x: parent[x] = parent[parent[x]]; x = parent[x]
        return x
    by = collections.defaultdict(list)
    for k, m in media.items(): by[m["mimeType"], m["fileSize"]].append(k)
    for g in by.values():
        for k in g[1:]: parent[find(k)] = find(g[0])
    h = [(k, int(p["dhash"], 16), media[k]["mimeType"].startswith("video")) for k, p in probe.items()
         if k in media and p.get("dhash") and bin(int(p["dhash"], 16)).count("1") > 6]
    for i, (a, x, v) in enumerate(h):
        for b, y, u in h[i+1:]:
            if v == u and bin(x ^ y).count("1") <= 3: parent[find(a)] = find(b)
    g = collections.defaultdict(list)
    for k in media: g[find(k)].append(k)
    return {k: f"D{n:02d}" for n, m in enumerate((m for m in g.values() if len(m) > 1), 1) for k in m}


def destination(subject, stat, cfg):
    if stat == "Do not use": return "Hold: do not publish"
    if stat == "Rights hold": return "Hold: rights check"
    d = cfg["destinations"]
    if "food" in subject or "drinks" in subject: return d["food"]
    return next((v for k, v in d.items() if subject.startswith(k)), d["default"])


def build(inv, probe, reviews, events, cfg, limit_bytes):
    media = {k: m for k, m in inv.items() if m["mimeType"].startswith(("image/", "video/"))}
    unknown = [k for k in reviews if k not in media]
    if unknown: raise ValueError(f"reviews for files not in the inventory: {unknown[:3]}")
    dup = duplicates(media, probe); best = collections.defaultdict(int); rows = []
    stem = lambda m: (os.path.splitext(m["title"])[0], m["createdTime"][:15])
    stills = {stem(m): m["title"] for m in media.values() if m["mimeType"].startswith("image")}
    for k, r in reviews.items():
        best[night_of(local(media[k]["createdTime"], cfg), cfg)] = max(
            best[night_of(local(media[k]["createdTime"], cfg), cfg)], score(r, probe.get(k), cfg))
    for k, m in sorted(media.items(), key=lambda x: x[1]["createdTime"]):
        t = local(m["createdTime"], cfg); n = night_of(t, cfg); r = reviews.get(k); p = probe.get(k) or {}
        video = m["mimeType"].startswith("video"); big = int(m["fileSize"]) > limit_bytes
        venue, vc, event, ec, basis = classify(k, m["title"], t, n, r, events, cfg)
        row = dict.fromkeys(COLS, "")
        row.update(id=k, title=m["title"], kind="video" if video else "photo", size_mb=round(int(m["fileSize"])/1e6, 1),
                   created_et=t.strftime("%Y-%m-%d %H:%M"), night=n, venue=venue, venue_confidence=vc, event=event,
                   event_confidence=ec, class_basis=basis, url=m.get("viewUrl", ""), duplicate_group=dup.get(k, ""), live_photo_of=stills.get(stem(m), "") if video else "",
                   coverage=("viewed: 4 frames" if video else "viewed: full image") if r else "listed only: over download limit" if big else "listed only: not opened")
        if r:
            s, st = score(r, p, cfg), status(r["flags"], cfg)
            tier = "Reject" if st == "Do not use" else next((a for a, v in cfg["tiers"].items() if s >= v), "Reject")
            row.update(subject=r["subject"], description=r["description"], score=s, tier=tier, status=st,
                       flags=", ".join(r["flags"]), evidence=r["evidence"],
                       proposed_folder=destination(r["subject"], st, cfg))
            slug = re.sub(r"[^A-Za-z0-9]+", "-", f"{venue}_{event}_{r['subject']}".replace("Unknown", "Unconfirmed"))[:90].strip("-")
            row["proposed_name"] = f"{n}_{slug}_{k[:6]}{os.path.splitext(m['title'])[1].lower()}"
        else:
            row["review_priority"] = "High" if best[n] >= cfg["tiers"]["A"] else "Medium" if best[n] >= cfg["tiers"]["B"] or not best[n] else "Low"
            row["proposed_folder"] = "Not proposed until viewed"
        if p and "error" not in p:
            row.update({c: p.get(c, "") for c in ("camera", "width", "height", "orientation", "duration_s", "fps", "codec", "sharpness", "brightness")})
            row.update(captured=p.get("captured_local", ""), gps_present="yes" if p.get("gps") else "no")
        rows.append(row)
    return rows


def main():
    a = argparse.ArgumentParser()
    for x in ("inventory", "probe", "events", "out"): a.add_argument("--"+x, required=True)
    a.add_argument("--reviews", nargs="+", required=True); a.add_argument("--config", default=os.path.join(HERE, "config.json"))
    a.add_argument("--limit-bytes", type=int, default=10*1024*1024)
    a = a.parse_args(); J = lambda p: json.load(open(p, encoding="utf-8"))
    rows = build(J(a.inventory), J(a.probe), load_reviews(a.reviews), J(a.events), J(a.config), a.limit_bytes)
    os.makedirs(a.out, exist_ok=True)
    json.dump(rows, open(os.path.join(a.out, "catalog.json"), "w"), indent=1)
    with open(os.path.join(a.out, "catalog.csv"), "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, COLS); w.writeheader(); w.writerows(rows)
    for c in ("coverage", "tier", "status", "venue_confidence", "event_confidence"):
        print(c, dict(collections.Counter(r[c] or "-" for r in rows)))


if __name__ == "__main__": sys.exit(main())
