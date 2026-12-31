#!/usr/bin/env python3
"""Read capture metadata and quality metrics from local copies; build contact sheets.

Usage: probe.py --files files.json --inventory inventory.json --out DIR [--sheets]
files.json maps Drive file ID -> local path. Local copies are only ever read.
"""
import argparse, json, math, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageOps, ExifTags
try:
    import pillow_heif; pillow_heif.register_heif_opener()
except ImportError:
    pillow_heif = None


def metrics(im):
    g = np.asarray(ImageOps.contain(im.convert("L"), (1024, 1024)), dtype=np.float32)
    lap = -4*g[1:-1, 1:-1] + g[:-2, 1:-1] + g[2:, 1:-1] + g[1:-1, :-2] + g[1:-1, 2:]
    return {"sharpness": round(float(lap.var()), 1), "brightness": round(float(g.mean()), 1),
            "clipped_pct": round(float((g > 250).mean()*100), 1),
            "dark_pct": round(float((g < 16).mean()*100), 1)}


def dhash(im):
    a = np.asarray(im.convert("L").resize((9, 8), Image.LANCZOS), dtype=np.int16)
    return "%016x" % int("".join("1" if b else "0" for b in (a[:, 1:] > a[:, :-1]).flatten()), 2)


def probe_photo(path):
    with Image.open(path) as im:
        ex = im.getexif(); sub = ex.get_ifd(ExifTags.IFD.Exif); gps = ex.get_ifd(ExifTags.IFD.GPSInfo)
        out = {"width": im.width, "height": im.height, "camera": str(ex.get(272, "") or ""),
               "software": str(ex.get(305, "") or ""), "captured_local": str(sub.get(36867, "") or ""),
               "utc_offset": str(sub.get(36881, "") or "")}
        if gps.get(2) and gps.get(4):
            dec = lambda v, r, neg: round((-1 if r == neg else 1)*sum(float(x)/60**i for i, x in enumerate(v)), 5)
            try:
                la, lo = dec(gps[2], gps.get(1), "S"), dec(gps[4], gps.get(3), "W")
                if not any(map(math.isnan, (la, lo))): out["gps"] = [la, lo]
            except (TypeError, ZeroDivisionError, ValueError): pass
        im = ImageOps.exif_transpose(im).convert("RGB")
        out["orientation"] = "portrait" if im.height > im.width else "landscape"
        out.update(metrics(im)); out["dhash"] = dhash(im)
        return out, [ImageOps.contain(im, (900, 900))]


def probe_video(path, n=4):
    r = subprocess.run(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", path],
                       capture_output=True, text=True, timeout=60)
    d = json.loads(r.stdout or "{}")
    v = next(s for s in d["streams"] if s["codec_type"] == "video")
    tags = d["format"].get("tags", {}); dur = float(d["format"].get("duration", 0))
    rot = next((abs(int(s["rotation"])) for s in v.get("side_data_list", []) if "rotation" in s), 0)
    w, h = (v["height"], v["width"]) if rot in (90, 270) else (v["width"], v["height"])
    num, den = map(int, v["avg_frame_rate"].split("/"))
    out = {"width": w, "height": h, "orientation": "portrait" if h > w else "landscape", "duration_s": round(dur, 2),
           "fps": round(num/den, 1) if den else None, "codec": v["codec_name"],
           "audio": any(s["codec_type"] == "audio" for s in d["streams"]),
           "camera": tags.get("com.apple.quicktime.model", ""), "software": tags.get("com.apple.quicktime.software", ""),
           "captured_local": tags.get("com.apple.quicktime.creationdate", "") or tags.get("creation_time", "")}
    loc = tags.get("com.apple.quicktime.location.ISO6709", "")
    if loc:
        import re
        m = re.match(r"([+-][\d.]+)([+-][\d.]+)", loc)
        if m: out["gps"] = [float(m[1]), float(m[2])]
    frames = []
    for i in range(n):
        p = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{dur*(i+.5)/n:.2f}", "-i", path, "-frames:v", "1",
                            "-vf", "scale='min(900,iw)':-2", "-f", "image2pipe", "-c:v", "png", "-"],
                           capture_output=True, timeout=90)
        if p.stdout:
            import io
            frames.append(Image.open(io.BytesIO(p.stdout)).convert("RGB"))
    if not frames: raise ValueError("no frame decoded")
    m = [metrics(f) for f in frames]
    out.update({k: round(float(np.median([x[k] for x in m])), 1) for k in m[0]}); out["dhash"] = dhash(frames[len(frames)//2])
    return out, frames


def sheet(cells, path, cols, cell):
    rows = math.ceil(len(cells)/cols); W, H = cell
    s = Image.new("RGB", (cols*W, rows*(H+18)), "#111"); d = ImageDraw.Draw(s)
    for i, (label, frames) in enumerate(cells):
        x, y = i % cols*W, i//cols*(H+18)
        fw = W//len(frames)
        for j, f in enumerate(frames):
            t = ImageOps.contain(f, (fw-2, H)); s.paste(t, (x+j*fw+(fw-t.width)//2, y+18+(H-t.height)//2))
        d.text((x+4, y+3), label, fill="#ffd36b")
    s.save(path, quality=86)


def main():
    a = argparse.ArgumentParser(); a.add_argument("--files", required=True); a.add_argument("--inventory", required=True)
    a.add_argument("--out", required=True); a.add_argument("--sheets", action="store_true")
    a = a.parse_args()
    files = json.load(open(a.files)); inv = json.load(open(a.inventory)); os.makedirs(a.out, exist_ok=True)
    pj = os.path.join(a.out, "probe.json"); done = json.load(open(pj)) if os.path.exists(pj) else {}

    def one(fid):
        video = inv[fid]["mimeType"].startswith("video")
        try: out, fr = (probe_video if video else probe_photo)(files[fid]); return fid, out, fr
        except Exception as e: return fid, {"error": f"{type(e).__name__}: {e}"[:200]}, []
    todo = [f for f in files if f in inv and (a.sheets or f not in done or "error" in done[f])]
    todo.sort(key=lambda f: inv[f]["createdTime"])
    with ThreadPoolExecutor(4) as ex: res = list(ex.map(one, todo))
    done.update({f: o for f, o, _ in res}); json.dump(done, open(pj, "w"), indent=1)
    if a.sheets:
        for name, video, per, cols, cell in (("video", True, 12, 2, (760, 330)), ("photo", False, 12, 4, (400, 400))):
            c = [(f"{i} {inv[f]['title'][:24]} {inv[f]['createdTime'][:16]}Z", fr)
                 for i, (f, o, fr) in enumerate(res) if fr and inv[f]["mimeType"].startswith("video") == video]
            for k in range(0, len(c), per): sheet(c[k:k+per], os.path.join(a.out, f"sheet-{name}-{k//per+1:02d}.jpg"), cols, cell)
        json.dump({i: f for i, (f, _, _) in enumerate(res)}, open(os.path.join(a.out, "sheet-index.json"), "w"), indent=1)
    bad = {f: o["error"] for f, o, _ in res if "error" in o}
    print(f"probed {len(res)}, failed {len(bad)}"); [print(" ", inv[f]["title"], e) for f, e in bad.items()]


if __name__ == "__main__": sys.exit(main())
