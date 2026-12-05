from playwright.sync_api import sync_playwright

OUT = "C:/Users/Admin/Downloads/Miro-Fish-main/dash-result.txt"
STUDENT = {
    "student_id": "STU-TEST-001", "name": "Chidera Okeke", "email": "chidera@test.com",
    "phone": "0801 234 5678", "career_path": "frontend-developer",
    "course_name": "Frontend Web Development", "experience_level": "beginner",
    "track": "Weekday · evenings", "preferred_time": "18:00",
    "preferred_daily_times": {"Monday": "18:00", "Wednesday": "18:00"},
    "location": "Enugu", "country": "Nigeria", "cohort": "Cohort 12",
    "payment_status": "pending_tuition"
}
SNAP = "localStorage.setItem('boi_student_id', 'STU-TEST-001');localStorage.setItem('boi_career_path', 'frontend-developer');localStorage.setItem('boi_student_profile', " + __import__("json").dumps(__import__("json").dumps(STUDENT)) + ");"

out = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1280, "height": 900})
    import json as _json

    def api_only(pattern_body):
        # Fulfil ONLY real backend calls (origin + /api/…); anything else that
        # happens to match the glob (vite module URLs) must pass through.
        def handler(route):
            url = route.request.url
            if url.startswith("http://localhost:3001/api/"):
                route.fulfill(status=200, content_type="application/json", body=pattern_body)
            else:
                out.append("PASS-THROUGH module: " + url[-70:])
                route.fallback()
        return handler

    def student_api(route):
        if route.request.url.startswith("http://localhost:3001/api/student/STU-TEST-001"):
            route.fulfill(status=200, content_type="application/json", body=_json.dumps({"student": STUDENT}))
        else:
            route.fallback()

    def students_api(route):
        if route.request.url.startswith("http://localhost:3001/api/students"):
            route.fulfill(status=200, content_type="application/json", body=_json.dumps({"students": [STUDENT]}))
        else:
            route.fallback()

    def timetable_api(route):
        if route.request.url.startswith("http://localhost:3001/api/timetable"):
            route.fulfill(status=200, content_type="application/json", body='{"weeks":[]}')
        else:
            route.fallback()

    # Fulfil the student APIs with the REGISTERED student — this is exactly the
    # server truth right after a real registration handoff.
    pg.route("**/api/student/STU-TEST-001*", student_api)
    pg.route("**/api/students*", students_api)
    pg.route("**/api/timetable*", timetable_api)
    pg.route("**/api/**", api_only('{}'))
    pg.add_init_script(SNAP)
    errors = []
    pg.on("pageerror", lambda e: errors.append(f"[pageerror] {e}"))
    pg.on("console", lambda m: errors.append(f"[console.{m.type}] {m.text}") if m.type == "error" else None)
    pg.goto("http://localhost:3001/dashboard", wait_until="domcontentloaded", timeout=30000)
    pg.wait_for_timeout(4000)

    body = pg.evaluate("() => document.body.innerText")
    out.append("APP HTML len: " + str(pg.evaluate("() => document.querySelector('#app')?.innerHTML.length || 0")))
    out.append("NAME 'Chidera Okeke' found: " + str("Chidera Okeke" in body))
    out.append("ID 'STU-TEST-001' found: " + str("STU-TEST-001" in body))
    out.append("COHORT found (case-insensitive): " + str("cohort 12" in body.lower()))
    out.append("Old demo 'Cohort 24-B' still shown: " + str("cohort 24-b" in body.lower()))
    out.append("Old demo 'Ada Nwosu' still shown: " + str("Ada Nwosu" in body))
    out.append("Old demo 'NU/CS/24/0157' still shown: " + str("NU/CS/24/0157" in body))
    out.append("ERRORS: " + (str([e for e in errors if "ERR" not in e][:6]) or "none"))
    pg.screenshot(path="C:/Users/Admin/Downloads/Miro-Fish-main/dashboard-live.png")
    b.close()

with open(OUT, "w", encoding="utf-8") as f:
    f.write("\n".join(out))
print("done")



