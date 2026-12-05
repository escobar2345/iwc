"""Verify the admin page reflects registration.vue in real time.

Phase 1 — the Registration analytics tab must show the real aggregates and the
          live "Latest registrations" roster read from PostgreSQL.
Phase 2 — with the page already open, change the student row in the database
          through the same portal API registration.vue writes to, and confirm
          the dashboard updates itself (20s poll) with NO reload. The original
          value is restored afterwards.

Run:  python test-admin.py
"""
import json
import urllib.request

from playwright.sync_api import sync_playwright

URL = "http://localhost:3001/school/admin"
API = "http://localhost:3001/api/portal"
SHOT = r"C:\Users\Admin\Downloads\Miro-Fish-main\admin-live.png"


def post(path, body):
    req = urllib.request.Request(
        API + path,
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "Accept": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read().decode())


def main():
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1440, "height": 1100})
        errs = []
        pg.on("pageerror", lambda e: errs.append(f"{e}\n{(e.stack or '')[:900]}"))
        pg.on("console", lambda m: errs.append(f"console.{m.type}: {m.text}")
              if m.type == "error" else None)

        pg.goto(URL, wait_until="networkidle")
        pg.wait_for_timeout(4000)  # let loadRegistration() resolve

        # Registration analytics tab is the default; make sure it is selected.
        pg.get_by_role("button", name="Registration").first.click()
        pg.wait_for_timeout(1500)

        def stat(label):
            card = pg.locator(f".stat:has(span:text-is('{label}'))").first
            return card.locator("strong").inner_text().strip()

        # --- Phase 1: real data presented in the UI -------------------------
        print(f"STAT  total registrations = {stat('Total registrations')!r}")
        print(f"STAT  paid                = {stat('Paid')!r}")

        rows = pg.locator(".record-list.roster li")
        print(f"ROSTER rows = {rows.count()}")
        for i in range(rows.count()):
            print(f"  [{i}] {rows.nth(i).inner_text().strip()!r}")

        body = pg.locator(".record-list.roster").inner_text()
        print(f"ROSTER shows registered student = {'STU' in body}")
        pg.screenshot(path=SHOT, full_page=True)
        print(f"SHOT  {SHOT}")

        # --- Phase 2: real-time update, no reload ---------------------------
        student = post("/query", {"table": "students", "select": "student_id,payment_status", "limit": 1})["data"]
        if student:
            sid = student[0]["student_id"]
            original = (student[0].get("payment_status") or "").lower()
            flipped = "unpaid" if original == "paid" else "paid"
            print(f"LIVE  flipping {sid} payment_status {original!r} -> {flipped!r} "
                  f"in PostgreSQL (page stays open, no reload)")
            post("/update", {"table": "students", "row": {"payment_status": flipped}, "eq": {"student_id": sid}})

            seen = False
            for _ in range(12):  # up to ~36s — the dashboard polls every 20s
                pg.wait_for_timeout(3000)
                if stat("Total registrations") == "1" and stat("Paid") == ("1" if flipped == "paid" else "0"):
                    seen = True
                    break
            print(f"LIVE  dashboard picked it up by itself = {seen}")
            if seen:
                pg.screenshot(path=SHOT.replace(".png", "-live.png"), full_page=True)

            print(f"LIVE  restoring payment_status -> {original!r}")
            post("/update", {"table": "students", "row": {"payment_status": original}, "eq": {"student_id": sid}})
            pg.wait_for_timeout(3000)

        print(f"ERRORS = {errs if errs else 'none'}")
        b.close()


if __name__ == "__main__":
    main()
