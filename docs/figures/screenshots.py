"""Take the README's screenshots of the page into docs/images/. Needs Playwright with Chromium,
and looks up the username below on GitHub's public API:

    python docs/figures/screenshots.py
"""
import io
import os
import pathlib

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGE = (ROOT / "index.html").as_uri() + "#y=2001"
OUT = ROOT / "docs" / "images"
WIDTH = 1280
USER = "GrahamIrwin"


def box(page, selector):
    """Where an element is on the page (bounding_box is relative to the viewport, which may have scrolled)"""
    return page.evaluate("""s => { const r = document.querySelector(s).getBoundingClientRect();
      return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; }""", selector)


def save(page, name, top, bottom):
    """The window from one element's top to another's bottom, as a WebP small enough for a README"""
    a, b, win = box(page, top), box(page, bottom), box(page, ".window")
    clip = {"x": win["x"], "y": a["y"] - 6, "width": win["width"], "height": b["y"] + b["height"] - a["y"] + 12}
    shot = Image.open(io.BytesIO(page.screenshot(clip=clip, full_page=True)))
    shot.save(OUT / f"{name}.webp", quality=82, method=6)
    print(f"{name}.webp {shot.size[0]}x{shot.size[1]}")


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_context(viewport={"width": WIDTH, "height": 900}, color_scheme="dark").new_page()
    page.goto(PAGE)

    # text tool
    page.fill("#text", "Hello world")
    page.click("#drawText")
    save(page, "screenshot-text", ".titlebar", "#imageBox")

    # a sample pattern with all four shades, and the warning that comes with it
    page.fill("#text", "")
    page.select_option("#sample", "Waves")
    page.wait_for_function("document.getElementById('imgStatus').textContent.startsWith('Waves')")
    save(page, "screenshot-shades", "fieldset", "#imageBox")

    # the commands, in classic colours
    page.fill("#text", "Hello world")
    page.click("#drawText")
    page.fill("#user", USER)
    page.wait_for_function("document.getElementById('userStatus').textContent.startsWith('Found')")
    page.click("#classic")
    save(page, "screenshot-commands", "fieldset:nth-of-type(3)", ".console")

    browser.close()
