# -*- coding: utf-8 -*-
"""Drive the REAL dashboard in headless Chromium as the Bank of Industry
student (STU0001) and report exactly what the Library shows:
network calls, console errors, rendered cards, pay-gate state, screenshot."""
import json
import sys
from playwright.sync_api import sync_playwright

BASE = "http://localhost:3001"

report = {"console_errors": [], "api_calls": [], "library_responses": [],
          "cards": [], "library_text": "", "gate_text": "", "whoami": ""}

def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        # Seed exactly what a real registered student's browser holds.
        ctx.add_init_script(
            "localStorage.setItem('boi_student_id','STU0001');"
            "localStorage.setItem('boi_career_path','graphic-design-branding');"
            "localStorage.setItem('boi_student_email','boi@student.dev');"
            "localStorage.setItem('boi_student_profile', JSON.stringify({"
            "student_id:'STU0001', name:'Bank of Industry', email:'boi@student.dev',"
            "career_path:'graphic-design-branding', payment_status:'paid'}));"
        )
        page = ctx.new_page()
        page.on("console", lambda m: report["console_errors"].append(m.text[:200])
                if m.type == "error" else None)
        def on_response(resp):
            url = resp.url
            if "/api/" in url:
                report["api_calls"].append(f"{resp.status} {url.split('3001')[-1][:110]}")
                if "/api/library" in url and "/pdf/" not in url:
                    try:
                        report["library_responses"].append(resp.text()[:400])
                    except Exception:
                        pass
        page.on("response", on_response)
        page.on("pageerror", lambda e: report["console_errors"].append("PAGEERROR: " + str(e)[:200]))

        page.goto(BASE + "/dashboard", wait_until="domcontentloaded", timeout=45000)
        page.wait_for_timeout(12000)   # let Promise.all loaders + hydration finish

        # Who did the page decide we are?
        try:
            report["whoami"] = page.evaluate(
                "JSON.stringify({id: localStorage.getItem('boi_student_id'),"
                " cp: localStorage.getItem('boi_career_path'),"
                " name: document.body.innerText.slice(0,0) || ''})")
        except Exception:
            pass

        # Open the Library from the sidebar (desktop viewport -> sidebar visible).
        clicked = False
        for loc in ("aside button:has-text('Library')",
                    "button:has-text('Library')"):
            try:
                page.locator(loc).first.click(timeout=4000)
                clicked = True
                break
            except Exception:
                continue
        report["library_clicked"] = clicked
        page.wait_for_timeout(6000)   # give loaders time after switching view

        try:
            report["cards"] = page.evaluate(
                "Array.from(document.querySelectorAll('[id^=doc-]'))"
                ".map(e => e.id + ' :: ' + (e.innerText||'').split('\\n').slice(0,2).join(' | '))")
        except Exception as exc:
            report["cards"] = ["EVAL_FAIL: " + str(exc)[:120]]
        try:
            sec = page.locator("section", has_text="Digital Library").first
            report["library_text"] = sec.inner_text()[:600]
        except Exception:
            pass
        body = page.inner_text("body")
        for marker in ("Complete payment", "monthly fee", "Access required",
                       "No materials in your library"):
            if marker.lower() in body.lower():
                report["gate_text"] += marker + " | "
        page.screenshot(path="library_check.png", full_page=False)
        browser.close()

    print(json.dumps(report, indent=1, ensure_ascii=False))

if __name__ == "__main__":
    sys.exit(main())
