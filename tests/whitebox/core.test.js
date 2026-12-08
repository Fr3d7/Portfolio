/* Pruebas de caja blanca de js/core.js con node:test.
   Ejecutar: node --test tests/whitebox
   Opcional: REPOS_DIR=/ruta/a/los/repos para comparar los datos contra el código fuente de GitHub. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const F = require('../../js/core.js');

const ROOT = path.join(__dirname, '..', '..');
const FIX = path.join(__dirname, '..', 'fixtures');
const REPOS = process.env.REPOS_DIR;
const grid = (n = 400) => Array.from({ length: n + 1 }, (_, i) => i / n);
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;

/* ---------------- matemáticas ---------------- */
test('clamp limita a ambos extremos y deja pasar valores internos', () => {
  assert.equal(F.clamp(-5, 0, 1), 0); assert.equal(F.clamp(5, 0, 1), 1); assert.equal(F.clamp(.3, 0, 1), .3);
});
test('lerp devuelve los extremos en t=0 y t=1', () => {
  assert.equal(F.lerp(2, 8, 0), 2); assert.equal(F.lerp(2, 8, 1), 8); assert.equal(F.lerp(2, 8, .5), 5);
});
test('sm (smoothstep) vale 0 antes de a, 1 después de b y es monótona', () => {
  assert.equal(F.sm(.2, .6, .1), 0); assert.equal(F.sm(.2, .6, .9), 1); assert.ok(near(F.sm(.2, .6, .4), .5, 1e-12));
  let prev = -1; for (const x of grid()) { const v = F.sm(.2, .6, x); assert.ok(v >= prev - 1e-12); prev = v; }
});
test('ease es monótona, empieza en 0 y termina en 1, incluso fuera de rango', () => {
  assert.equal(F.ease(0), 0); assert.equal(F.ease(1), 1); assert.equal(F.ease(-3), 0); assert.equal(F.ease(4), 1);
  let prev = -1; for (const x of grid()) { const v = F.ease(x); assert.ok(v >= prev); prev = v; }
});
test('wrapPi deja cualquier ángulo en [-π, π)', () => {
  for (let a = -20; a <= 20; a += .37) { const w = F.wrapPi(a); assert.ok(w >= -Math.PI - 1e-12 && w < Math.PI + 1e-12, String(a)); assert.ok(near(Math.cos(w), Math.cos(a), 1e-9)); }
});

/* ---------------- progreso de scroll ---------------- */
test('pinProgress: 0 al entrar, 1 al final del recorrido fijo y nunca fuera de [0,1]', () => {
  const H = 4000, vh = 900;
  assert.equal(F.pinProgress(0, H, vh), 0); assert.equal(F.pinProgress(-(H - vh), H, vh), 1);
  assert.equal(F.pinProgress(500, H, vh), 0); assert.equal(F.pinProgress(-9999, H, vh), 1);
  assert.ok(near(F.pinProgress(-(H - vh) / 2, H, vh), .5));
});
test('pinProgress no divide entre cero si la sección mide igual que la pantalla', () => {
  const v = F.pinProgress(-10, 900, 900); assert.ok(Number.isFinite(v));
});
test('passProgress crece a medida que la sección sube', () => {
  let prev = -1; for (let top = 1200; top >= -2500; top -= 50) { const v = F.passProgress(top, 1500, 900); assert.ok(v >= prev); assert.ok(v >= 0 && v <= 1); prev = v; }
});

/* ---------------- escena principal ---------------- */
test('heroPose arranca exactamente en el primer fotograma clave', () => {
  for (const phone of [false, true]) { const K = phone ? F.HERO_KEYS.phone : F.HERO_KEYS.desk, p = F.heroPose(0, phone); assert.deepEqual(p.cam, K[0].c); assert.deepEqual(p.tgt, K[0].t); assert.equal(p.rot, K[0].r); }
});
test('heroPose es continua en cada fotograma clave (sin saltos de cámara)', () => {
  for (const phone of [false, true]) {
    const K = phone ? F.HERO_KEYS.phone : F.HERO_KEYS.desk;
    for (let i = 1; i < K.length - 1; i++) {
      const a = F.heroPose(K[i].p - 1e-7, phone), b = F.heroPose(K[i].p + 1e-7, phone);
      a.cam.forEach((v, j) => assert.ok(near(v, b.cam[j], 1e-4), 'cam ' + i));
      a.tgt.forEach((v, j) => assert.ok(near(v, b.tgt[j], 1e-4), 'tgt ' + i));
    }
  }
});
test('heroPose entra a la pantalla en el último tramo y no antes', () => {
  assert.equal(F.heroPose(.79, false).end, false); assert.equal(F.heroPose(.81, false).end, true); assert.equal(F.heroPose(1, false).u, 1);
});
test('los fotogramas clave están ordenados y cubren de 0 a 0.8', () => {
  for (const K of [F.HERO_KEYS.desk, F.HERO_KEYS.phone]) { assert.equal(K[0].p, 0); assert.equal(K[K.length - 1].p, .8); for (let i = 1; i < K.length; i++) assert.ok(K[i].p > K[i - 1].p); }
});
test('textos de la escena: nunca hay dos visibles a la vez y cada uno tiene su momento', () => {
  for (const p of grid(1000)) { const vis = [0, 1, 2, 3].filter(i => F.stageOpacity(i, p) > .5); assert.ok(vis.length <= 1, 'p=' + p); for (let i = 0; i < 4; i++) { const o = F.stageOpacity(i, p); assert.ok(o >= 0 && o <= 1); } }
  assert.equal(F.stageOpacity(0, 0), 1); assert.equal(F.stageOpacity(1, .35), 1); assert.equal(F.stageOpacity(2, .64), 1); assert.equal(F.stageOpacity(3, .9), 1);
});
test('heroScreen recorre las 4 pantallas en orden', () => {
  const seen = []; for (const p of grid()) { const s = F.heroScreen(p); if (seen[seen.length - 1] !== s) seen.push(s); }
  assert.deepEqual(seen, [0, 1, 2, 3]);
});

/* ---------------- proyectos ---------------- */
test('autoScreen cambia de pantalla cada 2 segundos, en orden, y vuelve a la primera', () => {
  assert.equal(F.SCREEN_SECS, 2);
  const dt = 1 / 60;
  for (const n of [3, 5]) {
    let st = { t: 0, cur: 0 }; const changes = [];
    for (let k = 1; k <= Math.round(12.5 / dt); k++) { const prev = st.cur; st = F.autoScreen(st.t, st.cur, n, dt); if (st.cur !== prev) changes.push([k * dt, prev, st.cur]); }
    assert.equal(changes.length, 6, 'n=' + n);
    changes.forEach(([time, from, to], i) => { assert.ok(near(time, 2 * (i + 1), dt * 1.01), 'cambio ' + i + ' en ' + time); assert.equal(to, (from + 1) % n); });
  }
});
test('autoScreen: con una sola pantalla no cambia y un cuadro largo avanza solo una pantalla', () => {
  assert.deepEqual(F.autoScreen(5, 0, 1, 3), { t: 0, cur: 0 });
  const s = F.autoScreen(1.9, 2, 5, 7); assert.equal(s.cur, 3); assert.ok(s.t >= 0 && s.t < 2);
  assert.deepEqual(F.autoScreen(1, 4, 5, -3), { t: 1, cur: 4 });
});
test('cada proyecto tiene un pie de foto por pantalla y pantallas válidas', () => {
  for (const k of ['tra', 'jira', 'shop']) assert.equal(F.PROJECT_SCREENS[k].length, F.PROJECT_CAPS[k].length, k);
  const canvases = ['api', 'code', 'arch'];
  for (const k of Object.values(F.PROJECT_SCREENS).flat()) assert.ok(F.IMAGES.includes(k) || canvases.includes(k), k);
});
test('fitCover: recorte válido para imágenes más anchas, más altas e iguales', () => {
  const same = F.fitCover(1.6, 1.6, true); assert.deepEqual(same.repeat, [1, 1]);
  for (const [ia, ba] of [[2, 1.6], [1.1, 1.6], [1.92, 1.333], [.8, 1.6]]) {
    for (const top of [true, false]) {
      const f = F.fitCover(ia, ba, top);
      f.repeat.forEach(r => assert.ok(r > 0 && r <= 1));
      f.offset.forEach((o, j) => assert.ok(o >= 0 && o <= 1 - f.repeat[j] + 1e-12));
      assert.ok(near((ia * f.repeat[0]) / f.repeat[1], ba, 1e-9), 'la parte visible conserva la proporción de la caja');
    }
  }
  assert.ok(near(F.fitCover(1.1, 1.6, true).offset[1], 1 - 1.1 / 1.6), 'alineada arriba muestra la parte superior');
});

/* ---------------- universidad ---------------- */
test('uniRadius: el círculo empieza en R0, crece sin retroceder y cubre toda la pantalla', () => {
  for (const [w, h] of [[1440, 900], [390, 844], [820, 1180]]) {
    let prev = 0; for (const q of grid()) { const o = F.uniRadius(q, w, h); assert.ok(o.R >= prev - 1e-9); prev = o.R; }
    assert.equal(F.uniRadius(0, w, h).R, F.uniRadius(0, w, h).R0);
    const end = F.uniRadius(1, w, h); assert.ok(end.R >= Math.hypot(w, h) / 2, 'cubre la diagonal');
  }
});

/* ---------------- galería ---------------- */
test('galería: 12 elementos, claves únicas y tipos válidos', () => {
  assert.equal(F.GAL.length, 12); assert.equal(new Set(F.GAL.map(g => g.k)).size, 12);
  F.GAL.forEach(g => { assert.ok(['screen', 'photo'].includes(g.kind)); assert.ok(g.c.length > 3); });
  assert.deepEqual(F.GAL.filter(g => g.kind === 'photo').map(g => g.k).sort(), ['invernadero', 'londres', 'robot']);
});
test('cada imagen referida existe en img/ y su versión pequeña en img/sm/', () => {
  for (const k of F.IMAGES) assert.ok(fs.existsSync(path.join(ROOT, 'img', k + '.jpg')), k);
  for (const g of F.GAL) assert.ok(fs.existsSync(path.join(ROOT, 'img', 'sm', g.k + '.jpg')), g.k);
});
test('ringRadius: las tarjetas caben en el anillo sin encimarse', () => {
  for (const [n, w, g] of [[12, 250, 35], [12, 118, 16], [8, 300, 30]]) {
    const R = F.ringRadius(n, w, g), chord = 2 * R * Math.sin(Math.PI / n);
    assert.ok(chord >= w, 'la cuerda entre centros es al menos el ancho de una tarjeta');
  }
});
test('ringFront encuentra la tarjeta que queda de frente para cualquier giro', () => {
  const n = 12;
  for (let k = 0; k < n; k++) { const rot = -k * 360 / n; assert.equal(F.ringFront(n, rot), k); assert.equal(F.ringFront(n, rot - 720), k); assert.equal(F.ringFront(n, rot + 7), k); }
});
test('ringFacing vale 1 de frente y −1 de espaldas', () => {
  assert.ok(near(F.ringFacing(0, 12, 0), 1)); assert.ok(near(F.ringFacing(6, 12, 0), -1)); assert.ok(near(F.ringFacing(3, 12, -90), 1));
});
test('heroCssPose: arranca en el primer fotograma, es continua y termina entrando a la pantalla', () => {
  for (const phone of [false, true]) {
    const K = phone ? F.HERO_CSS.phone : F.HERO_CSS.desk;
    const p0 = F.heroCssPose(0, phone); ['x', 'y', 'ry', 'rx', 's'].forEach(k => assert.equal(p0[k], K[0][k]));
    for (let i = 1; i < K.length - 1; i++) { const a = F.heroCssPose(K[i].p - 1e-7, phone), b = F.heroCssPose(K[i].p + 1e-7, phone); ['x', 'y', 'ry', 'rx', 's'].forEach(k => assert.ok(near(a[k], b[k], 1e-3), k + ' en ' + K[i].p)); }
    const end = F.heroCssPose(1, phone); assert.equal(end.s, 7); assert.equal(end.ry, 0);
    for (const k of K) assert.ok(k.rx <= 0, 'la laptop se ve desde arriba (rx ≤ 0)');
  }
});

/* ---------------- certificaciones ---------------- */
test('17 certificaciones en 4 áreas y 6 plataformas, como dice el CV', () => {
  assert.equal(F.certTotal(), 17); assert.equal(F.CERTS.length, 4);
  assert.deepEqual(F.CERTS.map(c => c.items.length), [7, 5, 2, 3]);
  assert.deepEqual(F.certPlatforms(), ['Azul School', 'Cisco', 'Fundación Carlos Slim', 'Sololearn', 'Udemy', 'hack4u'].sort());
  const cv = fs.readFileSync(path.join(FIX, 'cv-2025.txt'), 'utf8');
  assert.match(cv, /17\s/); assert.match(cv, /6\s/);
});
test('certVisible muestra todo con "all" y solo la categoría elegida con un id', () => {
  assert.deepEqual(F.certVisible('all'), [true, true, true, true]);
  F.CERTS.forEach((c, i) => assert.deepEqual(F.certVisible(c.id), F.CERTS.map((_, j) => j === i)));
  assert.deepEqual(F.certVisible('nada'), [false, false, false, false]);
});
test('ninguna certificación es inventada: cada una aparece en el CV 2025 o en la hoja de vida', () => {
  const cv = fs.readFileSync(path.join(FIX, 'cv-2025.txt'), 'utf8').replace(/\s+/g, ' ');
  const old = fs.readFileSync(path.join(FIX, 'hoja-de-vida.txt'), 'utf8').replace(/\s+/g, ' ');
  const SOURCE = {
    'Ciberseguridad: Hacker Ético': 'Ciberseguridad Hacker Ético — Cisco', 'Técnico en Seguridad Informática': 'Técnico en Seguridad Informática — Fundación Carlos Slim',
    'Hacking Ético 2025: Metasploit Framework': 'Hacking Ético 2025: Metasploit Framework — Udemy', 'Introducción al Hacking': 'Introducción al Hacking', 'Hacking Web': 'Hacking Web', 'Python Ofensivo': 'Python Ofensivo', 'Introducción a Linux': 'Introducción a Linux — hack4u',
    'Desarrollo .NET 8: Arquitectura, Seguridad, Monitoreo y Documentación de APIs': 'Desarrollo .NET 8: Arquitectura, Seguridad, Monitoreo y Documentación',
    'React para Programadores ASP.NET Core, Clean Architecture': 'React para Programadores ASP.NET Core | Clean Architecture',
    'C++ avanzado': 'Curso avanzado de c++', 'Desarrollo web: HTML y CSS': 'Curso de desarrollo web', 'C++': 'C++ — Sololearn',
    'Administrador de Base de Datos': 'Administrador de Base de Datos — Fundación Carlos Slim', 'SQL': 'SQL — Sololearn',
    'CCNA v7: Introducción a las Redes': 'Introducción a las Redes — Cisco', 'CCNA v7: Switching, Routing y Wireless Essentials': 'Switching, Routing y Wireless Essentials — Cisco',
    'CCNA v7: Redes Empresariales, Seguridad y Automatización': 'Redes Empresariales, Seguridad y Automatización — Cisco'
  };
  for (const c of F.CERTS) for (const [name] of c.items) { const src = SOURCE[name]; assert.ok(src, 'sin fuente: ' + name); assert.ok(cv.includes(src) || old.includes(src), name + ' → ' + src); }
});

/* ---------------- e-commerce ---------------- */
test('API: 35 endpoints en 8 controladores, rutas con el prefijo real', () => {
  assert.equal(F.apiCount(), 35); assert.equal(Object.keys(F.API).length, 8);
  assert.equal(F.apiPath('Product', 'list'), '/api/v1/Product/list'); assert.equal(F.apiPath('Payment', ''), '/api/v1/Payment');
  for (const v of Object.values(F.API)) for (const [m, , a] of v) { assert.ok(['GET', 'POST', 'PUT', 'DELETE'].includes(m)); assert.ok(['public', 'auth', 'admin'].includes(a)); }
});
test('datos de la escena de stack: 5 capas sin herramientas repetidas', () => {
  assert.equal(F.STACK.length, 5); const all = F.STACK.flatMap(l => l.tools); assert.equal(new Set(all).size, all.length);
});
test('anillo de tecnologías: cada herramienta una sola vez y en su capa', () => {
  const ring = F.techRing(), names = ring.map(x => x.t);
  assert.equal(new Set(names).size, names.length, 'sin repetidas');
  assert.equal(ring.length, F.LANGS.length + F.STACK.reduce((a, l) => a + l.tools.length, 0));
  ring.forEach(x => assert.ok(F.TECH_GROUPS[x.g].tools.includes(x.t), x.t));
  assert.equal(F.TECH_GROUPS[0].name, 'Lenguajes'); assert.deepEqual(F.TECH_GROUPS.slice(1).map(g => g.name), F.STACK.map(l => l.name));
});
test('ringLayout: mismo hueco entre vecinos, vuelta completa y radio coherente', () => {
  const w = [120, 40, 260, 90, 75], gap = 30, { r, angles } = F.ringLayout(w, gap), C = 2 * Math.PI * r;
  assert.ok(near(C, w.reduce((a, b) => a + b + gap, 0), 1e-6));
  for (let i = 1; i < w.length; i++) { const arc = (angles[i] - angles[i - 1]) / 360 * C; assert.ok(near(arc, w[i - 1] / 2 + gap + w[i] / 2, 1e-6), 'i=' + i); assert.ok(angles[i] > angles[i - 1]); }
  const wrap = (360 - angles[w.length - 1] + angles[0]) / 360 * C; assert.ok(near(wrap, w[w.length - 1] / 2 + gap + w[0] / 2, 1e-6));
});
test('ringToFront deja el grupo elegido de frente', () => {
  const { angles } = F.ringLayout([100, 100, 100, 100, 100, 100, 100, 100], 20);
  for (const idx of [[0], [3], [5, 6], [1, 2, 3]]) { const rot = F.ringToFront(angles, idx); const rad = i => (angles[i] + rot) * Math.PI / 180, sx = idx.reduce((a, i) => a + Math.sin(rad(i)), 0), cy = idx.reduce((a, i) => a + Math.cos(rad(i)), 0); assert.ok(near(sx, 0, 1e-9) && cy > 0, idx.join()); }
  assert.equal(F.ringToFront(angles, []), 0);
});
test('las pruebas del Traductor suman 478', () => { assert.equal(F.testTotal(), 478); assert.equal(F.TESTS.length, 8); });

/* ---------------- fidelidad contra el código de GitHub (si REPOS_DIR existe) ---------------- */
const repo = (...p) => path.join(REPOS || '', ...p);
const hasRepos = !!REPOS && fs.existsSync(repo('Backen-Ecommerce-Seminario-De-Tecnologias'));
test('los endpoints coinciden con los atributos [Http*] de los controladores', { skip: !hasRepos && 'REPOS_DIR no definido' }, () => {
  const dir = repo('Backen-Ecommerce-Seminario-De-Tecnologias', 'src', 'Api', 'Controllers');
  const found = {};
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.cs'))) {
    const s = fs.readFileSync(path.join(dir, f), 'utf8'), eps = [];
    for (const m of s.matchAll(/((?:\s*\[[^\]]+\]\s*)+)\s*public\s+async/g)) { const hm = m[1].match(/\[Http(Get|Post|Put|Delete)(?:\((?:"([^"]*)")?[^)]*\))?\]/); if (!hm) continue; eps.push([hm[1].toUpperCase(), hm[2] || '', m[1].includes('Role.ADMIN') ? 'admin' : m[1].includes('AllowAnonymous') ? 'public' : 'auth']); }
    found[f.replace('Controller.cs', '')] = eps;
  }
  assert.deepEqual(F.API, found);
});
test('el código mostrado es idéntico a ProductController.cs, línea por línea', { skip: !hasRepos && 'REPOS_DIR no definido' }, () => {
  const lines = fs.readFileSync(repo('Backen-Ecommerce-Seminario-De-Tecnologias', 'src', 'Api', 'Controllers', 'ProductController.cs'), 'utf8').split(/\r?\n/).map(l => l.replace(/\t/g, '    ').replace(/\s+$/, ''));
  for (const [n, text] of F.CODE_LINES) assert.equal(lines[n - 1], text, 'línea ' + n);
});
test('la estructura de carpetas mostrada existe en el repositorio', { skip: !hasRepos && 'REPOS_DIR no definido' }, () => {
  const src = repo('Backen-Ecommerce-Seminario-De-Tecnologias', 'src');
  for (const d of ['Controllers', 'Middlewares', 'Errors', 'Program.cs']) assert.ok(fs.existsSync(path.join(src, 'Api', d)), d);
  for (const d of ['Addresses', 'Auths', 'Categories', 'Countries', 'Images', 'Orders', 'Payments', 'Products', 'Reviews', 'ShoppingCarts']) assert.ok(fs.existsSync(path.join(src, 'Core', 'Ecommerce.Application', 'Features', d)), d);
  for (const e of ['Product', 'Category', 'Image', 'Review', 'Country', 'Usuario', 'Order', 'OrderItem', 'OrderAddress', 'ShoppingCart', 'ShoppingCartItem']) assert.ok(fs.existsSync(path.join(src, 'Core', 'Ecommerce.Domain', e + '.cs')), e);
  for (const d of ['Persistence', 'Repositories', 'Specification', 'Migrations', 'ImageCloudinary', 'MessageImplementation', 'Services']) assert.ok(fs.existsSync(path.join(src, 'Infrastructure', d)), d);
});
test('los componentes de React mostrados existen y son 23', { skip: !hasRepos && 'REPOS_DIR no definido' }, () => {
  const base = repo('frontend-Ecommerce-Seminario-De-Tecnologias', 'src', 'components');
  const files = []; const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') && files.push(e.name.replace('.js', '')));
  walk(base); assert.equal(files.length, 23);
  for (const [, items] of F.FRONT) for (const it of items) assert.ok(files.includes(it), it);
});
test('las pruebas por herramienta coinciden con el README del perfil de GitHub', { skip: !hasRepos && 'REPOS_DIR no definido' }, () => {
  const md = fs.readFileSync(repo('Fr3d7', 'README.md'), 'utf8');
  for (const [tool, n] of F.TESTS) assert.match(md, new RegExp('\\| ' + tool.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\|[^|]*\\| ' + n + ' \\|'), tool);
});
test('las capturas del gestor vienen del repositorio Proyecto_Ing_Sfotware_2025', { skip: !hasRepos && 'REPOS_DIR no definido' }, () => {
  assert.ok(fs.existsSync(repo('Proyecto_Ing_Sfotware_2025', 'imagenes', '9.jpg')));
  assert.match(fs.readFileSync(repo('Proyecto_Ing_Sfotware_2025', 'README.md'), 'utf8'), /Kanban/);
});
