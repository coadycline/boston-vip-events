# Media review workflow

Sorts a large Drive folder of photos and videos into a scored, searchable catalog.
It only reads. Moves and renames are written down as proposals; no script here can change Drive.

**This repository is public.** Keep the catalog, reports, event list, folder IDs and media in `data/` and `out/`, which git ignores.

## Setup

Needs Python 3.10+, `ffmpeg` and `rclone`.

```bash
pip install -r requirements.txt
```

Create an rclone Google Drive remote with the `drive.readonly` scope and the folder's ID as its root folder. The examples call it `vault:`.

## Run

1. List and copy. This route has no 10 MiB limit, unlike the Claude Drive connector. It has been unit-tested on sample listings, not yet run against a live Drive.

```bash
mkdir -p data && rclone lsjson vault: --files-only --drive-use-created-date > data/lsjson.json
```

```bash
rclone copy vault: originals --transfers 4
```

```bash
python3 ingest.py --lsjson data/lsjson.json --local originals --out data
```

2. Read metadata and build contact sheets. `sheet-index.json` maps each sheet number to a Drive ID. Without `--sheets`, a rerun skips files already done.

```bash
python3 -I probe.py --files data/files.json --inventory data/inventory.json --out data/probe --sheets
```

3. Look at the sheets (a person or Claude) and add one line per file to `data/reviews.tsv`, separated by tabs:
   `Drive ID, subject, description, composition 0-5, brand fit 0-5, flags (comma separated), evidence`.
   In evidence, write what is visible (a sign, a scoreboard). Write "same night" when the event is only inferred. Never name a person from their face.

4. Write `data/events.json`. `from` and `to` are optional local hours for days with two events. `files` overrides one file, for example an old clip exported later.

```json
{"nights": {"2030-01-05": [{"venue": "Example Arena", "venue_conf": "High", "event": "Home v Away", "event_conf": "Medium", "basis": "Public schedule", "from": 0, "to": 24}]},
 "files": {}}
```

5. Build the catalog and report.

```bash
python3 catalog.py --inventory data/inventory.json --probe data/probe/probe.json --events data/events.json --reviews data/reviews.tsv --out out
```

```bash
python3 report.py --catalog out/catalog.json --files data/files.json --out out
```

## How to read the results

- **Score (0-100):** composition 30, brand fit 40, measured quality 15, vertical 5, fills a content gap 10, minus penalties. Change these in `config.json`. Tiers: A 80+, B 65+, C 45+.
- **Files nobody opened** get no score, only a review priority. Their event confidence is capped at medium, or low when the file name suggests a later export.
- **Confidence:** high needs visible evidence in that file; medium rests on the date or same-night files.
- **Status** shows the strictest flag: do not use, rights hold, needs consent, check licence. These are prompts for a person, not legal clearance.
- **Nights** run until 5 a.m. local time, so a late show stays with its own date.

## Before moving anything

`proposed_folder` and `proposed_name` are suggestions. Get approval, keep the catalog as the undo record, and test on ten files first.

## Test

```bash
python3 test_catalog.py
```
