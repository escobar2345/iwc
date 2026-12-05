"""Verifies the SSE hub actually delivers the live-sync events in real time.

Opens a real /api/stream subscription (exactly what the browser's EventSource
does), then drives the room from a second identity and asserts the events
land on the subscriber: classroom_roster, classroom_chat, classroom_live.
"""
import json
import threading
import time
import urllib.parse
import urllib.request

BASE = "http://127.0.0.1:5055"
COURSE = "SSE Sync Room"
received = []
stop = threading.Event()


def post(path, body):
    req = urllib.request.Request(
        BASE + path, data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read().decode())


def listen():
    with urllib.request.urlopen(BASE + "/api/stream", timeout=30) as r:
        for raw in r:
            if stop.is_set():
                return
            line = raw.decode("utf-8", "replace").strip()
            if not line.startswith("data:"):
                continue
            try:
                msg = json.loads(line[5:].strip())
            except Exception:
                continue
            received.append(msg.get("event"))
            if {"classroom_roster", "classroom_chat", "classroom_live"} <= set(received):
                return


def wait_for(event, secs=8):
    end = time.time() + secs
    while time.time() < end:
        if event in received:
            return True
        time.sleep(0.2)
    return False


t = threading.Thread(target=listen, daemon=True)
t.start()
time.sleep(1.5)  # let the subscription register

teacher = post("/api/classroom/join",
               {"course": COURSE, "name": "Ms Ada", "role": "teacher"})
tid = teacher["you"]["id"]
student = post("/api/classroom/join", {"course": COURSE, "name": "Amara", "role": "student"})
sid = student["you"]["id"]

ok_roster = wait_for("classroom_roster")
post("/api/classroom/say", {"course": COURSE, "pid": sid, "text": "hello class"})
ok_chat = wait_for("classroom_chat")
post("/api/classroom/live", {"course": COURSE, "pid": tid, "active": True})
ok_live = wait_for("classroom_live")

stop.set()
post("/api/classroom/live", {"course": COURSE, "pid": tid, "active": False})
post("/api/classroom/leave", {"course": COURSE, "pid": sid})
post("/api/classroom/leave", {"course": COURSE, "pid": tid})

print(("PASS  " if ok_roster else "FAIL  ") + "classroom_roster arrives over SSE")
print(("PASS  " if ok_chat else "FAIL  ") + "classroom_chat arrives over SSE (student->student)")
print(("PASS  " if ok_live else "FAIL  ") + "classroom_live arrives over SSE (Go-Live sync)")
print("events seen:", received)
print(f"{sum([ok_roster, ok_chat, ok_live])}/3 checks passed")
