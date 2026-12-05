"""Diagnose why /api/timetable/<career> 404s for some advertised courses."""
import os
import sys

ROOT = r"C:\Users\Admin\Downloads\Miro-Fish-main\Miro-Fish-main"
sys.path.insert(0, os.path.join(ROOT, "backend", "app", "boi-rsu"))

import boirsu  # noqa: E402

print("=== boirsu.CAREER_ROADMAPS (the slugs the API can resolve) ===")
for slug, rm in boirsu.CAREER_ROADMAPS.items():
    months = len(rm.get("monthly_plan") or [])
    print(f"  {slug:28} title={rm.get('title')!r}  months={months}")

print()
print("=== Student records (what the dashboard asks the API for) ===")
students = boirsu.load_students() or {}
print(f"  total students: {len(students)}")
seen = {}
for sid, s in students.items():
    cp = (s.get("career_path") or "").strip()
    seen.setdefault(cp, 0)
    seen[cp] += 1
for cp, n in sorted(seen.items(), key=lambda kv: -kv[1]):
    resolvable = cp in boirsu.CAREER_ROADMAPS
    print(f"  {n:3}x career_path={cp!r}  -> roadmap_found={resolvable}")

print()
print("=== Verdict ===")
missing = [cp for cp in seen if cp and cp not in boirsu.CAREER_ROADMAPS]
if missing:
    print("  These recorded career paths have NO roadmap and will 404:")
    for cp in missing:
        print(f"    - {cp!r}")
else:
    print("  Every recorded career path resolves to a roadmap.")
