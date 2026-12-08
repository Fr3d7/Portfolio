"""Fixtures de las pruebas de caja negra (Playwright + pytest).

Variables de entorno:
  THREE_JS   ruta local a three.min.js r128; si existe, se sirve en lugar del CDN (útil sin internet).
  OFFLINE=1  bloquea cualquier petición fuera del servidor local (fuentes de Google, etc.).
  CHROME     ruta a un Chrome/Chromium; si no se define, usa el de Playwright.
"""
import functools
import http.server
import os
import socketserver
import threading
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
THREE_JS = os.environ.get("THREE_JS")
FONTS = ROOT / "tests" / "fixtures" / "fonts"
# Las letras de Google Fonts (Archivo variable y Inter) se sirven desde tests/fixtures/fonts para que las pruebas
# midan con las mismas letras que ve el visitante, aun sin internet.
FONT_CSS = (
    "@font-face{font-family:'Archivo';src:url(https://fonts.gstatic.com/local/Archivo.ttf) format('truetype');"
    "font-weight:100 900;font-stretch:62% 125%;font-display:swap}"
    "@font-face{font-family:'Inter';src:url(https://fonts.gstatic.com/local/Inter.ttf) format('truetype');"
    "font-weight:100 900;font-display:swap}"
)
OFFLINE = os.environ.get("OFFLINE") == "1"

VIEWPORTS = {
    "escritorio": {"width": 1440, "height": 900},
    "tableta": {"width": 820, "height": 1180},
    "telefono": {"width": 390, "height": 844},
}


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


@pytest.fixture(scope="session")
def base_url():
    handler = functools.partial(_Quiet, directory=str(ROOT))
    with socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler) as srv:
        port = srv.server_address[1]
        t = threading.Thread(target=srv.serve_forever, daemon=True)
        t.start()
        yield f"http://127.0.0.1:{port}"
        srv.shutdown()


@pytest.fixture(scope="session")
def browser():
    args = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
    with sync_playwright() as p:
        kw = {"args": args}
        if os.environ.get("CHROME"):
            kw["executable_path"] = os.environ["CHROME"]
        b = p.chromium.launch(**kw)
        yield b
        b.close()


class Session:
    """Página abierta con registro de errores de JavaScript y de recursos locales fallidos."""

    def __init__(self, page, base):
        self.page, self.base = page, base
        self.errors, self.failed_local = [], []
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        page.on("requestfailed", lambda r: r.url.startswith(base) and self.failed_local.append(r.url))

    def scroll_to(self, js):
        self.page.evaluate(js)

    def track(self, p):
        self.page.evaluate(
            "p=>{const t=document.getElementById('top');window.scrollTo(0,t.offsetTop+(t.offsetHeight-innerHeight)*p)}", p
        )

    def to(self, sel, off="0"):
        self.page.evaluate(f"window.scrollTo(0,document.querySelector('{sel}').getBoundingClientRect().top+scrollY+({off}))")


@pytest.fixture
def open_page(browser, base_url):
    contexts = []

    def _open(viewport="escritorio", reduced=False, no_webgl=False, wait_ready=True, size=None, static=False):
        """reduced: el sistema operativo pide menos movimiento. static: el visitante apagó las animaciones con el botón."""
        ctx = browser.new_context(
            viewport={"width": size[0], "height": size[1]} if size else VIEWPORTS[viewport],
            reduced_motion="reduce" if reduced else "no-preference",
        )
        contexts.append(ctx)
        if static:
            ctx.add_init_script("try{localStorage.setItem('fl-motion','off')}catch(e){}")
        if no_webgl:
            ctx.add_init_script(
                "const o=HTMLCanvasElement.prototype.getContext;"
                "HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:o.call(this,t,...a)}"
            )

        def route(r):
            u = r.request.url
            if THREE_JS and "three.min.js" in u:
                return r.fulfill(path=THREE_JS, content_type="application/javascript")
            if u.startswith("https://fonts.googleapis.com/css2"):
                return r.fulfill(body=FONT_CSS, content_type="text/css")
            if u.startswith("https://fonts.gstatic.com/local/"):
                return r.fulfill(path=str(FONTS / u.rsplit("/", 1)[1]), content_type="font/ttf")
            if OFFLINE and not u.startswith(base_url):
                return r.abort()
            return r.continue_()

        ctx.route("**/*", route)
        page = ctx.new_page()
        s = Session(page, base_url)
        page.goto(base_url + "/index.html")
        if wait_ready:
            page.wait_for_function("document.documentElement.classList.contains('go')", timeout=20000)
            page.wait_for_timeout(1200)
        return s

    yield _open
    for c in contexts:
        c.close()
