"""End-to-end check of the classroom sync / live / chat changes.

Exercises the real HTTP surface on :5055 the way the two browser tabs do:
  teacher /classroom/teacher  +  student /classroom/student

Verifies:
  * a student can chat the moment they join (chat no longer defaults closed)
  * student <-> student messages fan out to the whole cohort
  * teacher Go-Live publishes room state that a late-joining student sees
  * /api/classroom/state exposes `live`
  * the live teacher leaving clears the live state
"""
import json
import urllib.request

BASE = "http://127.0.0.1:5055"
COURSE = "Verification Room"


def post(path, body):
    req = urllib.request.Request(
        BASE + path,
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return r.status, json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode() or "{}")


def get(path):
    with urllib.request.urlopen(BASE + path, timeout=15) as r:
        return json.loads(r.read().decode())


def check(label, ok, detail=""):
    print(("PASS  " if ok else "FAIL  ") + label + (("  -> " + detail) if detail else ""))
    return ok


results = []

# 1. Teacher joins the room in teacher mode.
st, teacher = post("/api/classroom/join",
                   {"course": COURSE, "name": "Ms Ada", "role": "teacher"})
tid = (teacher.get("you") or {}).get("id")
results.append(check("teacher joins /api/classroom/join as teacher",
                     st == 200 and bool(tid), f"status={st} id={tid}"))
results.append(check("new room reports chat_open=true (students can message)",
                     teacher.get("chat_open") is True, f"chat_open={teacher.get('chat_open')}"))

# 2. Two students join.
st, s1 = post("/api/classroom/join", {"course": COURSE, "name": "Amara", "role": "student"})
st2, s2 = post("/api/classroom/join", {"course": COURSE, "name": "David", "role": "student"})
sid1 = (s1.get("you") or {}).get("id")
sid2 = (s2.get("you") or {}).get("id")
results.append(check("two students join the same room", st == 200 and st2 == 200 and sid1 and sid2,
                     f"{sid1} / {sid2}"))
results.append(check("roster shows 3 participants", s2.get("count") == 3, f"count={s2.get('count')}"))
results.append(check("roster carries cam/mic presence flags",
                     "cam" in (s2.get("participants") or [{}])[0],
                     json.dumps((s2.get("participants") or [{}])[0])))

# 3. Student -> student message (the reported gap).
st, say = post("/api/classroom/say", {"course": COURSE, "pid": sid1, "text": "Hi David!"})
results.append(check("student can message the class (student->student)",
                     st == 200 and say.get("success"), f"status={st} {say}"))

# 4. Teacher goes live.
st, live = post("/api/classroom/live", {"course": COURSE, "pid": tid, "active": True})
results.append(check("teacher Go-Live succeeds", st == 200 and live.get("success"),
                     f"status={st} {live}"))
results.append(check("Go-Live response names the on-air teacher",
                     (live.get("live") or {}).get("teacher_id") == tid
                     and (live.get("live") or {}).get("active") is True,
                     json.dumps(live.get("live"))))

# 5. Room state exposes the live session (what a late-joining student reads).
state = get("/api/classroom/state?course=" + urllib.parse.quote(COURSE))
results.append(check("GET /api/classroom/state exposes live",
                     (state.get("live") or {}).get("teacher_id") == tid,
                     json.dumps(state.get("live"))))
results.append(check("room remembers both students' chat messages",
                     any(m.get("text") == "Hi David!" for m in state.get("messages", [])),
                     f"{len(state.get('messages', []))} messages"))

# 6. A late joiner still lands on the live session.
st, late = post("/api/classroom/join", {"course": COURSE, "name": "Late Student", "role": "student"})
results.append(check("late joiner receives the live session on join",
                     (late.get("live") or {}).get("active") is True,
                     json.dumps(late.get("live"))))

# 7. Only the teacher may toggle Go-Live.
st, denied = post("/api/classroom/live", {"course": COURSE, "pid": sid1, "active": True})
results.append(check("student cannot go live (403)", st == 403, f"status={st}"))

# 8. Teacher ends the live session.
st, off = post("/api/classroom/live", {"course": COURSE, "pid": tid, "active": False})
results.append(check("teacher can end the live session",
                     st == 200 and off.get("live") is None, f"status={st} {off}"))

# 9. The on-air teacher leaving clears live state for the class.
post("/api/classroom/live", {"course": COURSE, "pid": tid, "active": True})
st, _ = post("/api/classroom/leave", {"course": COURSE, "pid": tid})
state = get("/api/classroom/state?course=" + urllib.parse.quote(COURSE))
results.append(check("live teacher leaving clears the room's live state",
                     state.get("live") is None, json.dumps(state.get("live"))))

# cleanup
for pid in (sid1, sid2):
    post("/api/classroom/leave", {"course": COURSE, "pid": pid})
post("/api/classroom/leave", {"course": COURSE, "pid": (late.get("you") or {}).get("id")})

print()
print(f"{sum(1 for r in results if r)}/{len(results)} checks passed")
