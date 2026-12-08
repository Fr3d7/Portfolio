"""Pruebas funcionales de caja negra y de regresión del portafolio.

Solo usan lo que ve una persona: el DOM, los clics, el teclado, el scroll y los píxeles en pantalla.
Casi todas corren SIN WebGL, que es como lo muestra el visor de Claude; algunas repiten con WebGL.
Ejecutar: pytest tests/blackbox -q   (UPDATE_BASELINE=1 para regenerar las capturas de referencia)
"""
import io
import os
import re
from pathlib import Path

import numpy as np
import pytest
from PIL import Image

BASE_DIR = Path(__file__).parent / "baseline"
ALL_VIEWS = ["escritorio", "tableta", "telefono"]
GITHUB_REPOS = {
    "https://github.com/Fr3d7/traductor-windows",
    "https://github.com/Fr3d7/Proyecto_Ing_Sfotware_2025",
    "https://github.com/Fr3d7/Backend-Proyecto-Final-Curso",
    "https://github.com/Fr3d7/Frontend-Proyecto-Final-Curso",
    "https://github.com/Fr3d7/Backen-Ecommerce-Seminario-De-Tecnologias",
    "https://github.com/Fr3d7/frontend-Ecommerce-Seminario-De-Tecnologias",
    "https://github.com/Fr3d7",
}


def shot(page, clip=None):
    return np.asarray(Image.open(io.BytesIO(page.screenshot(clip=clip))).convert("RGB")).astype(np.int16)


def busy(arr):
    """Desviación estándar de la imagen: una zona vacía o lisa da un valor muy bajo."""
    return float(arr.std())


def rect(page, sel):
    return page.evaluate(f"(()=>{{const r=document.querySelector('{sel}').getBoundingClientRect();return {{x:r.x,y:r.y,width:r.width,height:r.height}}}})()")


def visible_clip(page, r):
    vp = page.viewport_size
    y0, y1 = max(0, r["y"]), min(vp["height"], r["y"] + r["height"])
    return {"x": max(0, r["x"]), "y": y0, "width": min(r["width"], vp["width"] - max(0, r["x"])), "height": max(1, y1 - y0)}


# ---------------------------------------------------------------- carga y modos
@pytest.mark.parametrize("vp", ALL_VIEWS)
def test_sin_webgl_carga_sin_errores_y_usa_3d_css(open_page, vp):
    s = open_page(vp, no_webgl=True)
    assert s.errors == [], s.errors
    assert s.failed_local == [], s.failed_local
    cls = s.page.evaluate("document.documentElement.className").split()
    assert "anim" in cls and "go" in cls and "gl" not in cls
    assert s.page.evaluate("getComputedStyle(document.querySelector('.h3d')).display") == "block"
    assert s.page.evaluate("getComputedStyle(document.getElementById('gl')).display") == "none"


def test_con_webgl_usa_la_escena_webgl(open_page):
    s = open_page()
    assert s.errors == [], s.errors
    cls = s.page.evaluate("document.documentElement.className").split()
    assert "gl" in cls
    assert s.page.evaluate("getComputedStyle(document.getElementById('gl')).display") == "block"
    assert s.page.evaluate("getComputedStyle(document.querySelector('.h3d')).display") == "none"


@pytest.mark.parametrize("vp", ALL_VIEWS)
def test_sin_desbordamiento_horizontal(open_page, vp):
    s = open_page(vp, no_webgl=True)
    for y in range(0, 12):
        s.page.evaluate(f"window.scrollTo(0, document.documentElement.scrollHeight*{y}/11)")
        s.page.wait_for_timeout(120)
        assert s.page.evaluate("document.documentElement.scrollWidth") <= s.page.viewport_size["width"]


@pytest.mark.parametrize("size", [(1287, 620), (1440, 900)])
@pytest.mark.parametrize("static", [False, True])
def test_no_hay_espacios_vacios(open_page, size, static):
    """Recorre la página pantalla por pantalla: la mitad izquierda y la derecha deben tener contenido."""
    s = open_page("escritorio", no_webgl=True, static=static, size=size)
    p = s.page
    w, h = size
    total = p.evaluate("document.documentElement.scrollHeight")
    empty = []
    y = 0
    while y < total - h:
        p.evaluate(f"window.scrollTo(0,{y})")
        p.wait_for_timeout(450)
        img = shot(p)[80:, :, :]
        left, right = img[:, : w // 2], img[:, w // 2 :]
        if busy(left) < 7 or busy(right) < 7:
            empty.append((y, round(busy(left), 1), round(busy(right), 1)))
        y += int(h * 0.85)
    assert empty == [], f"pantallas con una mitad vacía (scrollY, izquierda, derecha): {empty}"


def test_precarga_desaparece_y_muestra_el_nombre(open_page):
    s = open_page(no_webgl=True)
    s.page.wait_for_timeout(1200)
    assert s.page.evaluate("document.getElementById('pre').getBoundingClientRect().bottom") <= 1
    assert s.page.inner_text("h1").replace("\n", " ").strip().startswith("Fredy")


def test_estructura_accesible(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    assert p.evaluate("document.documentElement.lang") == "es"
    assert p.locator("h1").count() == 1
    assert p.evaluate("[...document.images].filter(i=>!i.hasAttribute('alt')).length") == 0
    assert p.evaluate("[...document.querySelectorAll('button')].filter(b=>!(b.textContent.trim()||b.getAttribute('aria-label'))).length") == 0
    assert p.evaluate("[...document.querySelectorAll('a')].filter(a=>!(a.textContent.trim()||a.getAttribute('aria-label'))).length") == 0


def test_enlaces_internos_llevan_a_su_seccion(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    for h in p.evaluate("[...new Set([...document.querySelectorAll('a[href^=\"#\"]')].map(a=>a.getAttribute('href')))]"):
        assert p.locator(h).count() == 1, h
    assert p.evaluate("[...document.querySelectorAll('#menu nav a')].map(a=>a.getAttribute('href'))") == ["#sobre", "#proyectos", "#habilidades", "#logros", "#contacto"]
    for h in ["#sobre", "#proyectos", "#habilidades", "#logros", "#contacto"]:
        p.click("#menuBtn")
        p.wait_for_timeout(300)
        p.click(f"#menu nav a[href='{h}']")
        p.wait_for_timeout(2000)
        assert p.get_attribute("#menuBtn", "aria-expanded") == "false"
        top = p.evaluate(f"document.querySelector('{h}').getBoundingClientRect().top")
        bottom_reached = p.evaluate("Math.abs(scrollY-(document.documentElement.scrollHeight-innerHeight))<2")
        assert -5 <= top <= 90 or (bottom_reached and top > 0), (h, top)


def test_enlaces_externos_reales_y_seguros(open_page):
    s = open_page(no_webgl=True)
    links = s.page.evaluate("[...document.querySelectorAll('a[target=_blank]')].map(a=>({h:a.href,r:a.rel}))")
    for l in links:
        assert l["h"].startswith("https://") and "noopener" in l["r"], l
    gh = {l["h"].rstrip("/") for l in links if "github.com" in l["h"]}
    assert gh == GITHUB_REPOS, gh ^ GITHUB_REPOS


def test_todas_las_imagenes_cargan(open_page):
    s = open_page(no_webgl=True)
    s.page.evaluate("document.querySelectorAll('img[loading=lazy]').forEach(i=>i.loading='eager')")
    s.page.wait_for_function("[...document.images].every(i=>i.complete)", timeout=15000)
    broken = s.page.evaluate("[...document.images].filter(i=>i.getAttribute('src')&&i.naturalWidth===0).map(i=>i.src.slice(0,80))")
    assert broken == []


# ---------------------------------------------------------------- escena principal
@pytest.mark.parametrize("webgl", [False, True])
def test_textos_de_la_escena_siguen_al_scroll(open_page, webgl):
    s = open_page(no_webgl=not webgl)
    p = s.page
    for prog, idx in {0.02: 0, 0.35: 1, 0.64: 2, 0.9: 3}.items():
        s.track(prog)
        p.wait_for_timeout(500)
        ops = p.evaluate("[...document.querySelectorAll('.st')].map(e=>+getComputedStyle(e).opacity)")
        assert ops[idx] > 0.9 and all(o < 0.1 for i, o in enumerate(ops) if i != idx), (prog, ops)
    assert "Del modelo de datos a la interfaz" in p.text_content(".st1") and "Probado de punta a punta" in p.text_content(".st2")


@pytest.mark.parametrize("webgl", [False, True])
def test_la_laptop_del_inicio_se_ve_a_la_derecha(open_page, webgl):
    s = open_page(no_webgl=not webgl)
    s.track(0.02)
    s.page.wait_for_timeout(2200)
    vp = s.page.viewport_size
    right = shot(s.page, {"x": vp["width"] * 0.5, "y": 120, "width": vp["width"] * 0.45, "height": vp["height"] - 240})
    assert busy(right) > 25
    green = int(((right[:, :, 1] > right[:, :, 0] + 50) & (right[:, :, 1] > right[:, :, 2] + 25)).sum())
    assert green > 400, f"la pantalla de la laptop debe mostrar la terminal verde, no quedar en negro ({green} píxeles verdes)"


def test_terminal_animada_en_la_laptop_del_inicio(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    s.track(0.02)
    assert p.locator(".lap[data-lap=hero] .lap-scr canvas").count() == 1
    r = rect(p, ".lap[data-lap=hero] .lap-scr")
    a = shot(p, visible_clip(p, r))
    p.wait_for_timeout(1500)
    b = shot(p, visible_clip(p, r))
    assert float(np.abs(a - b).mean()) > 0.3, "la terminal escribe comandos: la pantalla cambia con el tiempo"
    assert int(((b[:, :, 1] > b[:, :, 0] + 50) & (b[:, :, 1] > b[:, :, 2] + 25)).sum()) > 300, "texto verde"


@pytest.mark.parametrize("webgl", [False, True])
def test_la_camara_entra_a_la_terminal_y_lleva_a_sobre_mi(open_page, webgl):
    s = open_page(no_webgl=not webgl)
    p = s.page
    s.track(0.5)
    p.wait_for_timeout(300)
    assert float(p.evaluate("getComputedStyle(document.getElementById('tfin')).opacity")) < 0.05
    s.track(0.96)
    p.wait_for_timeout(700)
    assert float(p.evaluate("getComputedStyle(document.getElementById('tfin')).opacity")) > 0.95
    assert p.inner_text("#tfinCmd") == "cd sobre-mi" and "Sobre mí" in p.inner_text("#tfinOut")
    s.track(0.92)
    p.wait_for_timeout(300)
    assert 0 < len(p.inner_text("#tfinCmd")) < len("cd sobre-mi"), "el comando se escribe con el scroll"


# ---------------------------------------------------------------- proyectos
@pytest.mark.parametrize("key,sec", [("tra", "#p-tra"), ("jira", "#p-jira"), ("shop", "#p-shop")])
def test_laptop_3d_de_cada_proyecto(open_page, key, sec):
    s = open_page(no_webgl=True)
    p = s.page
    s.to(sec, "innerHeight*.15")
    p.wait_for_timeout(900)
    r = rect(p, f'.lap[data-lap="{key}"]')
    assert r["height"] > 200
    assert busy(shot(p, visible_clip(p, r))) > 20, "el espacio de la laptop está vacío"
    assert p.inner_text(f'[data-cap="{key}"]').strip() != ""
    assert p.locator(f'[data-dots="{key}"] button[aria-current=true]').count() == 1
    on = p.locator(f'.lap[data-lap="{key}"] .lap-scr img.on')
    assert on.count() == 1 and on.evaluate("i=>i.naturalWidth>0")


CAP_LOG = """sel=>{const c=document.querySelector(sel);window.__caps=[];
new MutationObserver(()=>__caps.push([performance.now(),c.textContent,document.querySelectorAll(sel.replace('cap','dots')+' button[aria-current=true]').length]))
.observe(c,{childList:true,characterData:true,subtree:true})}"""


@pytest.mark.parametrize("key", ["tra", "jira", "shop"])
def test_pantallas_del_proyecto_cambian_cada_2_segundos(open_page, key):
    s = open_page(no_webgl=True)
    p = s.page
    p.mouse.move(4, 4)
    s.to(f"#p-{key}", "innerHeight*.4")
    p.wait_for_timeout(300)
    p.evaluate(CAP_LOG, f'[data-cap="{key}"]')
    p.wait_for_timeout(7000)
    caps = p.evaluate("__caps")
    assert len(caps) >= 3, caps
    gaps = [b[0] - a[0] for a, b in zip(caps, caps[1:])]
    assert all(1700 < g < 2600 for g in gaps), f"las pantallas deben cambiar cada 2 s: {gaps}"
    assert all(a[1] != b[1] for a, b in zip(caps, caps[1:])) and all(c[2] == 1 for c in caps), caps
    assert p.locator(f'.lap[data-lap="{key}"] .lap-scr img.on').count() == 1


def test_el_carrusel_se_pausa_con_el_cursor_encima(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    s.to("#p-tra", "innerHeight*.4")
    p.wait_for_timeout(500)
    p.hover('[data-zoom="tra"]')
    cap = p.inner_text('[data-cap="tra"]')
    p.wait_for_timeout(2800)
    assert p.inner_text('[data-cap="tra"]') == cap, "con el cursor encima la pantalla se queda quieta"
    p.mouse.move(4, 4)
    p.wait_for_timeout(2800)
    assert p.inner_text('[data-cap="tra"]') != cap, "al quitar el cursor el carrusel sigue"


def test_sin_animaciones_las_pantallas_no_cambian_solas(open_page):
    s = open_page(no_webgl=True, static=True)
    p = s.page
    s.to("#p-tra", "innerHeight*.4")
    p.wait_for_timeout(300)
    cap = p.inner_text('[data-cap="tra"]')
    p.wait_for_timeout(2800)
    assert p.inner_text('[data-cap="tra"]') == cap == "Traducción con contexto"


def test_botones_de_pantalla_del_proyecto(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    s.to("#p-jira", "innerHeight*.1")
    p.wait_for_timeout(500)
    btn = p.locator('[data-dots="jira"] button').nth(3)
    btn.click()
    assert btn.get_attribute("aria-current") == "true"
    assert p.inner_text('[data-cap="jira"]') == "Nueva épica"
    assert p.locator('.lap[data-lap="jira"] .lap-scr img.on').get_attribute("src").endswith("g-epica.jpg")


def test_ecommerce_muestra_los_35_endpoints_reales(open_page):
    s = open_page(no_webgl=True)
    rows = s.page.evaluate("[...document.querySelectorAll('#apiList div')].map(d=>d.innerText)")
    assert len(rows) == 8
    assert sum(int(re.search(r"(\d+)", r.split("\n")[-1]).group(1)) for r in rows) == 35 == int(s.page.inner_text("#kApi"))
    srcs = s.page.evaluate("[...document.querySelectorAll('.lap[data-lap=shop] .lap-scr img')].map(i=>i.getAttribute('src'))")
    assert len(srcs) == 7 and all(x.startswith("img/ec-") for x in srcs), "la laptop de la tienda muestra las 7 capturas reales"


# ---------------------------------------------------------------- universidad
def test_proyectos_universitarios_como_en_el_cv(open_page):
    s = open_page(no_webgl=True)
    assert s.page.evaluate("[...document.querySelectorAll('.ucap h3')].map(b=>b.textContent)") == ["Robert Lunar", "Simulación Invernadero", "Londres - Big Ben"]


def test_recorrido_circular_se_abre_con_el_scroll(open_page):
    s = open_page(no_webgl=True)
    radii = []
    for off in ["0", "innerHeight*.35"]:
        s.to("#u-robot", off)
        s.page.wait_for_timeout(400)
        cp = s.page.evaluate("document.querySelector('#u-robot .uwin').style.clipPath")
        radii.append(float(re.search(r"circle\(([\d.]+)px", cp).group(1)))
    assert radii[1] > radii[0] * 1.3, radii


# ---------------------------------------------------------------- galería
def test_anillo_gira_solo(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    s.to("#ringv", "-innerHeight*.1")
    p.wait_for_timeout(600)
    r1 = p.evaluate("getComputedStyle(document.getElementById('ringRot')).getPropertyValue('--rot')")
    p.wait_for_timeout(1500)
    r2 = p.evaluate("getComputedStyle(document.getElementById('ringRot')).getPropertyValue('--rot')")
    assert r1 != r2
    assert p.locator(".ri").count() == 12 and p.locator(".ri.on").count() == 1


def test_anillo_abre_la_imagen_del_frente_y_navega(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    s.to("#ringv", "-innerHeight*.1")
    p.wait_for_timeout(500)
    cap = p.inner_text("#gcap")
    b = p.locator(".ri.on")
    box = b.bounding_box()
    p.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    p.wait_for_timeout(300)
    assert not p.evaluate("document.getElementById('lb').hidden")
    assert p.inner_text("#lbc") in (cap, p.inner_text("#gcap"))
    first = p.inner_text("#lbc")
    p.keyboard.press("ArrowRight")
    assert p.inner_text("#lbc") != first
    p.keyboard.press("Escape")
    assert p.evaluate("document.getElementById('lb').hidden")


def test_anillo_se_arrastra(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    s.to("#ringv", "-innerHeight*.1")
    p.wait_for_timeout(500)
    r = rect(p, "#ringv")
    before = p.inner_text("#gcap")
    p.mouse.move(r["x"] + r["width"] * .85, r["y"] + r["height"] * .2)
    p.mouse.down()
    p.mouse.move(r["x"] + r["width"] * .15, r["y"] + r["height"] * .2, steps=12)
    p.mouse.up()
    p.wait_for_timeout(300)
    assert p.inner_text("#gcap") != before
    assert p.evaluate("document.getElementById('lb').hidden"), "arrastrar no debe abrir el visor"


def test_anillo_con_teclado(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    s.to("#ringv", "-innerHeight*.1")
    p.locator(".ri").nth(4).focus()
    p.keyboard.press("Enter")
    assert not p.evaluate("document.getElementById('lb').hidden")
    assert p.inner_text("#lbc") == p.locator(".ri").nth(4).get_attribute("aria-label")
    p.keyboard.press("Escape")


# ---------------------------------------------------------------- tecnologías
def tech_words(p):
    return p.evaluate("[...document.querySelectorAll('#tringRot .tw')].map(w=>w.textContent)")


def test_anillo_de_tecnologias_cada_herramienta_una_vez(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    words = tech_words(p)
    assert len(words) == 36 and len(set(words)) == 36, words
    for w in ["C#", "Go", ".NET 8", "React", "SQL Server", "Playwright", "Selenium", "Cypress", "Jenkins", "Docker", "Cisco CCNA"]:
        assert w in words, w
    groups = p.evaluate("[...document.querySelectorAll('#tgroups button')].map(b=>[b.firstChild.textContent.trim(),+b.querySelector('em').textContent])")
    assert [g[0] for g in groups] == ["Lenguajes", "Interfaz", "API", "Datos", "Pruebas", "Entrega y seguridad"]
    assert sum(g[1] for g in groups) == 36
    assert p.locator("#stack").count() == 0, "la sección de stack repetía las mismas herramientas"


def test_anillo_de_tecnologias_gira_solo_y_se_pausa(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    s.to("#tring", "-innerHeight*.2")
    p.wait_for_timeout(500)
    a = p.evaluate("__app.techRot")
    p.wait_for_timeout(1200)
    b = p.evaluate("__app.techRot")
    assert abs(b - a) > 2, (a, b)
    p.click("#tPause")
    p.mouse.move(5, 5)
    p.wait_for_timeout(1800)
    c = p.evaluate("__app.techRot")
    p.wait_for_timeout(800)
    assert abs(p.evaluate("__app.techRot") - c) < 0.5
    assert p.get_attribute("#tPause", "aria-pressed") == "true"


def test_capa_al_pasar_el_cursor_se_enciende_y_gira_al_frente(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    s.to("#habilidades")
    p.wait_for_timeout(400)
    btn = p.locator("#tgroups button").nth(4)
    btn.hover()
    p.wait_for_timeout(1600)
    assert "hl" in p.get_attribute("#tring", "class")
    hit = p.evaluate("[...document.querySelectorAll('.tw.hit')].map(w=>w.textContent)")
    assert hit == ["Playwright", "Selenium", "Cypress", "Katalon", "Appium", "pytest", "Jest"]
    front = p.evaluate("(()=>{const r=__app.techRot;return [...document.querySelectorAll('.tw.hit')].map(w=>Math.cos((parseFloat(w.style.getPropertyValue('--a'))+r)*Math.PI/180))})()")
    assert sum(front) / len(front) > 0.6, front
    p.mouse.move(5, 5)
    p.wait_for_timeout(300)
    assert "hl" not in p.get_attribute("#tring", "class")


# ---------------------------------------------------------------- certificaciones y contacto
def test_filtro_de_certificaciones(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    visible = "[...document.querySelectorAll('.cat:not([hidden]) .cc')].length"
    assert p.evaluate(visible) == 17
    tabs = p.locator("#tabs button")
    for i in range(tabs.count()):
        b = tabs.nth(i)
        b.click()
        assert p.evaluate(visible) == int(b.locator("em").inner_text())
        assert p.locator("#tabs button[aria-pressed=true]").count() == 1 and b.get_attribute("aria-pressed") == "true"
    tabs.nth(0).click()
    assert p.evaluate(visible) == 17
    assert [int(x) for x in p.evaluate("[...document.querySelectorAll('.lstats b')].map(b=>b.textContent)")] == [10, 17, 6, 8]
    plats = p.evaluate("document.querySelectorAll('.lstats span')[2].textContent")
    for name in ["Cisco", "Fundación Carlos Slim", "Udemy", "hack4u", "Azul School", "Sololearn"]:
        assert name in plats, name


def test_copiar_correo(open_page):
    s = open_page(no_webgl=True)
    s.page.context.grant_permissions(["clipboard-read", "clipboard-write"], origin=s.base)
    s.page.click("#copy")
    s.page.wait_for_timeout(300)
    msg = s.page.inner_text("#copied")
    assert msg in ("Correo copiado", "Selecciona el correo para copiarlo")
    if msg == "Correo copiado":
        assert s.page.evaluate("navigator.clipboard.readText()") == "comando502@outlook.com"


def test_datos_de_contacto_del_cv(open_page):
    s = open_page(no_webgl=True)
    t = s.page.inner_text("#contacto")
    for v in ["comando502@outlook.com", "+502 4510-6549", "fredy-lopez-perez", "Fr3d7", "Guatemala"]:
        assert v in t, v


def test_no_hay_contenido_inventado(open_page):
    s = open_page(no_webgl=True)
    body = s.page.inner_text("body")
    for bad in ["$59.99", "$129.00", "Busco un equipo", "Lorem", "npm test", "Interfaz ilustrativa"]:
        assert bad not in body, bad


# ---------------------------------------------------------------- animaciones activadas o apagadas
def test_animaciones_activas_aunque_el_sistema_pida_menos(open_page):
    """El dueño quiere las animaciones: se ven aunque Windows tenga apagados los efectos; el botón las apaga y queda guardado."""
    s = open_page(reduced=True, no_webgl=True)
    p = s.page
    assert "anim" in p.evaluate("document.documentElement.className").split()
    assert p.get_attribute("#motionBtn", "aria-pressed") == "true"
    s.to("#ringv", "-innerHeight*.1")
    p.wait_for_timeout(400)
    a = p.evaluate("__app.ringRot")
    p.wait_for_timeout(1200)
    assert abs(p.evaluate("__app.ringRot") - a) > 2, "la galería debe girar sola"
    assert p.evaluate("getComputedStyle(document.querySelector('.spin svg')).animationName") == "rot", "las animaciones CSS no se apagan por el sistema"
    assert p.evaluate("getComputedStyle(document.querySelector('.logo')).transitionDuration") != "0s"
    s.to("#contacto")
    p.wait_for_timeout(300)
    c1 = p.evaluate("getComputedStyle(document.getElementById('contacto'),'::before').transform")
    p.wait_for_timeout(900)
    assert p.evaluate("getComputedStyle(document.getElementById('contacto'),'::before').transform") != c1, "los colores del contacto se mueven"
    p.evaluate("scrollBy(0,-300)")
    p.wait_for_timeout(700)
    with p.expect_navigation():
        p.click("#motionBtn")
    p.wait_for_function("document.documentElement.classList.contains('go')", timeout=20000)
    assert "static" in p.evaluate("document.documentElement.className").split()
    assert p.get_attribute("#motionBtn", "aria-pressed") == "false"
    with p.expect_navigation():
        p.click("#motionBtn")
    p.wait_for_function("document.documentElement.classList.contains('go')", timeout=20000)
    assert "anim" in p.evaluate("document.documentElement.className").split()
    assert s.errors == [], s.errors


def test_sin_animaciones_la_laptop_llena_el_lado_derecho(open_page):
    s = open_page(static=True, no_webgl=True)
    p = s.page
    assert "static" in p.evaluate("document.documentElement.className")
    assert p.locator(".cvcard").count() == 0
    hero, lap = rect(p, ".st0"), rect(p, ".h3d")
    assert lap["x"] > hero["x"] + hero["width"] * 0.5 and lap["height"] > 250, "la laptop 3D va a la derecha del nombre"
    assert busy(shot(p, visible_clip(p, lap))) > 20
    s1, s2 = rect(p, ".st1"), rect(p, ".st2")
    assert s2["x"] > s1["x"] + 100, "los dos bloques de texto van lado a lado"
    assert p.evaluate("[...document.querySelectorAll('#aboutBig span')].every(s=>s.classList.contains('on'))")
    assert not p.evaluate("document.getElementById('bars').classList.contains('wait')")
    assert p.locator(".ri").count() == 12


# ---------------------------------------------------------------- estructura pedida
def test_estructura_de_cinco_secciones_en_orden(open_page):
    """Sobre mí → Proyectos seleccionados → Habilidades y herramientas → Logros → Datos de contacto."""
    s = open_page(no_webgl=True)
    p = s.page
    ids = p.evaluate("[...document.querySelectorAll('main > section')].map(x=>x.id)")
    order = [ids.index(i) for i in ["top", "sobre", "proyectos", "habilidades", "logros", "contacto"]]
    assert order == sorted(order), ids
    for sec in ["p-tra", "p-jira", "p-shop", "carrera", "galeria"]:
        assert ids.index("proyectos") < ids.index(sec) < ids.index("habilidades"), sec
    eyebrows = p.evaluate("[...document.querySelectorAll('.eyebrow')].map(e=>e.textContent)")
    assert eyebrows == ["01", "02", "03", "04", "05 · Datos de contacto"], eyebrows
    titles = p.evaluate("[...document.querySelectorAll('.eyebrow')].map(e=>e.parentElement.querySelector('h2').textContent)")
    assert titles[:4] == ["Sobre mí", "Proyectos seleccionados", "Habilidades y herramientas", "Logros"], titles
    assert "Formación" in p.inner_text("#sobre") and "Competencias" in p.inner_text("#habilidades") and "Idiomas" in p.inner_text("#habilidades")
    assert p.locator("#logros .cat").count() == 4


# ---------------------------------------------------------------- sin repeticiones
def test_nombre_y_foto_una_sola_vez(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    photos = p.evaluate("[...document.images].filter(i=>/perfil/.test(i.getAttribute('src')||'')).length")
    assert photos == 1, photos
    main = p.evaluate("document.querySelector('main').innerText.replace(/\\s+/g,' ')")
    assert main.count("Fredy Junior López Pérez") == 0 and p.locator("main .name").count() == 1
    assert p.evaluate("document.querySelector('.spin text').textContent").count("Fredy") == 0


def test_no_hay_informacion_repetida(open_page):
    """Ningún párrafo, elemento de lista o título aparece dos veces en la página."""
    s = open_page(no_webgl=True)
    texts = s.page.evaluate("""[...document.querySelectorAll('main p, main li, main h2, main h3, main dd')]
        .filter(e=>!e.closest('.ri,.tw,.lap-scr'))
        .map(e=>e.textContent.replace(/\\s+/g,' ').trim()).filter(t=>t.length>24)""")
    seen, dup = set(), []
    for x in texts:
        if x in seen:
            dup.append(x)
        seen.add(x)
    assert dup == [], dup
    body = s.page.evaluate("document.querySelector('main').textContent")
    for once in ["pensum cerrado", "para que cada cambio llegue a producción", "beginners 1–4", "referencias", "2020 – 2025"]:
        assert body.lower().count(once) == 1, once


# ---------------------------------------------------------------- nombre, tarjetas universitarias y colores del contacto
def test_el_nombre_respira_y_reacciona_al_cursor(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    p.wait_for_function("document.querySelector('.name').classList.contains('live')", timeout=8000)
    p.mouse.move(5, 600)
    p.wait_for_timeout(800)
    a = p.evaluate("[...document.querySelectorAll('.name .ch')].map(c=>parseFloat(c.style.fontStretch))")
    p.wait_for_timeout(700)
    b = p.evaluate("[...document.querySelectorAll('.name .ch')].map(c=>parseFloat(c.style.fontStretch))")
    assert len(set(round(x) for x in a)) > 2, "una ola recorre las letras"
    assert a != b, "el nombre se mueve solo"
    c = p.locator(".name .ch").nth(1).bounding_box()
    p.mouse.move(c["x"] + c["width"] / 2, c["y"] + c["height"] / 2)
    p.wait_for_timeout(900)
    st = p.evaluate("[...document.querySelectorAll('.name .ch')].map(c=>parseFloat(c.style.fontStretch))")
    assert st.index(min(st)) in (0, 1, 2) and min(st) < 90, st
    assert "rgb(" in p.evaluate("document.querySelectorAll('.name .ch')[1].style.color")


def test_tarjeta_universitaria_aparece_sin_encimarse(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    s.to("#u-inv")
    p.wait_for_timeout(600)
    assert float(p.evaluate("getComputedStyle(document.querySelector('#u-inv .ucap')).opacity")) < 0.05, "al inicio solo se ve el círculo con su anillo"
    s.to("#u-inv", "innerHeight*.35")
    p.wait_for_timeout(800)
    assert float(p.evaluate("getComputedStyle(document.querySelector('#u-inv .ucap')).opacity")) > 0.95
    assert float(p.evaluate("getComputedStyle(document.querySelector('#u-inv .uring')).opacity")) < 0.05, "el anillo de texto ya se fue"
    cap = rect(p, "#u-inv .ucap")
    assert p.evaluate("getComputedStyle(document.querySelector('#u-inv .ucap')).position") == "absolute"
    assert cap["y"] + cap["height"] > p.viewport_size["height"] * 0.7, "la tarjeta va abajo, no arriba tapando"


def test_colores_del_contacto_en_movimiento(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    s.to("#contacto")
    p.wait_for_timeout(500)
    q = "[getComputedStyle(document.getElementById('contacto'),'::before').transform,getComputedStyle(document.getElementById('contacto'),'::after').transform,getComputedStyle(document.getElementById('cglow')).getPropertyValue('--gx')]"
    a = p.evaluate(q)
    p.mouse.move(5, 5)
    p.wait_for_timeout(1200)
    b = p.evaluate(q)
    assert a[0] != b[0] and a[1] != b[1] and a[2] != b[2], "se mueven solos, sin mover el cursor"


# ---------------------------------------------------------------- barra, anillo sin encimarse y contacto
def test_la_barra_se_pliega_al_bajar_y_vuelve_al_subir(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    s.to("#sobre")
    p.wait_for_timeout(200)
    full = p.evaluate("document.querySelector('.pill').getBoundingClientRect().width")
    p.mouse.move(700, 450)
    p.mouse.wheel(0, 500)
    p.wait_for_timeout(1300)
    assert "fold" in p.get_attribute("#nav", "class")
    assert float(p.evaluate("getComputedStyle(document.querySelector('.logo')).opacity")) < 0.05, "el logo se pliega"
    small = p.evaluate("document.querySelector('.pill').getBoundingClientRect().width")
    assert small < full * 0.5, (full, small)
    assert p.is_visible("#menuBtn"), "el menú sigue a mano"
    p.click("#menuBtn")
    p.wait_for_timeout(500)
    assert p.get_attribute("#menuBtn", "aria-expanded") == "true" and "fold" not in p.get_attribute("#nav", "class")
    p.keyboard.press("Escape")
    p.wait_for_timeout(300)
    p.mouse.wheel(0, 300)
    p.wait_for_timeout(1000)
    p.mouse.wheel(0, -250)
    p.wait_for_timeout(1300)
    assert "fold" not in p.get_attribute("#nav", "class")
    assert abs(p.evaluate("document.querySelector('.pill').getBoundingClientRect().width") - full) < 2


@pytest.mark.parametrize("size", [(850, 620), (1350, 620), (1440, 900)])
def test_palabras_del_anillo_no_tapan_los_botones(open_page, size):
    s = open_page("escritorio", no_webgl=True, size=size)
    p = s.page
    s.to("#tring", "-innerHeight*.2")
    p.wait_for_timeout(1500)
    for _ in range(3):
        low = p.evaluate("Math.max(...[...document.querySelectorAll('.tw')].map(w=>w.getBoundingClientRect().bottom))")
        top = p.evaluate("document.getElementById('tgroups').getBoundingClientRect().top")
        assert low < top - 4, (size, low, top)
        p.wait_for_timeout(900)


def test_palabras_del_anillo_no_se_enciman_entre_si(open_page):
    """Con las letras reales (Archivo), vecinas de frente o de espaldas nunca se tapan mientras el anillo gira."""
    s = open_page("escritorio", no_webgl=True, size=(1350, 620))
    p = s.page
    p.wait_for_function("document.fonts.check('800 30px Archivo')", timeout=8000)
    s.to("#tring", "-innerHeight*.2")
    p.mouse.move(5, 5)
    js = """(()=>{const rot=__app.techRot,T=[...document.querySelectorAll('.tw')],bad=[];
      const info=T.map(t=>{const a=(parseFloat(t.style.getPropertyValue('--a'))+rot)*Math.PI/180,r=t.getBoundingClientRect();return {n:t.textContent,s:Math.sin(a),l:r.left,r:r.right}});
      for(let i=0;i<info.length;i++){const A=info[i],B=info[(i+1)%info.length];
        if(Math.abs(A.s)<.75&&Math.abs(B.s)<.75&&Math.max(A.l,B.l)<Math.min(A.r,B.r)-2)bad.push(A.n+' / '+B.n)}
      return bad})()"""
    for _ in range(6):
        p.wait_for_timeout(1300)
        assert p.evaluate(js) == []


def test_contacto_con_difuminado_en_dos_colores(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    a = p.evaluate("getComputedStyle(document.getElementById('contacto'),'::before').backgroundImage")
    b = p.evaluate("getComputedStyle(document.getElementById('contacto'),'::after').backgroundImage")
    assert "rgb(139, 92, 246)" in a and "rgb(255, 47, 109)" in b, (a, b)
    s.to("#contacto")
    p.wait_for_timeout(600)
    img = shot(p)
    reds = int(((img[:, :, 0] > 220) & (img[:, :, 2] < 90)).sum())
    violets = int(((img[:, :, 2] > 170) & (img[:, :, 0] < 200)).sum())
    assert reds > 2000 and violets > 2000, (reds, violets)


# ---------------------------------------------------------------- menú, scroll suave, aparición y cursor
def test_menu_a_pantalla_completa(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    assert p.get_attribute("#menu", "aria-hidden") == "true" and not p.locator("#menu nav a").first.is_visible()
    p.click("#menuBtn")
    p.wait_for_timeout(800)
    assert p.get_attribute("#menuBtn", "aria-expanded") == "true" and "open" in p.get_attribute("#menu", "class")
    assert p.locator("#menu nav a").first.is_visible()
    assert p.evaluate("document.querySelector('main').inert") is True
    assert p.evaluate("document.activeElement.closest('#menu')!==null"), "el foco entra al menú"
    assert p.locator("#menu img").count() == 0, "el menú no repite la foto"
    p.keyboard.press("Escape")
    p.wait_for_timeout(300)
    assert p.get_attribute("#menuBtn", "aria-expanded") == "false"
    assert p.evaluate("document.activeElement.id") == "menuBtn"
    assert p.evaluate("document.querySelector('main').inert") is False


def test_rueda_del_raton_desplaza_suave(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    p.mouse.move(700, 450)
    p.mouse.wheel(0, 800)
    p.wait_for_timeout(60)
    mid = p.evaluate("scrollY")
    p.wait_for_timeout(1400)
    end = p.evaluate("scrollY")
    assert 0 < mid < 790, mid
    assert abs(end - 800) <= 4, end


def test_elementos_aparecen_al_bajar(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    sel = "#logros .lstats > div"
    assert "rv" in p.get_attribute(sel, "class") and "in" not in p.get_attribute(sel, "class").split()
    s.to("#logros", "-innerHeight*.3")
    p.wait_for_timeout(1300)
    assert "in" in p.get_attribute(sel, "class").split()
    assert float(p.evaluate(f"getComputedStyle(document.querySelector('{sel}')).opacity")) > 0.95


def test_efectos_al_pasar_el_cursor(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    assert p.locator("#cur").count() == 0, "cursor normal del sistema, sin círculo que lo siga"
    assert p.evaluate("getComputedStyle(document.getElementById('tring')).cursor") == "auto"
    s.to("#ringv", "-innerHeight*.1")
    p.click("#gPause")
    p.wait_for_timeout(1800)
    ri = p.locator(".ri.on")
    ri.hover()
    p.wait_for_timeout(900)
    assert ri.locator("img").evaluate("i=>getComputedStyle(i).transform") != "none", "la imagen se acerca al pasar el cursor"
    s.to("#logros", "innerHeight*.2")
    p.wait_for_timeout(1400)
    stat = p.locator(".lstats > div").first
    stat.hover()
    p.wait_for_timeout(500)
    assert stat.evaluate("a=>a.style.getPropertyValue('--mx')") != "", "luz que sigue al cursor"
    card = p.locator(".cc").first
    card.scroll_into_view_if_needed()
    p.wait_for_timeout(1200)
    card.hover()
    p.wait_for_timeout(400)
    assert card.evaluate("a=>getComputedStyle(a).transform") != "none", "la tarjeta se inclina"
    s.to("#top")
    p.wait_for_timeout(400)
    letter = p.locator(".name .ch").first
    letter.hover()
    p.wait_for_timeout(700)
    assert letter.evaluate("c=>getComputedStyle(c).transform") != "none"


def test_la_captura_del_proyecto_se_amplia(open_page):
    s = open_page(no_webgl=True)
    p = s.page
    s.to("#p-tra", "innerHeight*.4")
    p.wait_for_timeout(900)
    p.hover('[data-zoom="tra"]')  # con el cursor encima el carrusel se detiene
    cap = p.inner_text('[data-cap="tra"]')
    p.click('[data-zoom="tra"]')
    p.wait_for_timeout(500)
    assert p.is_visible("#lb") and p.inner_text("#lbc") == cap
    p.wait_for_function("document.getElementById('lbi').complete")
    assert p.evaluate("document.getElementById('lbi').naturalWidth") >= 1078
    p.keyboard.press("Escape")
    s.to("#p-shop", "innerHeight*.4")
    p.wait_for_timeout(900)
    p.click('.lap[data-lap="shop"]')
    p.wait_for_timeout(400)
    assert p.is_visible("#lb") and "/img/ec-" in p.evaluate("document.getElementById('lbi').src")
    assert p.inner_text("#lbc") == p.inner_text('[data-cap="shop"]')
    p.keyboard.press("Escape")


# ---------------------------------------------------------------- regresión visual
REG = [("#top", "inicio"), ("#sobre", "sobre"), ("#proyectos", "proyectos"), ("#habilidades", "habilidades"), ("#logros", "logros"), ("#contacto", "contacto")]


@pytest.mark.parametrize("vp", ["escritorio", "telefono"])
@pytest.mark.parametrize("sel,name", REG)
def test_regresion_visual(open_page, vp, sel, name):
    s = open_page(vp, static=True, no_webgl=True)
    p = s.page
    p.evaluate("document.querySelectorAll('.cur').forEach(e=>e.remove())")
    el = p.locator(sel)
    el.scroll_into_view_if_needed()
    p.wait_for_timeout(300)
    img = Image.open(io.BytesIO(el.screenshot(animations="disabled"))).convert("RGB")
    BASE_DIR.mkdir(exist_ok=True)
    ref = BASE_DIR / f"{name}-{vp}.png"
    if os.environ.get("UPDATE_BASELINE") == "1" or not ref.exists():
        img.save(ref)
        pytest.skip("línea base creada: " + ref.name)
    base = Image.open(ref).convert("RGB")
    assert base.size == img.size, f"cambió el tamaño de {name}: {base.size} → {img.size}"
    diff = np.abs(np.asarray(base, np.int16) - np.asarray(img, np.int16)).max(axis=2)
    ratio = float((diff > 24).mean())
    if ratio >= 0.005:
        Image.fromarray((diff > 24).astype(np.uint8) * 255).save(BASE_DIR / f"{name}-{vp}.diff.png")
    assert ratio < 0.005, f"{name}: {ratio:.2%} de píxeles distintos"
