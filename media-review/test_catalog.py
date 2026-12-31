import json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import catalog as c, ingest, report
CFG = json.load(open(os.path.join(c.HERE, "config.json")))
P = {"width": 3024, "height": 4032, "orientation": "portrait", "sharpness": 300, "brightness": 90, "clipped_pct": 1, "dhash": "f0f0aa55f0f0aa55"}
M = lambda t="2022-01-02T03:00:00Z", **k: {"title": "IMG_1.JPG", "mimeType": "image/jpeg", "createdTime": t, "fileSize": "100", **k}
R = lambda **k: {"subject": "suite-food", "description": "x", "comp": 5, "fit": 5, "flags": [], "evidence": "sign", **k}
EV = {"nights": {"2022-01-01": [{"venue": "V", "venue_conf": "High", "event": "E", "event_conf": "High"}]}}
B = lambda inv, probe={}, rev={}, ev=EV: c.build(inv, probe, rev, ev, CFG, 10_000_000)

class T(unittest.TestCase):
    def test_late_night_belongs_to_previous_day(self):
        self.assertEqual(c.night_of(c.local("2022-05-15T04:12:00Z", CFG), CFG), "2022-05-14")
    def test_unviewed_never_scored_or_high(self):
        r = B({"a": M()})[0]
        self.assertEqual((r["score"], r["tier"], r["event_confidence"]), ("", "", "Medium"))
    def test_export_name_lowers_confidence(self):
        self.assertEqual(B({"a": M(title="8e64.mov")})[0]["event_confidence"], "Low")
    def test_viewed_strong_and_weak_evidence(self):
        self.assertEqual(B({"a": M()}, {"a": P}, {"a": R()})[0]["event_confidence"], "High")
        self.assertEqual(B({"a": M()}, {"a": P}, {"a": R(evidence="same night")})[0]["event_confidence"], "Medium")
    def test_no_event_is_unknown(self):
        self.assertEqual(B({"a": M("2030-01-02T03:00:00Z")})[0]["event"], "Unknown")
    def test_perfect_is_100_and_watermark_rejected(self):
        self.assertEqual(c.score(R(), P, CFG), 100)
        r = B({"a": M()}, {"a": P}, {"a": R(flags=["third-party-watermark"])})[0]
        self.assertEqual((r["tier"], r["status"]), ("Reject", "Do not use"))
    def test_strictest_status_wins(self):
        self.assertEqual(c.status(["team-ip", "guest-face"], CFG), "Needs consent")
        self.assertEqual(c.status(["guest-face", "third-party-likely"], CFG), "Rights hold")
    def test_duplicates(self):
        d = c.duplicates({"a": M(), "b": M(), "z": M(fileSize="7")}, {})
        self.assertEqual(d["a"], d["b"]); self.assertNotIn("z", d)
    def test_live_photo_clip_is_paired_and_not_picked(self):
        rows = B({"a": M(), "v": M(title="IMG_1.mov", mimeType="video/quicktime", fileSize="5")}, {}, {"v": R()})
        self.assertEqual({r["id"]: r["live_photo_of"] for r in rows}, {"a": "", "v": "IMG_1.JPG"})
        self.assertEqual(report.pick(rows, "video", 5), [])
    def test_bad_review_rows_rejected(self):
        for line in ("a\tb\n", "a\ts\td\t9\t1\t\te\n"):
            with tempfile.NamedTemporaryFile("w", suffix=".tsv", delete=False) as f: f.write(line)
            with self.assertRaises(ValueError): c.load_reviews([f.name])
            os.unlink(f.name)
    def test_review_for_missing_file_rejected(self):
        with self.assertRaises(ValueError): B({"a": M()}, {}, {"nope": R()})

    def test_ingest_checks_size_and_paths(self):
        with tempfile.TemporaryDirectory() as d:
            open(os.path.join(d, "a.jpg"), "w").write("abc")
            it = lambda **k: {"Path": "a.jpg", "Name": "a.jpg", "Size": 3, "ModTime": "2022-01-02T03:00:00Z", "ID": "x", "MimeType": "image/jpeg", **k}
            inv, files, bad = ingest.convert([it(), it(ID="y", Size=9)], d)
            self.assertEqual((set(inv), set(files), bad), ({"x", "y"}, {"x"}, ["a.jpg"]))
            with self.assertRaises(ValueError): ingest.convert([it(Path="../a.jpg")], d)
            self.assertEqual(B(inv)[0]["coverage"], "listed only: not opened")
    def test_picks_skip_holds_and_limit_each_night(self):
        inv = {k: M(fileSize=str(n)) for n, k in enumerate("abcde")}
        rev = {k: R(subject=s, flags=f) for k, s, f in (("a", "suite-food", []), ("b", "suite-food", []), ("c", "game-bowl", []), ("d", "show-stage", []), ("e", "seat-view", ["third-party-likely"]))}
        got = report.pick(B(inv, {}, rev), "photo", 9)
        self.assertEqual(len(got), 2); self.assertEqual(len({r["subject"] for r in got}), 2); self.assertNotIn("e", [r["id"] for r in got])

if __name__ == "__main__": unittest.main()
