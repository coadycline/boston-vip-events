#!/usr/bin/env python3
"""Build report.html (top picks with thumbnails) and catalog.xlsx from catalog.json. Output is private: it shows guests."""
import argparse, base64, collections, html, io, json, os, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import probe
E = lambda s: html.escape(str(s), quote=True)
CSS = """:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0d0c0a;color:#ece7dc;font:16px/1.55 system-ui,sans-serif}
main{max-width:1180px;margin:auto;padding:40px 20px 80px}h1{font:600 34px/1.15 Georgia,serif;margin:0 0 10px;text-wrap:balance}h2{font:600 23px/1.25 Georgia,serif;margin:52px 0 6px;color:#e3c26f}
p{max-width:72ch;margin:8px 0}.sub{color:#b3ab9b}a{color:#e3c26f}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:20px;margin-top:18px}
.v .grid,.grid.v{grid-template-columns:repeat(auto-fill,minmax(330px,1fr))}article{background:#171511;border-radius:8px;overflow:hidden;display:flex;flex-direction:column}
article img{width:100%;height:300px;object-fit:contain;background:#050504;display:block}.v article img{height:220px}.b{padding:12px 14px 14px}.b strong{display:block}.b p{font-size:14.5px;margin:6px 0}
.m{font-size:13.5px;color:#b3ab9b}.s{font-variant-numeric:tabular-nums;color:#e3c26f}.t{overflow-x:auto;margin-top:14px}table{border-collapse:collapse;width:100%;font-size:14.5px}
th,td{text-align:left;padding:8px 12px 8px 0;border-bottom:1px solid #2b2822;vertical-align:top}th{color:#b3ab9b;font-weight:600}td.n{font-variant-numeric:tabular-nums;white-space:nowrap}"""
BLOCK = ("Rights hold", "Do not use")


def pick(rows, kind, n, per_night=2):
    """Best scores, at most per_night per night, one per night+subject, one per duplicate group, no Live Photo clips."""
    out, nights, seen = [], collections.Counter(), set()
    for r in sorted((r for r in rows if r["kind"] == kind and r["score"] != "" and r["status"] not in BLOCK and not r["live_photo_of"]),
                    key=lambda r: (-r["score"], r["event_confidence"] != "High", r["created_et"])):
        keys = {(r["night"], r["subject"])} | ({r["duplicate_group"]} - {""})
        if nights[r["night"]] >= per_night or keys & seen: continue
        out.append(r); nights[r["night"]] += 1; seen |= keys
        if len(out) == n: break
    return out


def thumb(path, video):
    if not path or not os.path.exists(path): return ""
    fr = (probe.probe_video(path, 3) if video else probe.probe_photo(path))[1]
    h = 440 if video else 620
    fr = [ImageOps.contain(f, (560, h)) for f in fr]
    s = Image.new("RGB", (sum(f.width for f in fr)+6*(len(fr)-1), max(f.height for f in fr)), "#050504"); x = 0
    for f in fr: s.paste(f, (x, 0)); x += f.width+6
    b = io.BytesIO(); s.save(b, "JPEG", quality=80); return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()


def card(r, img):
    link = f'<a href="{E(r["url"])}">{E(r["title"])}</a>' if r["url"].startswith("https://drive.google.com/") else E(r["title"])
    im = f'<img src="{img}" alt="{E(r["description"])}">' if img else ""
    dur = f', {r["duration_s"]} s' if r["duration_s"] != "" else ""
    return (f'<article>{im}<div class="b"><strong><span class="s">{r["score"]}</span> {E(r["event"])}</strong><p>{E(r["description"])}</p>'
            f'<div class="m">{E(r["venue"])} (venue {E(r["venue_confidence"].lower())}, event {E(r["event_confidence"].lower())} confidence)<br>'
            f'{E(r["night"])}, {E(r["orientation"])}{dur}<br>{E(r["status"])}: {E(r["flags"] or "none noted")}<br>{link}</div></div></article>')


def table(head, body):
    return '<div class="t"><table><tr>' + "".join(f"<th>{E(h)}</th>" for h in head) + "</tr>" + "".join(
        "<tr>" + "".join(f'<td class="n">{E(c)}</td>' if isinstance(c, (int, float)) else f"<td>{E(c)}</td>" for c in b) + "</tr>" for b in body) + "</table></div>"


def nights(rows):
    g = collections.defaultdict(list)
    for r in rows: g[r["night"], r["venue"], r["event"]].append(r)
    L = ["Unknown", "Low", "Medium", "High"]; top = lambda x, c: max((r[c] for r in x), key=L.index)
    return [[n, v, top(x, "venue_confidence"), e, top(x, "event_confidence"), len(x), sum(r["score"] != "" for r in x),
             max((r["score"] for r in x if r["score"] != ""), default="")] for (n, v, e), x in sorted(g.items())]


def write_html(rows, files, title, n, out):
    P, V = pick(rows, "photo", n), pick(rows, "video", n)
    with ThreadPoolExecutor(4) as ex: im = dict(ex.map(lambda r: (r["id"], thumb(files.get(r["id"]), r["kind"] == "video")), P+V))
    seen = [r for r in rows if r["score"] != ""]; st = collections.Counter(r["status"] for r in seen)
    cov = [[k.capitalize(), c, sum(1 for r in rows if r["coverage"] == k and r["kind"] == "photo"), sum(1 for r in rows if r["coverage"] == k and r["kind"] == "video")]
           for k, c in collections.Counter(r["coverage"] for r in rows).most_common()]
    hold = [[r["score"], r["title"], r["description"], r["flags"]] for r in sorted(seen, key=lambda r: -r["score"]) if r["status"] == "Rights hold"][:15]
    h = f"""<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{E(title)}</title><style>{CSS}</style><main>
<h1>{E(title)}</h1><p>{len(seen)} of {len(rows)} files were opened and scored. The other {len(rows)-len(seen)} are listed with an inferred event and no score. Nothing in Drive was changed.</p>
{table(["Coverage", "Files", "Photos", "Videos"], cov)}
<p class="sub">Videos were judged from four still frames each. Motion between frames and sound were not reviewed.</p>
<h2>Top photos</h2><p class="sub">Score out of 100. At most two picks per night, so one event does not fill the list.</p><div class="grid">{"".join(card(r, im[r["id"]]) for r in P)}</div>
<h2>Top videos</h2><p class="sub">Each strip shows three moments from the clip. Two-second Live Photo clips are left out because the matching photo is the better asset.</p><div class="grid v">{"".join(card(r, im[r["id"]]) for r in V)}</div>
<h2>Before anything is published</h2><p>These notes come from what is visible. They are prompts for a person to check, not legal clearance.</p>
{table(["Status", "Scored files", "What it means"], [[k, st[k], m] for k, m in (("No flag seen", "Nothing obvious in frame. A normal check still applies."), ("Check licence", "Team marks, performers, sponsors or audible music may need permission for paid use."), ("Needs consent", "A recognisable person, a possible minor, a presenter, or a licence plate is visible."), ("Rights hold", "Looks professionally shot or taken from elsewhere. Find the owner first."), ("Do not use", "Watermark, screenshot, private details, expired offer or off topic.")) if st[k]])}
<h2>Strong images on rights hold</h2><p class="sub">Not in the picks above until someone confirms who owns them.</p>{table(["Score", "File", "Picture", "Why"], hold)}
<h2>Events by night</h2><p class="sub">Confidence shown is the best for that night. Files nobody opened are capped at medium.</p>{table(["Night", "Venue", "Venue confidence", "Event", "Event confidence", "Files", "Opened", "Best score"], nights(rows))}
</main></html>"""
    open(out, "w", encoding="utf-8").write(h); return P, V


def write_xlsx(rows, picks, out):
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment
    wb = Workbook(); wb.remove(wb.active)
    safe = lambda v: "'" + v if isinstance(v, str) and v[:1] in "=+-@" else v
    def sheet(name, head, body, wide):
        w = wb.create_sheet(name); w.append(head); [w.append([safe(c) for c in b]) for b in body]
        for c in w[1]: c.font = Font(bold=True, color="E3C26F"); c.fill = PatternFill("solid", fgColor="171511")
        w.freeze_panes = "A2"; w.auto_filter.ref = w.dimensions
        for i, h in enumerate(head):
            w.column_dimensions[w.cell(1, i+1).column_letter].width = wide.get(h, 15)
            if h == "url":
                for r in range(2, w.max_row+1):
                    if w.cell(r, i+1).value: w.cell(r, i+1).hyperlink = w.cell(r, i+1).value
    wide = {"id": 36, "title": 30, "event": 38, "description": 60, "class_basis": 50, "evidence": 40, "flags": 36, "url": 40, "proposed_name": 60, "proposed_folder": 32, "coverage": 34, "venue": 18}
    cut = ["score", "kind", "title", "event", "event_confidence", "status", "description", "flags", "proposed_folder", "url"]
    sheet("Top picks", cut, [[r[c] for c in cut] for r in picks], wide)
    sheet("All media", list(rows[0]), [list(r.values()) for r in rows], wide)
    q = ["review_priority", "kind", "title", "night", "event", "event_confidence", "size_mb", "coverage", "url"]
    sheet("Review next", q, [[r[c] for c in q] for r in sorted((r for r in rows if r["score"] == ""), key=lambda r: ("High Medium Low".split().index(r["review_priority"]), r["created_et"]))], wide)
    sheet("Nights", ["night", "venue", "venue_confidence", "event", "event_confidence", "files", "opened", "best_score"], nights(rows), wide)
    wb.save(out)


def main():
    a = argparse.ArgumentParser(); [a.add_argument("--"+x, required=True) for x in ("catalog", "files", "out")]
    a.add_argument("--title", default="Media review"); a.add_argument("--top", type=int, default=12); a = a.parse_args()
    rows = json.load(open(a.catalog)); files = json.load(open(a.files)); os.makedirs(a.out, exist_ok=True)
    P, V = write_html(rows, files, a.title, a.top, os.path.join(a.out, "report.html"))
    write_xlsx(rows, P+V, os.path.join(a.out, "catalog.xlsx"))
    for r in P+V: print(r["score"], r["kind"], r["night"], r["status"], r["title"][:20], r["description"][:70])


if __name__ == "__main__": sys.exit(main())
