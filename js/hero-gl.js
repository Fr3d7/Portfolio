/* Escena principal con WebGL (three.js r128). Solo se usa si el navegador tiene WebGL; si no, la página usa la versión en CSS 3D. */
(function (root) {
'use strict';
const F = root.FL, THREE = root.THREE;
const { clamp, lerp, sm } = F;
let LOGO = null, GEO = null;
function radialTex(stops) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(s => g.addColorStop(s[0], s[1])); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); }
function rrect(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
function shape(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
function slab(w, h, r, t) { const g = new THREE.ExtrudeGeometry(shape(w, h, r), { depth: t, bevelEnabled: true, bevelThickness: .014, bevelSize: .014, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -t / 2); return g; }
function makeEnv(R, scene) {
  const pm = new THREE.PMREMGenerator(R), es = new THREE.Scene(); es.background = new THREE.Color(0x0b0c0f);
  const panel = (w, h, c, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(p[0], p[1], p[2]); m.lookAt(0, 0, 0); es.add(m); };
  panel(10, 3, new THREE.Color(5, 5, 5), [0, 8, 3]); panel(4, 7, new THREE.Color(5, 1.3, .7), [-8, 2, -3]); panel(5, 4, new THREE.Color(1.4, 1.8, 2.6), [8, 2, 5]); panel(12, 2, new THREE.Color(.6, .6, .7), [0, -6, 6]);
  scene.environment = pm.fromScene(es, .04).texture; pm.dispose();
}
function sharedGeo() {
  if (GEO) return GEO;
  GEO = { base: slab(3.2, 2.2, .16, .09), lid: slab(3.2, 2.12, .16, .055), key: new THREE.BoxGeometry(.168, .026, .15), space: new THREE.BoxGeometry(1.15, .026, .15), pad: new THREE.BoxGeometry(1.2, .008, .66), bez: new THREE.PlaneGeometry(3.1, 2.02), scr: new THREE.PlaneGeometry(2.94, 1.84), logo: new THREE.PlaneGeometry(.42, .42) };
  const lc = document.createElement('canvas'); lc.width = lc.height = 256; const x = lc.getContext('2d'); x.fillStyle = '#ff4a2b'; x.beginPath(); x.arc(128, 128, 120, 0, Math.PI * 2); x.fill(); x.fillStyle = '#07080a'; x.font = '800 110px Archivo, Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('FL', 128, 136);
  LOGO = new THREE.CanvasTexture(lc);
  return GEO;
}
const MAT = {};
function mats() { if (MAT.alu) return MAT; MAT.alu = new THREE.MeshStandardMaterial({ color: 0xaab1b9, metalness: .85, roughness: .32 }); MAT.dark = new THREE.MeshStandardMaterial({ color: 0x121418, metalness: .2, roughness: .65 }); MAT.pad = new THREE.MeshStandardMaterial({ color: 0x8f969e, metalness: .7, roughness: .22 }); MAT.bez = new THREE.MeshBasicMaterial({ color: 0x040405 }); return MAT; }
/* Laptop 3D reutilizable: base, teclado, tapa con bisagra y pantalla con transición entre texturas. */
function makeLaptop(tex, opts) {
  opts = opts || {}; const G = sharedGeo(), M = mats(), g = new THREE.Group();
  const base = new THREE.Mesh(G.base, M.alu); base.rotation.x = -Math.PI / 2; g.add(base);
  if (opts.keys !== false) {
    const keys = new THREE.InstancedMesh(G.key, M.dark, 70), m4 = new THREE.Matrix4(); let k = 0;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) { m4.makeTranslation(-1.27 + c * .195, .072, -.93 + r * .19); keys.setMatrixAt(k++, m4); }
    g.add(keys); const sp = new THREE.Mesh(G.space, M.dark); sp.position.set(0, .072, .03); g.add(sp);
    const pad = new THREE.Mesh(G.pad, M.pad); pad.position.set(0, .062, .62); g.add(pad);
  }
  const lid = new THREE.Group(); lid.position.set(0, .06, -1.07); g.add(lid);
  const lm = new THREE.Mesh(G.lid, M.alu); lm.position.y = 1.06; lid.add(lm);
  const bz = new THREE.Mesh(G.bez, M.bez); bz.position.set(0, 1.06, .044); lid.add(bz);
  const A = new THREE.Mesh(G.scr, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); A.position.set(0, 1.1, .046); lid.add(A);
  const B = new THREE.Mesh(G.scr, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, toneMapped: false, depthWrite: false })); B.position.set(0, 1.1, .047); lid.add(B);
  const lg = new THREE.Mesh(G.logo, new THREE.MeshBasicMaterial({ map: LOGO, transparent: true, toneMapped: false })); lg.position.set(0, 1.1, -.044); lg.rotation.y = Math.PI; lid.add(lg);
  const L = { g, lid, A, B, cur: tex, next: tex, fade: 1 };
  L.open = a => { lid.rotation.x = lerp(Math.PI / 2, -.28, clamp(a, 0, 1)); };
  L.show = t => { if (t === L.next || !t) return; L.next = t; B.material.map = t; B.material.needsUpdate = true; L.fade = 0; };
  L.tick = dt => { if (L.fade < 1) { L.fade = Math.min(1, L.fade + dt * 2.6); B.material.opacity = L.fade; if (L.fade >= 1) { A.material.map = L.next; A.material.needsUpdate = true; L.cur = L.next; B.material.opacity = 0; } } };
  return L;
}
/* Textura recortada tipo object-fit: cover para una caja de proporción dada. */
function initHero(pin, cv, SCR) {
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.setClearColor(0x07080a, 1); R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  const S = new THREE.Scene(); S.fog = new THREE.Fog(0x07080a, 10, 40); makeEnv(R, S);
  const C = new THREE.PerspectiveCamera(35, 1, .1, 200);
  S.add(new THREE.HemisphereLight(0x9fb4c7, 0x080808, .45));
  const key = new THREE.DirectionalLight(0xfff0e4, 1.5); key.position.set(5, 7, 6); S.add(key);
  const rimR = new THREE.PointLight(0xff4a2b, 3.2, 18, 1.6); rimR.position.set(-3.6, 2.4, -3.4); S.add(rimR);
  const rimB = new THREE.PointLight(0x86b6ff, 2, 16, 1.6); rimB.position.set(4.2, 1.4, -3); S.add(rimB);
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v); };
  const fbm = (x, y) => { let a = 0, f = 1, am = .5; for (let i = 0; i < 5; i++) { a += am * noise(x * f, y * f); f *= 2.03; am *= .5; } return a; };
  const TY = -1.45, hgt = (x, z) => { const d = Math.hypot(x, z + .6), base = (fbm(x * .11 + 3.1, z * .11 + 7.3) - .45) * 4.4 + Math.max(0, -z - 7) * .2; return lerp(-.2, base, sm(2.6, 8, d)); };
  const seg = innerWidth < 760 ? 96 : 160, tg = new THREE.PlaneGeometry(92, 92, seg, seg); tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) tp.setY(i, hgt(tp.getX(i), tp.getZ(i))); tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: .95, metalness: 0, flatShading: true, envMapIntensity: .08 })); terrain.position.y = TY; S.add(terrain);
  const tdots = new THREE.Points(tg, new THREE.PointsMaterial({ color: 0x9fb0c0, size: .028, transparent: true, opacity: .3, depthWrite: false })); tdots.position.y = TY + .012; S.add(tdots);
  const planet = new THREE.Mesh(new THREE.SphereGeometry(1.9, 48, 32), new THREE.MeshStandardMaterial({ color: 0x3c4148, roughness: 1, fog: false, envMapIntensity: .04 })); planet.position.set(6, 7.4, -44); S.add(planet);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex([[0, 'rgba(255,120,80,1)'], [.3, 'rgba(255,74,43,.45)'], [1, 'rgba(255,74,43,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: .6 })); glow.scale.set(34, 15, 1); glow.position.set(2, -.6, -24); S.add(glow);
  let sd = 3; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const sn = 1400, spos = new Float32Array(sn * 3); for (let i = 0; i < sn; i++) { const th = rnd() * Math.PI * 2, ph = rnd() * Math.PI * .46; spos[i * 3] = 75 * Math.sin(ph) * Math.cos(th); spos[i * 3 + 1] = 75 * Math.cos(ph) - 8; spos[i * 3 + 2] = 75 * Math.sin(ph) * Math.sin(th); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(spos, 3)); S.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.3, sizeAttenuation: false, transparent: true, opacity: .75, fog: false })));
  const dn = 240, dpos = new Float32Array(dn * 3); for (let i = 0; i < dn; i++) { dpos[i * 3] = (rnd() - .5) * 12; dpos[i * 3 + 1] = rnd() * 5 - 1.5; dpos[i * 3 + 2] = (rnd() - .5) * 10; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3)); const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xffd6c4, size: .032, transparent: true, opacity: .55, depthWrite: false })); S.add(dust);
  const L = makeLaptop(SCR[0]); S.add(L.g); L.A.material.color.setScalar(0);
  const glowL = new THREE.PointLight(0x9fd8ff, 0, 5, 2); glowL.position.set(0, 1.1, .9); L.lid.add(glowL);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.4), new THREE.MeshBasicMaterial({ map: radialTex([[0, 'rgba(0,0,0,.8)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, TY + hgt(0, 0) + .04, 0); S.add(shadow);
  const vC = new THREE.Vector3(), vN = new THREE.Vector3(), qq = new THREE.Quaternion(), want = new THREE.Vector3(), look = new THREE.Vector3(), cur = new THREE.Vector3(0, .8, 0);
  let first = true, W = 0, H = 0;
  const size = () => { W = pin.clientWidth; H = pin.clientHeight; R.setSize(W, H, false); C.aspect = W / H; C.fov = C.aspect < .85 ? 52 : 35; C.updateProjectionMatrix(); }; size();
  /* p: progreso del recorrido; ie: apertura de la tapa (0 a 1); ik: progreso de la introducción; mx,my: puntero (−1 a 1). */
  const render = (p, dt, t, ie, ik, mx, my) => {
    const phone = C.aspect < .85, pose = F.heroPose(p, phone);
    L.g.rotation.y = lerp(L.g.rotation.y, pose.rot, first ? 1 : 1 - Math.exp(-dt * 4));
    L.g.position.y = Math.sin(t * 1.2) * .07 - (1 - ie) * .7; L.g.rotation.z = Math.sin(t * .9) * .012; L.open(ie);
    const on = clamp((ik - .45) / .4, 0, 1); L.A.material.color.setScalar(on); glowL.intensity = on * .9;
    L.g.updateMatrixWorld(true);
    if (pose.end) { L.A.getWorldPosition(vC); L.A.getWorldQuaternion(qq); vN.set(0, 0, 1).applyQuaternion(qq); const d = phone ? 1.1 : 1, a = pose.a, u = pose.u;
      want.set(lerp(a.c[0], vC.x + vN.x * d, u), lerp(a.c[1], vC.y + vN.y * d, u), lerp(a.c[2], vC.z + vN.z * d, u)); look.set(lerp(a.t[0], vC.x, u), lerp(a.t[1], vC.y, u), lerp(a.t[2], vC.z, u)); }
    else { want.fromArray(pose.cam); look.fromArray(pose.tgt); }
    const par = pose.end ? 1 - pose.u : 1; want.x += mx * .35 * par; want.y -= my * .2 * par;
    const k = first ? 1 : 1 - Math.exp(-dt * 5); C.position.lerp(want, k); cur.lerp(look, k); C.lookAt(cur); first = false;
    L.show(SCR[F.heroScreen(p)]); L.tick(dt);
    const dp = dust.geometry.attributes.position; for (let i = 0; i < dn; i++) { let y = dp.getY(i) + dt * .12; if (y > 3.5) y = -1.5; dp.setY(i, y); } dp.needsUpdate = true;
    shadow.material.opacity = .75 - (L.g.position.y + .7) * .25;
    R.render(S, C);
  };
  return { render, size };
}

root.FLHeroGL = initHero;
})(typeof self !== 'undefined' ? self : this);
