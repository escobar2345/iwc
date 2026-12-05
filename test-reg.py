from playwright.sync_api import sync_playwright

BASE = "http://localhost:3001/registration"

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1280, "height": 900})
    console_msgs = []
    pg.on("console", lambda m: console_msgs.append(f"[{m.type}] {m.text}"))
    pg.on("pageerror", lambda e: console_msgs.append(f"[PAGEERROR] {e}"))

    pg.goto(BASE, wait_until="domcontentloaded", timeout=30000)
    pg.wait_for_timeout(2500)

    # Dismiss the pre-registration gate if it's up
    skip = pg.get_by_text("Skip for now")
    if skip.count():
        print("GATE visible -> dismissing")
        skip.first.click()
        pg.wait_for_timeout(500)

    def heading():
        return pg.evaluate("() => document.querySelector('h3')?.textContent.trim() || '(none)'")

    print("START heading:", heading())

    # --- Gender pill click test ---
    female = pg.locator("label", has_text="Female").first
    print("Female pill count:", pg.locator("label", has_text="Female").count())
    female.click()
    pg.wait_for_timeout(400)
    cls = female.get_attribute("class") or ""
    print("Female selected styling applied:", "bg-[#14432e]" in cls, "| class tail:", cls[-60:])

    # --- Fill About You ---
    pg.fill("#f-fullname", "Test User")
    pg.fill("#f-email", "test@example.com")
    pg.fill("#f-phone", "0803 555 0192")
    pg.fill("#f-location", "Yaba, Lagos")
    country = pg.locator("#f-country")
    if (country.input_value() or "").strip() == "":
        country.fill("Nigeria")
    pg.wait_for_timeout(200)

    # --- Click Continue (desktop button) ---
    cont = pg.get_by_role("button", name="Continue")
    print("Continue buttons found:", cont.count())
    cont.first.click()
    pg.wait_for_timeout(900)

    print("AFTER Continue heading:", heading())
    banner = pg.evaluate("() => document.querySelector('[role=alert]')?.textContent.trim() || '(no banner)'")
    print("Validation banner:", banner[:200])
    print("Red-outlined fields:", pg.evaluate("() => [...document.querySelectorAll('.reg-err')].map(e=>e.id)"))

    pg.screenshot(path="C:/Users/Admin/Downloads/Miro-Fish-main/after-continue.png", full_page=False)

    # Console errors
    errs = [m for m in console_msgs if "error" in m.lower()]
    print("CONSOLE ISSUES (first 8):")
    for e in errs[:8]:
        print("  ", e[:160])

    b.close()
