"""E2E: a tenant site with one script tag, and the Outreach workbench."""
import re

from playwright.sync_api import Page, expect

from tests.e2e.conftest import SCREENSHOTS


def test_widget_mounts_on_contact_form_and_runs_receptionist(page: Page, server: str):
    page.goto(server + "/demo-site")
    expect(page.locator(".or-mark")).to_contain_text("Outreach")
    expect(page.locator(".or-btn")).to_have_text("Call me now")
    page.fill("#fname", "Jane Doe"); page.fill("#fphone", "+1 555 010 0042"); page.fill("#fmsg", "ICU days in Denver")
    page.click("#contact button[type=submit]")
    expect(page.locator("#sent")).to_contain_text("submitted")  # native submit still ran
    expect(page.locator(".or-status")).to_be_visible()
    expect(page.locator(".or-status .or-main")).to_contain_text("Sarah", timeout=10_000)
    expect(page.locator(".or-status")).to_have_attribute("data-step", "call complete", timeout=30_000)
    page.screenshot(path=str(SCREENSHOTS / "outreach-widget.png"), full_page=True)
    assert page.console_errors == []


def test_call_me_now_button_without_phone_asks_for_it(page: Page, server: str):
    page.goto(server + "/demo-site")
    page.click(".or-btn")
    expect(page.locator(".or-status")).to_contain_text("Add your phone number")
    assert page.console_errors == []


def test_workbench_compile_chart_test_and_nl_fix(page: Page, server: str):
    page.goto(server + "/outreach")
    expect(page.locator("#snippet")).to_contain_text("data-key=\"pk_")
    expect(page.locator("#i-key")).to_contain_text("pk_")
    page.fill("#flow-desc", "Call back nursing leads, ask what role they want and about pricing, offer to book a recruiter call.")
    page.click("#compile")
    expect(page.locator("#flow-sub")).to_have_text("✓ VALID", timeout=10_000)
    expect(page.locator("#chart svg g.n")).to_have_count(13)
    expect(page.locator('#chart g.n[data-id="ask_budget"]')).to_be_visible()
    page.locator('#chart g.n[data-id="greet"]').click()
    expect(page.locator("#node-detail")).to_contain_text('"type": "say"')
    page.click("#run-test")
    expect(page.locator("#test-sub")).to_have_text("✓ PASSED", timeout=10_000)
    expect(page.locator("#test-results .result")).to_have_count(4)
    expect(page.locator("#chart g.n.visited").first).to_be_visible()
    page.fill("#fix", "remove the time check"); page.click("#apply-fix")
    expect(page.locator("#flow-version")).to_contain_text("v2", timeout=10_000)
    expect(page.locator('#chart g.n[data-id="ask_moment"]')).to_have_count(0)
    expect(page.locator("#test-sub")).to_have_text("✓ PASSED", timeout=10_000)
    page.screenshot(path=str(SCREENSHOTS / "outreach-workbench.png"), full_page=True)
    assert page.console_errors == []


def test_workbench_leads_inbox_shows_widget_lead(page: Page, server: str, browser):
    site = browser.new_context().new_page()
    site.goto(server + "/demo-site")
    site.fill("#fphone", "+1 555 010 0043"); site.fill("#fname", "Inbox Test"); site.click(".or-btn")
    expect(site.locator(".or-status .or-main")).to_contain_text("Sarah", timeout=10_000)
    page.goto(server + "/outreach")
    row = page.locator("#leads-table tbody tr", has_text="Inbox Test").first
    expect(row).to_be_visible(timeout=10_000)
    expect(row.locator(".st")).to_contain_text("DONE", timeout=30_000)
    row.click()
    expect(page.locator("#lanes .lane-status")).to_have_attribute("data-state", "complete", timeout=10_000)
    expect(page.locator('#lanes .node[data-step="RETELL_CALL"]')).to_be_visible()
    site.context.close()
    assert page.console_errors == []


def test_landing_page_live_demo_and_screenshots(page: Page, server: str, browser):
    page.goto(server + "/outreach/site")
    expect(page.locator("h1")).to_contain_text("The lead you call back tomorrow")
    expect(page.locator("#tag-host")).to_have_text(server)
    page.fill("#d-name", "Alex Rivera"); page.fill("#d-phone", "+1 555 010 0077"); page.fill("#d-msg", "quote for a 3-bed clean")
    page.click("#d-send")
    expect(page.locator('#steps li[data-k="received"]')).to_have_class("on")
    expect(page.locator('#steps li[data-k="calling"]')).to_have_class(re.compile(r"^(ring|done)$"), timeout=15_000)
    expect(page.locator('#steps li[data-k="done"]')).to_have_class("done", timeout=30_000)
    expect(page.locator("#clock-cap")).to_contain_text("from send to booked")
    expect(page.locator("#h-sec")).to_have_text("already hired someone tonight.")
    expect(page.locator("#story .night")).to_have_count(2)
    assert page.locator("#steps li .s").all_inner_texts()[2].endswith("s")
    page.screenshot(path=str(SCREENSHOTS / "landing-1440.png"), full_page=True)
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True)
    m = ctx.new_page(); m.goto(server + "/outreach/site")
    assert m.evaluate("document.documentElement.scrollWidth") <= 390
    m.screenshot(path=str(SCREENSHOTS / "landing-390.png"), full_page=True)
    ctx.close()
    assert page.console_errors == []
