/* Portafolio Fredy López: contenido, interacción y escenas 3D.
   Las escenas 3D usan CSS 3D, que funciona en cualquier navegador. La escena principal usa WebGL (js/hero-gl.js)
   solo si el navegador lo permite; si no, usa su versión en CSS 3D. Depende de js/core.js y js/screens.js. */
{
const F = window.FL, SC = window.FLS;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const html = document.documentElement;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
const MOTION = html.classList.contains('anim');
const { clamp, lerp, sm, ease } = F;
let GL = html.classList.contains('gl') && !!window.THREE && typeof window.FLHeroGL === 'function';
if (!GL) html.classList.remove('gl');
if (FINE) html.classList.add('fine');
let vw = innerWidth, vh = innerHeight, sy = scrollY, mx = 0, my = 0, px = vw / 2, py = vh / 2;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const imgSrc = (k, small) => 'img/' + (small ? 'sm/' : '') + k + '.jpg';

/* ---------- contenido generado desde los datos ---------- */
$('#apiList').innerHTML = Object.entries(F.API).map(([c, v]) => '<div><b>' + esc(c) + '</b><span>' + v.length + (v.length === 1 ? ' endpoint' : ' endpoints') + '</span></div>').join('');
$('#kApi').textContent = F.apiCount(); $('#kCtl').textContent = Object.keys(F.API).length;
/* certificaciones */
const CAT_COLOR = { sec: '#ff4a2b', dev: '#7fb2ff', db: '#5fd39a', net: '#c9a7ff' };
const CAT_NOTE = { sec: 'Hacking ético, pruebas de penetración con Metasploit, seguridad web y Python ofensivo.', dev: 'APIs con .NET 8, React con ASP.NET Core y Clean Architecture, C++ y desarrollo web.', db: 'Administración de bases de datos y consultas SQL.', net: 'Programa CCNA v7 de Cisco completo: fundamentos, switching, routing, wireless, redes empresariales y automatización.' };
const BADGE = { 'Cisco': 'Cisco', 'Fundación Carlos Slim': 'FCS', 'Udemy': 'U', 'hack4u': 'h4u', 'Azul School': 'AZ', 'Sololearn': 'SL' };
$('#cTotal').textContent = F.certTotal(); $('#cPlat').textContent = F.certPlatforms().length;
$('#tabs').innerHTML = '<button type="button" data-f="all" aria-pressed="true">Todas <em>' + F.certTotal() + '</em></button>' + F.CERTS.map(c => '<button type="button" data-f="' + c.id + '" aria-pressed="false">' + esc(c.name) + ' <em>' + c.items.length + '</em></button>').join('');
$('#cats').innerHTML = F.CERTS.map(c => '<div class="cat" data-c="' + c.id + '" style="--k:' + CAT_COLOR[c.id] + '"><div class="cat-h"><h3>' + esc(c.name) + '</h3><b>' + (c.id === 'net' ? 'CCNA v7 completo, 3 de 3 cursos' : c.items.length + ' certificaciones') + '</b><p>' + esc(CAT_NOTE[c.id]) + '</p></div><ul class="cards">' + c.items.map(it => '<li class="cc tilt spot"><i>' + esc(BADGE[it[1]]) + '</i><div><b>' + esc(it[0]) + '</b><small>' + esc(it[1]) + '</small></div></li>').join('') + '</ul></div>').join('');
const tabs = $$('#tabs button'), cats = $$('.cat');
tabs.forEach(b => b.addEventListener('click', () => { const f = b.dataset.f, vis = F.certVisible(f); tabs.forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); cats.forEach((c, i) => { c.hidden = !vis[i]; }); }));

/* ---------- pantallas generadas con datos reales (canvas 2D, sin WebGL) ---------- */
function paintScreens() { const cache = {}; $$('img[data-scr]').forEach(img => { const n = img.dataset.scr; img.src = cache[n] || (cache[n] = SC.canvas(n).toDataURL('image/jpeg', 0.9)); }); }
paintScreens();
if (document.fonts) document.fonts.ready.then(paintScreens);

/* ---------- visor de imágenes ---------- */
const lb = $('#lb'), lbi = $('#lbi'), lbc = $('#lbc'); let lbFrom = null, lbIdx = 0;
const GALLIST = F.GAL.map(g => ({ src: imgSrc(g.k), c: g.c }));
let lbList = GALLIST;
function showLB(i) { lbIdx = (i + lbList.length) % lbList.length; const g = lbList[lbIdx]; lbi.src = g.src; lbi.alt = g.c; lbc.textContent = g.c; }
function openLB(i, from, x, y, list) {
  lbList = list || GALLIST; showLB(i); lbFrom = from || null; lb.hidden = false; lb.classList.remove('open');
  const fr = lb.querySelector('figure').getBoundingClientRect();
  lb.style.setProperty('--ox', ((x != null ? x : vw / 2) - fr.left).toFixed(0) + 'px'); lb.style.setProperty('--oy', ((y != null ? y : vh / 2) - fr.top).toFixed(0) + 'px');
  void lb.offsetWidth; lb.classList.add('open'); $('#lbx').focus();
}
function closeLB() { lb.hidden = true; lb.classList.remove('open'); if (lbFrom) lbFrom.focus({ preventScroll: true }); }
$('#lbx').onclick = closeLB; $('#lbp').onclick = () => showLB(lbIdx - 1); $('#lbn').onclick = () => showLB(lbIdx + 1);
lb.addEventListener('click', e => { if (e.target === lb) closeLB(); });
addEventListener('keydown', e => { if (lb.hidden) return; if (e.key === 'Escape') closeLB(); else if (e.key === 'ArrowLeft') showLB(lbIdx - 1); else if (e.key === 'ArrowRight') showLB(lbIdx + 1); });

/* ---------- precarga: progreso real de las imágenes que se ven primero ---------- */
let finished = false, introStart = 0;
function fin() { if (finished) return; finished = true; clearInterval(window.__pi); window.__set(100); setTimeout(() => { window.__go(); introStart = performance.now(); }, 450); }
{
  const first = ['img/perfil-duo.jpg', 'img/tr-traduccion.jpg', 'img/g-tablero.jpg', 'img/tr-icon.png'];
  let done = 0; const step = () => { done++; window.__set(25 + 75 * done / first.length); if (done === first.length) fin(); };
  first.forEach(src => { const im = new Image(); im.onload = im.onerror = step; im.src = src; });
  setTimeout(fin, 8000);
}

/* ---------- laptops en CSS 3D ---------- */
function lapOf(el) {
  return { el, rig: el.querySelector('.lap-rig'), lid: el.querySelector('.lap-lid'), imgs: [...el.querySelectorAll('.lap-scr > img, .lap-scr > canvas')], cur: 0,
    show(i) { if (i === this.cur || !this.imgs[i]) return; this.imgs[this.cur].classList.remove('on'); this.imgs[i].classList.add('on'); this.cur = i; },
    pose(ry, rx, open) { this.el.style.setProperty('--ry', ry.toFixed(2) + 'deg'); this.el.style.setProperty('--rx', rx.toFixed(2) + 'deg'); this.el.style.setProperty('--open', open.toFixed(2) + 'deg'); } };
}
const LAPS = ['tra', 'jira', 'shop'].map(key => {
  const L = lapOf($('.lap[data-lap="' + key + '"]')); L.key = key; L.sec = $('#p-' + key);
  L.dots = $('[data-dots="' + key + '"]'); L.cap = $('[data-cap="' + key + '"]'); L.t = 0; L.hover = false; L.focus = false; L.tilt = { x: 0, y: 0 };
  L.dots.innerHTML = F.PROJECT_CAPS[key].map((c, i) => '<li><button type="button" aria-label="Pantalla ' + (i + 1) + ': ' + esc(c) + '" aria-current="' + (i === 0) + '"></button></li>').join('');
  L.btns = [...L.dots.querySelectorAll('button')];
  /* los cambios automáticos no se anuncian al lector de pantalla; los que elige el visitante, sí */
  L.setScreen = (i, auto) => { L.show(i); L.btns.forEach((b, j) => b.setAttribute('aria-current', String(j === i))); L.cap.setAttribute('aria-live', auto ? 'off' : 'polite'); L.cap.textContent = F.PROJECT_CAPS[key][i]; };
  L.btns.forEach((b, i) => b.addEventListener('click', () => { L.t = 0; L.setScreen(i); }));
  L.setScreen(0, true);
  /* el carrusel se detiene mientras el cursor está sobre la laptop o sus botones, o el teclado tiene el foco ahí */
  const box = L.el.closest('.stick') || L.el;
  if (FINE) { box.addEventListener('pointerenter', () => { L.hover = true; }); box.addEventListener('pointerleave', () => { L.hover = false; }); }
  box.addEventListener('focusin', e => { L.focus = e.target.matches(':focus-visible'); });
  box.addEventListener('focusout', e => { if (!box.contains(e.relatedTarget)) L.focus = false; });
  L.list = () => L.imgs.map((im, i) => ({ src: im.currentSrc || im.src, c: F.PROJECT_CAPS[key][i] }));
  const zoom = (from, x, y) => openLB(L.cur, from, x, y, L.list());
  L.el.addEventListener('click', e => zoom(L.el, e.clientX, e.clientY));
  $('[data-zoom="' + key + '"]').addEventListener('click', e => zoom(e.currentTarget));
  if (FINE && MOTION) { L.el.addEventListener('pointermove', e => { const r = L.el.getBoundingClientRect(); L.tilt = { x: (e.clientX - r.left) / r.width - .5, y: (e.clientY - r.top) / r.height - .5 }; }); L.el.addEventListener('pointerleave', () => { L.tilt = { x: 0, y: 0 }; }); }
  return L;
});
function updateLap(L, rdt) {
  const r = L.sec.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
  const q = F.passProgress(r.top, r.height, vh), a = ease(sm(0, .3, q)), b = sm(.78, 1, q);
  L.pose(lerp(-34, -4, a) + lerp(0, 18, b) + L.tilt.x * 12, lerp(-24, -14, a) - L.tilt.y * 6, lerp(-88, 8, ease(sm(0, .22, q))));
  /* las pantallas cambian solas cada 2 segundos mientras la laptop está a la vista */
  const lr = L.el.getBoundingClientRect();
  if (lr.bottom < 0 || lr.top > vh || L.hover || L.focus || !lb.hidden || menuOpen) return;
  const s = F.autoScreen(L.t, L.cur, L.imgs.length, rdt); L.t = s.t;
  if (s.cur !== L.cur) L.setScreen(s.cur, true);
}
if (!MOTION) LAPS.forEach(L => L.pose(-12, -14, 8));

/* ---------- escena principal ---------- */
const tfin = $('#tfin'), tfinCmd = $('#tfinCmd'), tfinOut = $('#tfinOut'), FINCMD = 'cd sobre-mi', FINOUT = 'Abriendo 01 · Sobre mí';
const track = $('#top'), pin = $('#pin'), stEls = $$('.st'), hdots = $$('#dots li'), shL = $('#shL'), shR = $('#shR'), fo = $('#fadeout');
/* la pantalla de la laptop principal es una terminal animada con comandos reales de los repositorios */
const TERMN = SC.terminal(); TERMN.canvas.className = 'on'; TERMN.canvas.setAttribute('aria-hidden', 'true'); $('#termSlot').appendChild(TERMN.canvas);
TERMN.draw(MOTION ? 0 : TERMN.loop - 2000);
let TTEX = null;
const HL = lapOf($('.lap[data-lap="hero"]')), hlap = $('#hlap');
let HGL = null;
if (GL) {
  try {
    const T = window.THREE;
    TTEX = new T.CanvasTexture(TERMN.canvas); TTEX.encoding = T.sRGBEncoding; TTEX.anisotropy = 4;
    HGL = window.FLHeroGL(pin, $('#gl'), [TTEX, TTEX, TTEX, TTEX]);
  } catch (e) { console.error(e); GL = false; html.classList.remove('gl'); }
}
function heroStages(p) {
  let si = 0; const ops = [];
  stEls.forEach((el, i) => { const o = F.stageOpacity(i, p); ops[i] = o; if (o > .5) si = i; const w = F.STAGE_WIN[i]; el.style.opacity = o.toFixed(3); el.style.transform = 'translateY(' + ((1 - o) * (p < w[1] ? 40 : -40)).toFixed(1) + 'px)'; el.style.visibility = o < .01 ? 'hidden' : 'visible'; });
  hdots.forEach((d, i) => d.classList.toggle('on', i === si));
  shL.style.opacity = Math.max(ops[0], ops[1]).toFixed(3); shR.style.opacity = ops[2].toFixed(3); fo.style.opacity = sm(.965, 1, p).toFixed(3);
  /* al entrar a la pantalla, la terminal llena la vista y el scroll escribe el comando que lleva a la siguiente sección */
  tfin.style.opacity = sm(.87, .91, p).toFixed(3);
  const nc = Math.round(sm(.9, .95, p) * FINCMD.length), txt = FINCMD.slice(0, nc); if (tfinCmd.textContent !== txt) tfinCmd.textContent = txt;
  const ot = p > .955 ? FINOUT : ''; if (tfinOut.textContent !== ot) tfinOut.textContent = ot;
}
function updateHero(dt, t, now) {
  const r = track.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
  const H = pin.clientHeight, p = F.pinProgress(r.top, r.height, H), phone = pin.clientWidth / H < .85;
  const ik = finished ? clamp((now - introStart) / 1900, 0, 1) : 0, ie = ease(ik);
  heroStages(p);
  TERMN.setFinal(p > .8);
  if (TERMN.draw(now) && TTEX) TTEX.needsUpdate = true;
  if (GL && HGL) { HGL.render(p, dt, t, ie, ik, mx, my); return; }
  const o = F.heroCssPose(p, phone), bob = Math.sin(t * 1.2) * 6, rise = (1 - ie) * 60;
  hlap.style.left = o.x + '%'; hlap.style.top = o.y + '%';
  hlap.style.transform = 'translate(-50%,-30%) translateY(' + (bob + rise).toFixed(1) + 'px) scale(' + o.s.toFixed(3) + ')';
  HL.pose(o.ry + mx * 6 * (1 - sm(.8, 1, p)), o.rx + my * 4 * (1 - sm(.8, 1, p)), lerp(-88, 6, ie));
  if (!HL.lit) { const br = clamp((ik - .4) / .4, 0, 1); HL.imgs[0].parentNode.style.filter = br < 1 ? 'brightness(' + br.toFixed(3) + ')' : ''; HL.lit = br >= 1; }
  HL.show(F.heroScreen(p));
}

/* ---------- galería: anillo inclinado que gira solo ---------- */
const ringv = $('#ringv'), ringRot = $('#ringRot'), gcap = $('#gcap');
ringRot.innerHTML = F.GAL.map((g, i) => '<button type="button" class="ri" role="listitem" data-i="' + i + '" style="--a:' + (i * 360 / F.GAL.length).toFixed(3) + 'deg" aria-label="' + esc(g.c) + '"><img src="' + imgSrc(g.k, true) + '" alt="" loading="lazy"></button>').join('');
const RI = $$('.ri');
let rot = 0, rvel = -7, rdrag = null, rlast = -1, rvis = false, rhover = false, gPaused = false;
const RING = {
  size() { const w = RI[0].offsetWidth || 300; ringRot.style.setProperty('--r', F.ringRadius(RI.length, w, w * .14).toFixed(1) + 'px'); },
  paint() {
    ringRot.style.setProperty('--rot', rot.toFixed(2) + 'deg');
    RI.forEach((b, i) => { const f = F.ringFacing(i, RI.length, rot); b.style.setProperty('--dim', (lerp(.62, 0, (f + 1) / 2)).toFixed(3)); });
    const fi = F.ringFront(RI.length, rot);
    if (fi !== rlast) { if (rlast >= 0) RI[rlast].classList.remove('on'); RI[fi].classList.add('on'); gcap.textContent = F.GAL[fi].c; rlast = fi; }
  }
};
RING.size(); RING.paint();
new IntersectionObserver(e => { rvis = e[0].isIntersecting; }).observe(ringv);
ringv.addEventListener('pointerdown', e => { rdrag = { x: e.clientX, r: rot, lx: e.clientX, lt: performance.now(), v: 0, moved: false, target: e.target.closest('.ri') }; });
ringv.addEventListener('pointerenter', () => { rhover = true; }); ringv.addEventListener('pointerleave', () => { rhover = false; });
addEventListener('pointermove', e => {
  if (rdrag) { const dx = e.clientX - rdrag.x; if (Math.abs(dx) > 6) rdrag.moved = true; rot = rdrag.r + dx * .25; const now = performance.now(); rdrag.v = (e.clientX - rdrag.lx) / Math.max(1, now - rdrag.lt) * 250; rdrag.lx = e.clientX; rdrag.lt = now; RING.paint(); }
  if (tdrag) { const dx = e.clientX - tdrag.x; if (Math.abs(dx) > 6) tdrag.moved = true; trotDeg = tdrag.r + dx * .18; const now = performance.now(); tdrag.v = (e.clientX - tdrag.lx) / Math.max(1, now - tdrag.lt) * 180; tdrag.lx = e.clientX; tdrag.lt = now; paintTech(); }
});
addEventListener('pointerup', e => {
  if (rdrag) { const d = rdrag; rdrag = null; if (d.moved) { rvel = clamp(d.v, -160, 160); } else if (d.target) { openLB(+d.target.dataset.i, d.target, e.clientX, e.clientY); } }
  if (tdrag) { const d = tdrag; tdrag = null; if (d.moved) tvel = clamp(d.v, -120, 120); }
});
addEventListener('pointercancel', () => { rdrag = null; tdrag = null; });
RI.forEach(b => b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLB(+b.dataset.i, b); } }));
RI.forEach((b, i) => b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { rot = -i * 360 / RI.length; RING.paint(); } }));
function pauseBtn(btn, set) { btn.addEventListener('click', () => { const p = btn.getAttribute('aria-pressed') !== 'true'; btn.setAttribute('aria-pressed', String(p)); btn.textContent = p ? 'Reanudar giro' : 'Pausar giro'; set(p); }); }
pauseBtn($('#gPause'), p => { gPaused = p; });
function updateRing(dt) {
  if (!rvis || rdrag) return;
  const want = gPaused ? 0 : rhover ? -1.6 : -7;
  rvel = lerp(rvel, want, 1 - Math.exp(-dt * 1.4)); rot += rvel * dt; RING.paint();
}

/* ---------- tecnologías: anillo de palabras, cada herramienta una vez y agrupada por capa ---------- */
const TR = F.techRing(), tring = $('#tring'), trot = $('#tringRot'), STY = ['s1', 's2', 's3', 's4', 's5'];
trot.innerHTML = TR.map((x, i) => '<span class="tw ' + STY[i % STY.length] + '" role="listitem" data-g="' + x.g + '" aria-label="' + esc(x.t + ', ' + F.TECH_GROUPS[x.g].name) + '">' + esc(x.t) + '</span>').join('');
const TW = $$('.tw'), tgroups = $('#tgroups');
tgroups.innerHTML = F.TECH_GROUPS.map((g, i) => '<button type="button" data-g="' + i + '" aria-pressed="false">' + esc(g.name) + ' <em>' + g.tools.length + '</em></button>').join('');
const TGB = $$('#tgroups button');
$('#tTotal').textContent = TR.length; $('#tGroups').textContent = F.TECH_GROUPS.length;
let tAng = [], trotDeg = 0, tvel = -5, tdrag = null, tvis = false, tAim = null, tHover = false, tPaused = false, tPinned = -1;
function sizeTech() {
  const k = vw < 760 ? .62 : 1, L = F.ringLayout(TW.map(w => w.offsetWidth * k), 44 * k);
  tAng = L.angles; TW.forEach((w, i) => w.style.setProperty('--a', tAng[i].toFixed(3) + 'deg'));
  trot.style.setProperty('--r', L.r.toFixed(1) + 'px');
  tring.style.setProperty('--persp', Math.round(L.r * 3.4) + 'px');
}
function paintTech() {
  trot.style.setProperty('--rot', trotDeg.toFixed(2) + 'deg');
  TW.forEach((w, i) => { const f = Math.cos((tAng[i] + trotDeg) * Math.PI / 180); w.style.setProperty('--op', (f > 0 ? lerp(.34, 1, f) : lerp(.34, .16, -f)).toFixed(3)); });
}
function lightGroup(g) {
  tring.classList.toggle('hl', g >= 0);
  TW.forEach(w => w.classList.toggle('hit', +w.dataset.g === g));
  if (g < 0) { tAim = null; return; }
  const idx = TW.map((w, i) => (+w.dataset.g === g ? i : -1)).filter(i => i >= 0);
  tAim = F.ringToFront(tAng, idx);
  if (!MOTION) { trotDeg = tAim; paintTech(); }
}
TGB.forEach(b => {
  const g = +b.dataset.g;
  b.addEventListener('pointerenter', () => lightGroup(g)); b.addEventListener('focus', () => lightGroup(g));
  const off = () => lightGroup(tPinned);
  b.addEventListener('pointerleave', off); b.addEventListener('blur', off);
  b.addEventListener('click', () => { tPinned = tPinned === g ? -1 : g; TGB.forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.g === tPinned))); lightGroup(tPinned === -1 && b.matches(':hover') ? g : tPinned); });
});
tring.addEventListener('pointerdown', e => { tdrag = { x: e.clientX, r: trotDeg, lx: e.clientX, lt: performance.now(), v: 0, moved: false }; tAim = null; });
tring.addEventListener('pointerenter', () => { tHover = true; }); tring.addEventListener('pointerleave', () => { tHover = false; });
new IntersectionObserver(e => { tvis = e[0].isIntersecting; }).observe(tring);
pauseBtn($('#tPause'), p => { tPaused = p; });
function fitTech() {
  sizeTech(); paintTech();
  const box = tring.getBoundingClientRect(); let low = -Infinity, high = Infinity;
  TW.forEach(w => { const r = w.getBoundingClientRect(); if (r.width) { low = Math.max(low, r.bottom); high = Math.min(high, r.top); } });
  tring.style.marginBottom = Math.max(18, Math.ceil(low - box.bottom) + 26) + 'px';
  tring.style.marginTop = Math.max(0, Math.ceil(box.top - high) + 10) + 'px';
}
fitTech();
if (document.fonts) document.fonts.ready.then(fitTech);
if ('ResizeObserver' in window) { let rq = 0; const ro = new ResizeObserver(() => { cancelAnimationFrame(rq); rq = requestAnimationFrame(fitTech); }); TW.forEach(w => ro.observe(w)); }
function updateTech(dt) {
  if (!tvis || tdrag) return;
  if (tAim != null) { const d = ((tAim - trotDeg) % 360 + 540) % 360 - 180; trotDeg += d * (1 - Math.exp(-dt * 4)); tvel = 0; }
  else { const want = tPaused ? 0 : tHover ? -1.2 : -5; tvel = lerp(tvel, want, 1 - Math.exp(-dt * 1.4)); trotDeg += tvel * dt; }
  paintTech();
}

/* ---------- menú a pantalla completa ---------- */
const menu = $('#menu'), mbtn = $('#menuBtn'), mainEl = $('main'), footEl = $('footer');
let menuOpen = false;
function setMenu(open, refocus) {
  menuOpen = open; menu.classList.toggle('open', open); menu.setAttribute('aria-hidden', String(!open));
  mbtn.setAttribute('aria-expanded', String(open)); mbtn.firstChild.nodeValue = open ? 'Cerrar ' : 'Menú '; if (open) nav.classList.remove('fold');
  mainEl.inert = open; footEl.inert = open; html.classList.toggle('menu-open', open);
  if (open) setTimeout(() => { if (menuOpen) menu.querySelector('nav a').focus({ preventScroll: true }); }, 60);
  else if (refocus) mbtn.focus({ preventScroll: true });
}
mbtn.addEventListener('click', () => setMenu(!menuOpen));
menu.addEventListener('click', e => { if (!e.target.closest('a')) setMenu(false, true); });
addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen) setMenu(false, true); });

/* ---------- animaciones: el visitante puede apagarlas (queda guardado en su navegador) ---------- */
{
  const mo = $('#motionBtn'); let ok = true;
  try { localStorage.setItem('fl-test', '1'); localStorage.removeItem('fl-test'); } catch (e) { ok = false; }
  mo.setAttribute('aria-pressed', String(MOTION)); mo.title = MOTION ? 'Apagar animaciones' : 'Encender animaciones';
  if (!ok) mo.hidden = true;
  mo.addEventListener('click', () => { try { localStorage.setItem('fl-motion', MOTION ? 'off' : 'on'); } catch (e) { return; } location.reload(); });
}

/* ---------- desplazamiento suave con la rueda y saltos a cada sección ---------- */
const SMOOTH = MOTION && FINE && !html.classList.contains('osrm');
const maxY = () => document.documentElement.scrollHeight - innerHeight;
let sTarget = scrollY, sCur = scrollY, sOn = false, glide = null;
function canScrollInside(el, dy) {
  for (; el && el !== document.body && el !== html; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) { if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true; }
  }
  return false;
}
if (SMOOTH) {
  addEventListener('wheel', e => {
    if (e.ctrlKey || menuOpen || !lb.hidden || Math.abs(e.deltaX) > Math.abs(e.deltaY) || canScrollInside(e.target, e.deltaY)) return;
    e.preventDefault();
    if (!sOn) { sCur = scrollY; sTarget = scrollY; }
    glide = null; sOn = true;
    sTarget = clamp(sTarget + e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1), 0, maxY());
  }, { passive: false });
}
function stepScroll(dt, now) {
  if (glide) {
    const k = clamp((now - glide.t0) / glide.dur, 0, 1), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    sCur = lerp(glide.from, glide.to, e); scrollTo(0, sCur);
    if (k >= 1) { const t = glide.el, kb = glide.kb; glide = null; sOn = false; sTarget = sCur; if (kb) { if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } }
    return;
  }
  if (!sOn) return;
  sCur = lerp(sCur, sTarget, 1 - Math.exp(-dt * 9));
  if (Math.abs(sTarget - sCur) < .5) { sCur = sTarget; sOn = false; }
  scrollTo(0, sCur);
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return;
  const id = a.getAttribute('href'); if (id.length < 2) return;
  const t = document.getElementById(decodeURIComponent(id.slice(1))); if (!t) return;
  e.preventDefault();
  if (menuOpen) setMenu(false);
  const to = clamp(t.getBoundingClientRect().top + scrollY, 0, maxY()), kb = e.detail === 0;
  if (!MOTION) { scrollTo(0, to); if (kb) { if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } return; }
  glide = { from: scrollY, to, t0: performance.now(), dur: clamp(Math.abs(to - scrollY) / 4200, .7, 1.7) * 1000, el: t, kb }; sCur = scrollY;
});

/* ---------- aparición al entrar en pantalla ---------- */
if (MOTION && 'IntersectionObserver' in window) {
  const groups = ['.pi > *', '.lstats > div', '.sub', '.ptxt > *', '.tl > li', '.lang > div', '.skills > div', '.cl > li', '#cats > .cat', '.tfoot > *', '.gfoot > *', '.cgrid > div > *', '.ag h2', '.ag .eyebrow', '.side h3'];
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -6% 0px' });
  groups.forEach(sel => $$(sel).forEach(el => { if (el.classList.contains('rv')) return; const sib = [...el.parentNode.children].filter(c => c.matches(sel)); el.style.setProperty('--d', (Math.min(sib.indexOf(el), 6) * .08).toFixed(2) + 's'); el.classList.add('rv'); io.observe(el); }));
}

/* ---------- efectos del DOM ---------- */
const nav = $('#nav'), bar = $('#bar');
let lastY = scrollY;
function onScroll() {
  sy = scrollY; const Hd = document.documentElement.scrollHeight - vh; bar.style.transform = 'scaleX(' + (Hd > 0 ? sy / Hd : 0) + ')';
  const dy = sy - lastY; lastY = sy;
  if (!menuOpen) { if (sy < 120 || (dy < -6 && dy > -400)) nav.classList.remove('fold'); else if (dy > 6 && dy < 400) nav.classList.add('fold'); }
  if (MOTION) { if (rvis && !rdrag && !gPaused) rvel = clamp(rvel - dy * .03, -60, 60); if (tvis && !tdrag && tAim == null && !tPaused) tvel = clamp(tvel - dy * .02, -40, 40); }
  if ((sOn || glide) && Math.abs(sy - sCur) > 3) { sOn = false; glide = null; }
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();
addEventListener('resize', () => { vw = innerWidth; vh = innerHeight; if (HGL) HGL.size(); RING.size(); RING.paint(); fitTech(); sizeUni(); });
addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; mx = px / vw * 2 - 1; my = py / vh * 2 - 1; }, { passive: true });
/* el nombre del inicio letra por letra, para que reaccione al cursor */
{ let n = 0; $$('.name .ln > span').forEach(sp => { const t = sp.textContent; sp.textContent = ''; [...t].forEach(ch => { const c = document.createElement('span'); c.className = 'ch'; c.textContent = ch; c.style.setProperty('--i', n++); sp.appendChild(c); }); }); }
const NAME = $('.name'), NCH = $$('.name .ch'); let nameLive = false;
/* el nombre respira: una ola recorre las letras (ancho y peso de la letra variable) y las cercanas al cursor se estrechan, se aclaran y suben */
function updateName(t, now) {
  if (!nameLive) { if (finished && introStart > 0 && now - introStart > 1900) { NAME.classList.add('live'); nameLive = true; } else return; }
  const r = NAME.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh || +getComputedStyle(NAME.closest('.st')).opacity < .02) return;
  const pos = NCH.map(c => { const b = c.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }), sg = parseFloat(getComputedStyle(NAME).fontSize) * .62, s2 = 2 * sg * sg;
  NCH.forEach((c, i) => {
    const dx = px - pos[i][0], dy = py - pos[i][1], k = FINE ? Math.exp(-(dx * dx + dy * dy) / s2) : 0;
    c.k = lerp(c.k || 0, k, .16); const w = .5 + .5 * Math.sin(t * 1.7 - i * .62), q = c.k;
    c.style.fontStretch = lerp(125 - 13 * w, 68, q).toFixed(1) + '%';
    c.style.fontWeight = Math.round(lerp(770 + 60 * w, 430, q));
    c.style.transform = 'translateY(' + (-q * 9 - w * 1.5).toFixed(2) + '%)';
    c.style.color = q > .02 ? 'rgb(' + Math.round(lerp(243, 255, q)) + ',' + Math.round(lerp(240, 74, q)) + ',' + Math.round(lerp(234, 43, q)) + ')' : '';
  });
}
$('.name').setAttribute('aria-label', 'Fredy López');
$$('.name .ln').forEach(l => l.setAttribute('aria-hidden', 'true'));
$$('.lstats > div, .ucap').forEach(el => el.classList.add('spot'));
if (FINE) {
  document.addEventListener('pointerover', e => {
    const t = e.target;
    const b = t.closest('.btn'); if (b && !b.contains(e.relatedTarget)) { const r = b.getBoundingClientRect(); b.style.setProperty('--bx', (e.clientX - r.left) + 'px'); b.style.setProperty('--by', (e.clientY - r.top) + 'px'); }
  });
  document.addEventListener('pointermove', e => { const s = e.target.closest && e.target.closest('.spot'); if (!s) return; const r = s.getBoundingClientRect(); s.style.setProperty('--mx', (e.clientX - r.left) + 'px'); s.style.setProperty('--my', (e.clientY - r.top) + 'px'); }, { passive: true });
  $$('.mag').forEach(b => { b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .22) + 'px,' + ((e.clientY - r.top - r.height / 2) * .3) + 'px)'; }); b.addEventListener('pointerleave', () => { b.style.transform = ''; }); });
  $$('.tilt').forEach(c => { c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.transform = 'perspective(900px) rotateX(' + ((.5 - y) * 10) + 'deg) rotateY(' + ((x - .5) * 12) + 'deg)'; }); c.addEventListener('pointerleave', () => { c.style.transform = ''; }); });
}
const bars = $('#bars');
{ const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { bars.classList.remove('wait'); io.disconnect(); } }, { threshold: .3 }); if (!MOTION) bars.classList.remove('wait'); else io.observe(bars); }
const ab = $('#aboutBig'); let wsp = [], lit = -1;
{ const ws = ab.textContent.trim().split(/\s+/); ab.textContent = ''; ws.forEach((w, i) => { const s = document.createElement('span'); s.textContent = w; ab.appendChild(s); if (i < ws.length - 1) ab.appendChild(document.createTextNode(' ')); }); wsp = [...ab.querySelectorAll('span')]; if (!MOTION) wsp.forEach(s => s.classList.add('on')); }
const unis = $$('.uni').map(s => ({ s, win: s.querySelector('.uwin'), img: s.querySelector('.uwin img'), ring: s.querySelector('.uring'), cap: s.querySelector('.ucap'), R0: 100 }));
if (MOTION) unis.forEach(u => { const bg = document.createElement('img'); bg.className = 'ubg'; bg.src = u.img.getAttribute('src'); bg.alt = ''; bg.setAttribute('aria-hidden', 'true'); u.s.querySelector('.uin').prepend(bg); });
function sizeUni() { unis.forEach(u => { u.R0 = F.uniRadius(0, u.s.clientWidth, vh).R0; u.ring.style.width = (2 * u.R0 + 64) + 'px'; }); }
sizeUni();
$('#copy').addEventListener('click', () => { const out = $('#copied'), m = 'comando502@outlook.com'; try { navigator.clipboard.writeText(m).then(() => { out.textContent = 'Correo copiado'; }, () => { out.textContent = 'Selecciona el correo para copiarlo'; }); } catch (e) { out.textContent = 'Selecciona el correo para copiarlo'; } });

/* contacto: tres manchas de color translúcido que se mueven solas, sin depender del cursor */
const contact = $('#contacto'), cglow = $('#cglow');
function updateGlow(t) {
  const r = contact.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
  const W = r.width, H = r.height, px2 = v => v.toFixed(1) + 'px';
  contact.style.setProperty('--ax', px2(-W * .3 * (1 - Math.cos(t * .42)))); contact.style.setProperty('--ay', px2(H * .3 * Math.sin(t * .35 + 1)));
  contact.style.setProperty('--as', (1 + .18 * Math.sin(t * .5)).toFixed(3));
  contact.style.setProperty('--bx', px2(W * .34 * (.5 + .5 * Math.sin(t * .31 + 2)))); contact.style.setProperty('--by', px2(-H * .32 * (.5 + .5 * Math.cos(t * .38))));
  contact.style.setProperty('--bs', (1 + .15 * Math.cos(t * .44)).toFixed(3));
  cglow.style.setProperty('--gx', px2(W * (.5 + .36 * Math.cos(t * .55)))); cglow.style.setProperty('--gy', px2(H * (.5 + .32 * Math.sin(t * .73))));
}

/* ---------- bucle ---------- */
let last = performance.now();
function loop(now) {
  /* rdt: tiempo real del cuadro (para el carrusel de 2 s); dt: limitado, para que las animaciones no salten */
  const rdt = Math.min(.25, (now - last) / 1000), dt = Math.min(.05, rdt); last = now; const t = now / 1000;
  stepScroll(dt, now);
  updateHero(dt, t, now);
  LAPS.forEach(L => updateLap(L, rdt));
  updateRing(dt); updateTech(dt); updateName(t, now); updateGlow(t);
  unis.forEach(u => { const r = u.s.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return; const q = F.pinProgress(r.top, r.height, vh), o = F.uniRadius(q, u.s.clientWidth, vh); u.win.style.clipPath = 'circle(' + o.R.toFixed(1) + 'px at 50% 50%)'; u.img.style.transform = 'scale(' + (1.22 - .22 * o.k).toFixed(4) + ')'; u.ring.style.transform = 'translate(-50%,-50%) scale(' + ((o.R + 32) / (o.R0 + 32)).toFixed(3) + ')'; u.ring.style.opacity = (1 - sm(.05, .22, q)).toFixed(3); const co = sm(.24, .38, q); u.cap.style.opacity = co.toFixed(3); u.cap.style.transform = 'translateY(' + ((1 - co) * 40).toFixed(1) + 'px)'; u.cap.style.visibility = co < .01 ? 'hidden' : 'visible'; });
  { const r = ab.getBoundingClientRect(); if (r.bottom > 0 && r.top < vh) { const L = Math.round(clamp((vh * .82 - r.top) / (r.height + vh * .25), 0, 1) * wsp.length); if (L !== lit) { wsp.forEach((s, i) => s.classList.toggle('on', i < L)); lit = L; } } }
  requestAnimationFrame(loop);
}
if (MOTION) requestAnimationFrame(loop);
window.__app = { openLB, closeLB, setMenu, get GL() { return GL; }, get ready() { return finished; }, get ringRot() { return rot; }, get techRot() { return trotDeg; }, get scrolling() { return sOn || !!glide; } };
}
