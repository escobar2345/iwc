"""One-shot diagnostic: why is /classroom/student blank?"""
import json
from playwright.sync_api import sync_playwright

BASE = "http://localhost:3001/classroom/student"
report = {"console": [], "pageerrors": [], "failed": [], "app_html_len": None, "body_text": ""}

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    pg = b.new_page()
    pg.on("pageerror", lambda e: report["pageerrors"].append(str(e)[:500]))
    pg.on("console", lambda m: report["console"].append(f"[{m.type}] {m.text[:400]}")
          if m.type in ("error", "warning") else None)

    def on_resp(r):
        if r.status >= 400:
            report["failed"].append(f"{r.status} {r.url[:180]}")

    pg.on("response", on_resp)
    pg.on("requestfailed", lambda r: report["failed"].append(
        f"REQFAIL {r.url[:180]} :: {r.failure}"))
    try:
        pg.goto(BASE, wait_until="networkidle", timeout=60000)
    except Exception as e:
        report["goto_error"] = str(e)[:300]
    pg.wait_for_timeout(4000)
    report["app_html_len"] = pg.evaluate(
        "document.getElementById('app') ? document.getElementById('app').innerHTML.length : -1")
    report["body_text"] = (pg.evaluate("document.body.innerText") or "")[:300]
    pg.screenshot(path="classroom-student-diag.png")
    b.close()

print(json.dumps(report, indent=2)[:9000])
