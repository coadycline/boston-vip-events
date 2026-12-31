#!/usr/bin/env python3
"""Turn a read-only rclone listing into the inventory and file map used by the other steps.

  rclone lsjson REMOTE: --files-only --drive-use-created-date > lsjson.json
  ingest.py --lsjson lsjson.json --local ./originals --out ./data
Files missing locally, or whose size differs from Drive, are reported and left out of files.json.
"""
import argparse, json, mimetypes, os, sys
mimetypes.add_type("image/heic", ".heic")


def convert(items, root):
    inv, files, bad = {}, {}, []
    base = os.path.realpath(root)
    for i in items:
        if i.get("IsDir"): continue
        fid = i.get("ID")
        if not fid: raise ValueError(f"no Drive ID for {i.get('Path')}: is this a Google Drive remote?")
        mime = i.get("MimeType") or mimetypes.guess_type(i["Name"])[0] or "application/octet-stream"
        inv[fid] = {"title": i["Name"], "mimeType": mime.split(";")[0], "createdTime": i["ModTime"], "fileSize": str(i["Size"]),
                    "viewUrl": f"https://drive.google.com/file/d/{fid}/view"}
        p = os.path.realpath(os.path.join(base, i["Path"]))
        if not p.startswith(base + os.sep): raise ValueError(f"unsafe path: {i['Path']}")
        if os.path.isfile(p) and os.path.getsize(p) == i["Size"]: files[fid] = p
        else: bad.append(i["Path"])
    return inv, files, bad


def main():
    a = argparse.ArgumentParser(); [a.add_argument("--"+x, required=True) for x in ("lsjson", "local", "out")]
    a = a.parse_args(); inv, files, bad = convert(json.load(open(a.lsjson, encoding="utf-8")), a.local)
    os.makedirs(a.out, exist_ok=True)
    json.dump(inv, open(os.path.join(a.out, "inventory.json"), "w"), indent=1)
    json.dump(files, open(os.path.join(a.out, "files.json"), "w"), indent=1)
    print(f"{len(inv)} listed, {len(files)} verified locally, {len(bad)} missing or wrong size (same-named files need a second pass)")
    for b in bad[:20]: print("  ", b)


if __name__ == "__main__": sys.exit(main())
