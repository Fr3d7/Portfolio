/* Pantallas generadas con datos reales (sin WebGL): se dibujan en un <canvas> 2D.
   La laptop principal muestra una terminal animada; la del e-commerce, pantallas hechas con sus datos. Depende de js/core.js (window.FL). */
(function (root) {
  'use strict';
  const F = root.FL;
  const W = 1280, H = 800, MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  function rrect(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
  function grid(x) { x.strokeStyle = 'rgba(255,255,255,.045)'; x.lineWidth = 1; for (let i = 0; i <= W; i += 40) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); } for (let j = 0; j <= H; j += 40) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); } }
  const MC = { GET: '#61affe', POST: '#49cc90', PUT: '#fca130', DELETE: '#f93e3e' };
  const DRAW = {
    api(x) {
      x.fillStyle = '#101216'; x.fillRect(0, 0, W, H); x.fillStyle = '#1b1e24'; x.fillRect(0, 0, W, 84);
      x.fillStyle = '#f3f0ea'; x.font = '800 34px Archivo, Inter, sans-serif'; x.fillText('Ecommerce API', 40, 54);
      x.fillStyle = '#a7a59f'; x.font = '500 20px Inter, sans-serif'; x.fillText(F.apiCount() + ' endpoints · ' + Object.keys(F.API).length + ' controladores · /api/v1', 330, 52);
      [['Usuario', 'Category', 'Country'], ['Product', 'Order', 'Payment', 'Review', 'ShoppingCart']].forEach((list, ci) => {
        let y = 122; const X = 36 + ci * 622;
        list.forEach(ctl => {
          x.fillStyle = '#f3f0ea'; x.font = '700 21px Inter, sans-serif'; x.fillText(ctl, X, y); y += 12;
          F.API[ctl].forEach(([m, r, a]) => {
            x.fillStyle = MC[m]; rrect(x, X, y, 86, 22, 5); x.fill(); x.fillStyle = '#0b0c0f'; x.font = '700 14px ' + MONO; x.textAlign = 'center'; x.fillText(m, X + 43, y + 16); x.textAlign = 'left';
            x.fillStyle = '#d6d3cc'; x.font = '500 16px ' + MONO; x.fillText(F.apiPath(ctl, r), X + 98, y + 17);
            if (a !== 'public') { x.fillStyle = a === 'admin' ? '#ff4a2b' : '#a7a59f'; x.font = '600 13px Inter, sans-serif'; x.textAlign = 'right'; x.fillText(a === 'admin' ? 'ADMIN' : 'JWT', X + 590, y + 16); x.textAlign = 'left'; }
            y += 26;
          });
          y += 22;
        });
      });
    },
    code(x) {
      x.fillStyle = '#0f1115'; x.fillRect(0, 0, W, H); x.fillStyle = '#1a1d23'; x.fillRect(0, 0, W, 52);
      [['#ff5f57', 28], ['#febc2e', 52], ['#28c840', 76]].forEach(([c, cx]) => { x.fillStyle = c; x.beginPath(); x.arc(cx, 26, 7, 0, 7); x.fill(); });
      x.fillStyle = '#8b949e'; x.font = '500 18px Inter, sans-serif'; x.fillText('src/Api/Controllers/ProductController.cs', 110, 33);
      const KW = /^(public|async|var|new|await|return|class|private|int|typeof)$/;
      let y = 88, prev = 0;
      F.CODE_LINES.forEach(([n, line]) => {
        if (prev && n !== prev + 1) { x.fillStyle = '#4a5260'; x.font = '500 17px ' + MONO; x.fillText('⋮', 40, y); y += 28; }
        prev = n; x.fillStyle = '#4a5260'; x.font = '500 17px ' + MONO; x.textAlign = 'right'; x.fillText(String(n), 62, y); x.textAlign = 'left';
        const t = line.trimStart(), ind = line.length - t.length; let X = 88 + ind * 10.2;
        const attr = t.startsWith('[');
        t.split(/(\s+|[()<>,;.{}])/).forEach(tok => { if (!tok) return; x.fillStyle = KW.test(tok) ? '#ff7b72' : /^"/.test(tok) ? '#a5d6ff' : attr ? '#d2a8ff' : /^[A-Z]/.test(tok) ? '#79c0ff' : '#c9d1d9'; x.fillText(tok, X, y); X += x.measureText(tok).width; });
        y += 28;
      });
    },
    arch(x) {
      x.fillStyle = '#0e1013'; x.fillRect(0, 0, W, H); grid(x);
      x.fillStyle = '#f3f0ea'; x.font = '800 34px Archivo, Inter, sans-serif'; x.fillText('Backen-Ecommerce · src', 48, 70);
      x.fillStyle = '#a7a59f'; x.font = '500 20px Inter, sans-serif'; x.fillText('Clean Architecture en 4 proyectos', 48, 104);
      let y = 160; const colors = ['#ff4a2b', '#7fb2ff', '#c9a7ff', '#5fd39a'];
      F.ARCH.forEach(([name, rows], i) => {
        const h = 46 + rows.length * 30; x.fillStyle = 'rgba(255,255,255,.05)'; rrect(x, 48, y, 1184, h, 16); x.fill(); x.fillStyle = colors[i]; rrect(x, 48, y, 8, h, 4); x.fill();
        x.fillStyle = '#f3f0ea'; x.font = '700 24px Inter, sans-serif'; x.fillText(name, 76, y + 34);
        x.fillStyle = '#c9ccd1'; x.font = '500 19px ' + MONO; rows.forEach((r, j) => x.fillText('└ ' + r, 92, y + 66 + j * 30));
        y += h + 18;
      });
    },
    front(x) {
      x.fillStyle = '#0f1115'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#61dafb'; x.font = '800 40px Archivo, Inter, sans-serif'; x.fillText('React · src/components', 56, 92);
      let y = 160; F.FRONT.forEach(([dir, items]) => { x.fillStyle = '#f3f0ea'; x.font = '700 26px Inter, sans-serif'; x.fillText(dir + '/', 56, y); x.font = '500 22px ' + MONO; let X = 300; items.forEach(it => { const w = x.measureText(it).width + 30; if (X + w > 1240) { X = 300; y += 40; } x.fillStyle = 'rgba(97,218,251,.12)'; rrect(x, X - 12, y - 28, w, 38, 10); x.fill(); x.fillStyle = '#c9d1d9'; x.fillText(it, X + 3, y); X += w + 12; }); y += 74; });
    }
  };

  /* ---------- terminal animada de la laptop principal ----------
     Comandos reales de los repositorios: compilación y pruebas del Traductor (README y pruebas/LEEME-PRUEBAS.md),
     la API del e-commerce (src/Api, http://localhost:5000 en launchSettings.json) y el frontend del gestor (react-scripts). */
  const TERM = [
    { dir: '~', cmd: 'git clone https://github.com/Fr3d7/traductor-windows' },
    { out: ["Cloning into 'traductor-windows'..."] },
    { dir: '~', cmd: 'cd traductor-windows' },
    { dir: '~/traductor-windows', cmd: 'go build -trimpath -o Traductor.exe .' },
    { dir: '~/traductor-windows', cmd: 'pruebas\\ejecutar_todo.bat' },
    { out: ['✓ Go testing           104', '✓ node:test            105', '✓ pytest + HTTP         43', '✓ Playwright           145', '✓ Selenium WebDriver    24', '✓ Katalon Studio        17', '✓ Cypress               25', '✓ Appium (WinAppDriver) 15'], ok: true },
    { dir: '~', cmd: 'dotnet run --project Backen-Ecommerce-Seminario-De-Tecnologias/src/Api' },
    { out: ['Now listening on: http://localhost:5000'] },
    { dir: '~/Frontend-Proyecto-Final-Curso', cmd: 'npm start' },
    { out: ['> react-scripts start', 'Compiled successfully!'], ok: true }
  ];
  const FINAL = { dir: '~' };
  function terminal() {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), FS = 25, LH = 37, TOP = 92, LEFT = 46, ROWS = Math.floor((H - TOP - 24) / LH);
    const CPS = 34, PAUSE = 420, OUTGAP = 110, REST = 2600;
    /* línea de tiempo: cada paso empieza cuando termina el anterior */
    let t0 = 0; const steps = TERM.map(st => { const s = Object.assign({}, st, { at: t0 }); t0 += st.cmd ? PAUSE + st.cmd.length / CPS * 1000 + 260 : st.out.length * OUTGAP + 200; return s; });
    const LOOP = t0 + REST;
    let last = '', final = false;
    const prompt = d => 'fredy@portafolio:' + d + '$ ';
    function lines(ms) {
      const L = [];
      if (final) {
        steps.forEach(s => { if (s.cmd) L.push({ p: prompt(s.dir), c: s.cmd, dim: true }); else s.out.forEach(o => L.push({ o, ok: s.ok, dim: true })); });
        L.push({ p: prompt(FINAL.dir), c: '', cur: true });
        return L;
      }
      const tm = ms % LOOP;
      for (const s of steps) {
        if (tm < s.at) break;
        if (s.cmd) { const n = Math.min(s.cmd.length, Math.max(0, Math.floor((tm - s.at - PAUSE) / 1000 * CPS))); L.push({ p: prompt(s.dir), c: s.cmd.slice(0, n), cur: n < s.cmd.length }); }
        else { const n = Math.min(s.out.length, Math.floor((tm - s.at) / OUTGAP) + 1); for (let i = 0; i < n; i++) L.push({ o: s.out[i], ok: s.ok }); }
      }
      if (!L.length || !L[L.length - 1].cur) L.push({ p: prompt(L.length ? '~' : '~'), c: '', cur: true });
      return L;
    }
    function draw(ms) {
      const L = lines(ms), blink = Math.floor(ms / 530) % 2 === 0, key = JSON.stringify(L) + blink;
      if (key === last) return false; last = key;
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#031008'); g.addColorStop(1, '#010503'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      const rg = x.createRadialGradient(W * .5, H * .45, 40, W * .5, H * .45, W * .7); rg.addColorStop(0, 'rgba(46,255,140,.10)'); rg.addColorStop(1, 'rgba(46,255,140,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, H);
      x.fillStyle = '#0b1a12'; x.fillRect(0, 0, W, 56);
      [['#ff5f57', 0], ['#febc2e', 1], ['#28c840', 2]].forEach(([col, i]) => { x.fillStyle = col; x.beginPath(); x.arc(34 + i * 26, 28, 8, 0, Math.PI * 2); x.fill(); });
      x.fillStyle = 'rgba(190,255,215,.6)'; x.font = '600 20px ' + MONO; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText('fredy@portafolio — bash', W / 2, 29); x.textAlign = 'left';
      const vis = L.slice(-ROWS);
      x.textBaseline = 'alphabetic'; x.shadowColor = 'rgba(57,255,140,.55)';
      vis.forEach((l, i) => {
        const big = l.big, fs = big ? FS * 1.9 : FS, y = TOP + i * LH + (big ? LH * .6 : 0);
        x.globalAlpha = l.dim ? .32 : 1; x.font = (big ? '700 ' : '500 ') + fs + 'px ' + MONO;
        let px = LEFT;
        if (l.o != null) { x.shadowBlur = 6; x.fillStyle = l.ok && l.o.startsWith('✓') ? '#5dffa0' : 'rgba(170,255,200,.82)'; x.fillText(l.o, px + 28, y); return; }
        x.shadowBlur = 10; x.fillStyle = '#39ff8c'; x.fillText(l.p, px, y); px += x.measureText(l.p).width;
        x.fillStyle = '#e9fff1'; x.fillText(l.c, px, y); px += x.measureText(l.c).width;
        if (l.cur && blink) { x.shadowBlur = 14; x.fillStyle = '#39ff8c'; x.fillRect(px + 3, y - fs * .82, fs * .55, fs * 1.02); }
      });
      x.globalAlpha = 1; x.shadowBlur = 0;
      x.fillStyle = 'rgba(0,0,0,.22)'; for (let j = 0; j < H; j += 4) x.fillRect(0, j, W, 1);
      const vg = x.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
      return true;
    }
    return {
      canvas: c, draw,
      setFinal(on) { if (on === final) return; final = on; last = ''; },
      get loop() { return LOOP; }, steps: TERM
    };
  }
  const canvases = {};
  /* Devuelve el lienzo con nombre; si ya existe, lo vuelve a dibujar (por ejemplo, cuando llegan las fuentes web). */
  function canvas(name) {
    let c = canvases[name];
    if (!c) { c = canvases[name] = document.createElement('canvas'); c.width = W; c.height = H; }
    const x = c.getContext('2d'); x.clearRect(0, 0, W, H); x.save(); DRAW[name](x); x.restore();
    return c;
  }
  root.FLS = { names: Object.keys(DRAW), canvas, terminal, rrect, W, H };
})(typeof self !== 'undefined' ? self : this);
