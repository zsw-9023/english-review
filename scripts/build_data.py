# -*- coding: utf-8 -*-
"""Bundle course.json + optional listening.json / reading_practice.json into js/data.js."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

def load(name, default):
    p = DATA / name
    if p.exists():
        return json.loads(p.read_text(encoding="utf-8"))
    return default

course = json.loads((DATA / "course.json").read_text(encoding="utf-8"))

# Merge optional listening sets
listening = load("listening.json", None)
if listening:
    course["listening"] = listening
else:
    course.setdefault("listening", {"status": "pending", "sets": []})

reading = load("reading_practice.json", None)
if reading:
    course["readingPractice"] = reading

writing_samples = load("writing_samples.json", None)
if writing_samples:
    course.setdefault("writing", {})["samples"] = writing_samples.get("samples", [])

out = ROOT / "js" / "data.js"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text("window.COURSE_DATA = " + json.dumps(course, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8")
print("wrote", out, f"({out.stat().st_size} bytes)")
