"""Verify per-day class times flow through the BOI RSU API end-to-end."""
import json

import requests

BASE = "http://127.0.0.1:5055"
DAILY = {
    "Monday": "18:00",
    "Tuesday": "14:00",
    "Wednesday": "",
    "Thursday": "20:00",
    "Friday": "18:00",
    "Saturday": "09:00",
    "Sunday": "",
}
EXPECTED = {"Monday": "18:00", "Tuesday": "14:00", "Thursday": "20:00",
            "Friday": "18:00", "Saturday": "09:00"}


def check(name, ok, extra=""):
    print(("PASS " if ok else "FAIL ") + name + (f" | {extra}" if extra else ""))
    return ok


ok_all = True

# 1) health / status
try:
    r = requests.get(BASE + "/health", timeout=5)
    ok_all &= check("health", r.status_code == 200, r.text[:80])
except Exception as e:
    ok_all &= check("health", False, str(e)[:120])

# 2) timetable with per-day times
try:
    r = requests.get(BASE + "/api/timetable/frontend-developer",
                     params={"daily_times": json.dumps(DAILY)}, timeout=15)
    data = r.json()
    weeks = data.get("weeks") or []
    sessions = [s for w in weeks for s in (w.get("sessions") or [])]
    by_day = {}
    for s in sessions:
        by_day.setdefault(s["day"], set()).add(s["time"])
    got = {d: sorted(t)[0] for d, t in by_day.items()}
    ok_all &= check("timetable: only chosen days",
                    got.keys() == set(EXPECTED.keys()),
                    str(got))
    ok_all &= check("timetable: exact times",
                    got == EXPECTED, str(got))
    ok_all &= check("timetable: no Wed/Sun", "Wednesday" not in got and "Sunday" not in got,
                    str(list(got.keys())))
except Exception as e:
    ok_all &= check("timetable", False, str(e)[:200])

# 3) daily plan (needs a real month node)
try:
    r = requests.get(BASE + "/api/ai/daily-plan/frontend-developer",
                     params={"month": "1", "track": "Weekday · evenings",
                             "daily_times": json.dumps(DAILY)}, timeout=20)
    data = r.json()
    plan = data.get("plan") or {}
    days = plan.get("days") or []
    weekdays = {}
    for d in days:
        weekdays.setdefault(d["weekday"], set()).add(d["time"])
    got2 = {d: sorted(t)[0] for d, t in weekdays.items()}
    ok_all &= check("daily-plan: only chosen days",
                    got2.keys() == set(EXPECTED.keys()), str(got2))
    ok_all &= check("daily-plan: exact times", got2 == EXPECTED, str(got2))
    ok_all &= check("daily-plan: preferred_daily_times echoed",
                    isinstance(plan.get("preferred_daily_times"), dict)
                    and plan["preferred_daily_times"].get("Saturday") == "09:00",
                    str(plan.get("preferred_daily_times")))
    ok_all &= check("daily-plan: has topics", len(days) > 0 and bool(days[0].get("topic")),
                    f"days={len(days)} first={days[0].get('topic', '')[:60]}")
except Exception as e:
    ok_all &= check("daily-plan", False, str(e)[:200])

# 4) enroll a test student with per-day times, then read back their payload
try:
    import time
    uniq = time.strftime("%H%M%S")
    payload = {
        "name": f"PerDay Test {uniq}",
        "phone": "0801234567",
        "email": f"perday.{uniq}@example.com",
        "career_path": "frontend-developer",
        "course_name": "Frontend Web Development",
        "experience_level": "beginner",
        "track": "Weekday · evenings",
        "preferred_time": "18:00",
        "preferred_daily_times": DAILY,
        "class_minutes": 60,
    }
    r = requests.post(BASE + "/api/student/enroll", json=payload, timeout=15)
    data = r.json()
    sid = (data.get("student") or {}).get("student_id")
    ok_all &= check("enroll: accepted with per-day times",
                    r.status_code == 200 and bool(sid),
                    f"status={r.status_code} student={sid} err={data.get('error', '')[:120]}")
    if sid:
        r2 = requests.get(BASE + f"/api/student/{sid}", timeout=10)
        stu = r2.json().get("student") or {}
        pdt = stu.get("preferred_daily_times")
        ok_all &= check("payload: preferred_daily_times returned",
                        isinstance(pdt, dict) and pdt.get("Tuesday") == "14:00"
                        and pdt.get("Wednesday") == "",
                        str(pdt))
        ok_all &= check("payload: preferred_time", stu.get("preferred_time") == "18:00",
                        str(stu.get("preferred_time")))
except Exception as e:
    ok_all &= check("enroll", False, str(e)[:200])

print("ALL_VERIFIED" if ok_all else "VERIFY_FAILED")
raise SystemExit(0 if ok_all else 1)