/* Portafolio Fredy López: datos y funciones puras.
   Sin acceso al DOM ni a three.js, para poder probarlas con node:test (caja blanca). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FL = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- matemáticas ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const ease = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
  const wrapPi = a => { const t = Math.PI * 2; return ((a % t) + t * 1.5) % t - Math.PI; };

  /* Progreso de una sección alta con contenido fijo (sticky): 0 al entrar, 1 al terminar. */
  const pinProgress = (top, height, vh) => clamp(-top / Math.max(1, height - vh), 0, 1);
  /* Progreso de una sección que cruza la pantalla: 0 cuando su borde superior toca el 85 %, 1 al salir. */
  const passProgress = (top, height, vh) => clamp((vh * 0.85 - top) / Math.max(1, height + vh * 0.35), 0, 1);

  /* ---------- escena principal ---------- */
  const HERO_KEYS = {
    desk: [
      { p: 0, c: [-0.4, 1.35, 8.6], t: [-1.35, 0.8, 0], r: -0.5 },
      { p: 0.3, c: [4, 2.6, 6.4], t: [-1.4, 0.72, 0], r: 0.45 },
      { p: 0.58, c: [-3.9, 1.15, 6.1], t: [1.4, 0.85, 0], r: -0.38 },
      { p: 0.8, c: [0, 1.55, 5.7], t: [0, 1.05, 0], r: 0 }
    ],
    phone: [
      { p: 0, c: [0, 2.4, 11], t: [0, -1.2, 0], r: -0.45 },
      { p: 0.3, c: [3.4, 3.1, 9.6], t: [0, -1.3, 0], r: 0.4 },
      { p: 0.58, c: [-3.4, 1.8, 9.6], t: [0, -1.2, 0], r: -0.35 },
      { p: 0.8, c: [0, 1.9, 8.2], t: [0, -0.2, 0], r: 0 }
    ]
  };
  /* Devuelve el tramo de cámara para un progreso p. end=true cuando la cámara entra a la pantalla. */
  function heroPose(p, phone) {
    const K = phone ? HERO_KEYS.phone : HERO_KEYS.desk;
    p = clamp(p, 0, 1);
    if (p > K[3].p) return { a: K[3], b: null, u: sm(K[3].p, 1, p), end: true, rot: 0 };
    let i = 0;
    while (i < K.length - 2 && p > K[i + 1].p) i++;
    const a = K[i], b = K[i + 1], u = sm(a.p, b.p, p);
    return {
      a, b, u, end: false,
      cam: a.c.map((v, j) => lerp(v, b.c[j], u)),
      tgt: a.t.map((v, j) => lerp(v, b.t[j], u)),
      rot: lerp(a.r, b.r, u)
    };
  }
  /* Ventanas de aparición de los 4 textos de la escena: [entra desde, visible en, sale desde, oculto en]. */
  const STAGE_WIN = [[-1, -0.5, 0.13, 0.2], [0.22, 0.28, 0.43, 0.49], [0.51, 0.57, 0.72, 0.78], [0.82, 0.87, 0.95, 0.99]];
  const stageOpacity = (i, p) => { const w = STAGE_WIN[i]; return sm(w[0], w[1], p) * (1 - sm(w[2], w[3], p)); };
  const heroScreen = p => (p < 0.22 ? 0 : p < 0.5 ? 1 : p < 0.8 ? 2 : 3);

  /* ---------- proyectos ---------- */
  const PROJECT_SCREENS = {
    tra: ['tr-traduccion', 'tr-oscuro', 'tr-motores', 'tr-ejemplos', 'tr-basico'],
    jira: ['g-tablero', 'g-resumen', 'g-proyectos', 'g-epica', 'g-historia'],
    shop: ['ec-catalogo', 'ec-producto', 'ec-carrito', 'ec-busqueda', 'ec-orden', 'ec-pago', 'ec-exito']
  };
  const PROJECT_CAPS = {
    tra: ['Traducción con contexto', 'Modo oscuro', 'Ajustes: tres motores de IA', 'Ejemplos de uso', 'Básico y avanzado'],
    jira: ['Tablero Kanban', 'Resumen del proyecto', 'Lista de proyectos', 'Nueva épica', 'Editar historia'],
    shop: ['Catálogo con precios y reseñas', 'Detalle del producto: precio, stock y carrito', 'Carrito y orden de compra', 'Búsqueda con filtro de precio y categorías', 'Confirmar orden: envío, impuesto y total', 'Pago con tarjeta', 'Orden completada']
  };
  /* Paneles 3D que flotan alrededor de cada laptop. */
  /* Líneas tomadas sin cambios de src/Api/Controllers/ProductController.cs (líneas 20-22 y 35-55). */
  const CODE_LINES = [
    [20, '[ApiController]'], [21, '[Route("api/v1/[controller]")]'], [22, 'public class ProductController : ControllerBase'],
    [35, '    [AllowAnonymous]'], [36, '    [HttpGet("list", Name = "GetProductList")]'],
    [37, '    [ProducesResponseType(typeof(IReadOnlyList<ProductVm>), (int)HttpStatusCode.OK)]'],
    [38, '    public async Task<ActionResult<IReadOnlyList<ProductVm>>> GetProductList()'], [39, '    {'],
    [40, '        var query = new GetProductListQuery();'], [41, '        var productos = await _mediator.Send(query);'],
    [42, '       return Ok(productos);'], [43, '    }'], [44, ''],
    [45, '    [AllowAnonymous]'], [46, '    [HttpGet("pagination", Name = "PaginationProduct")]'],
    [47, '    [ProducesResponseType(typeof(PaginationVm<ProductVm>), (int)HttpStatusCode.OK)]'],
    [48, '    public async Task<ActionResult<PaginationVm<ProductVm>>> PaginationProduct('],
    [49, '        [FromQuery] PaginationProductsQuery paginationProductsQuery'], [50, '    )'], [51, '    {'],
    [52, '        paginationProductsQuery.Status = ProductStatus.Activo;'],
    [53, '        var paginationProduct = await _mediator.Send(paginationProductsQuery);'],
    [54, '        return Ok(paginationProduct);'], [55, '    }']
  ];
  /* Carrusel de cada laptop: pasa a la siguiente pantalla cada SCREEN_SECS segundos (y vuelve a la primera al final).
     t es el tiempo que lleva la pantalla actual; avanza a lo más una pantalla por llamada. */
  const SCREEN_SECS = 2;
  function autoScreen(t, cur, n, dt, period = SCREEN_SECS) {
    if (n < 2) return { t: 0, cur: 0 };
    t += Math.max(0, dt);
    if (t < period) return { t, cur };
    return { t: (t - period) % period, cur: (cur + 1) % n };
  }

  /* Ajuste tipo object-fit: cover para una textura. alignTop deja visible la parte superior. */
  function fitCover(imgAspect, boxAspect, alignTop) {
    if (imgAspect > boxAspect) { const rx = boxAspect / imgAspect; return { repeat: [rx, 1], offset: [alignTop ? 0 : (1 - rx) / 2, 0] }; }
    const ry = imgAspect / boxAspect; return { repeat: [1, ry], offset: [0, alignTop ? 1 - ry : (1 - ry) / 2] };
  }

  /* ---------- universidad ---------- */
  function uniRadius(q, w, h) {
    const R0 = Math.min(w, h) * 0.34, R1 = Math.hypot(w, h) / 2 + 4;
    const k = ease(sm(0.06, 0.72, q));
    return { R0, R1, R: lerp(R0, R1, k), k };
  }

  /* ---------- galería ---------- */
  const GAL = [
    { k: 'tr-traduccion', kind: 'screen', c: 'Traductor: traducción con contexto' },
    { k: 'g-tablero', kind: 'screen', c: 'Gestor de proyectos: tablero Kanban' },
    { k: 'robot', kind: 'photo', c: 'Robert Lunar' },
    { k: 'tr-oscuro', kind: 'screen', c: 'Traductor: modo oscuro' },
    { k: 'g-resumen', kind: 'screen', c: 'Gestor de proyectos: resumen' },
    { k: 'invernadero', kind: 'photo', c: 'Simulación Invernadero' },
    { k: 'tr-motores', kind: 'screen', c: 'Traductor: tres motores de IA' },
    { k: 'g-proyectos', kind: 'screen', c: 'Gestor de proyectos: lista de proyectos' },
    { k: 'londres', kind: 'photo', c: 'Londres - Big Ben' },
    { k: 'tr-ejemplos', kind: 'screen', c: 'Traductor: ejemplos de uso' },
    { k: 'g-epica', kind: 'screen', c: 'Gestor de proyectos: nueva épica' },
    { k: 'tr-basico', kind: 'screen', c: 'Traductor: básico y avanzado' }
  ];
  const IMAGES = ['tr-traduccion', 'tr-oscuro', 'tr-motores', 'tr-ejemplos', 'tr-basico', 'g-tablero', 'g-resumen', 'g-proyectos', 'g-epica', 'g-historia', 'ec-catalogo', 'ec-producto', 'ec-carrito', 'ec-busqueda', 'ec-orden', 'ec-pago', 'ec-exito', 'robot', 'invernadero', 'londres'];
  /* Anillo de la galería (CSS 3D): radio para que n tarjetas de ancho w quepan con un espacio gap. */
  const ringRadius = (n, w, gap) => (w + gap) / (2 * Math.tan(Math.PI / n));
  /* Tarjeta i en el ángulo i·360/n; con el anillo girado rotDeg grados, la del frente es la que queda en 0°. */
  const ringFront = (n, rotDeg) => { const step = 360 / n; return ((Math.round(-rotDeg / step) % n) + n) % n; };
  /* 1 de frente, −1 de espaldas: sirve para oscurecer las tarjetas del fondo. */
  const ringFacing = (i, n, rotDeg) => Math.cos(((i * 360 / n + rotDeg) * Math.PI) / 180);

  /* Escena principal sin WebGL: posición (en % de la pantalla), giro (grados) y escala de la laptop CSS. */
  const HERO_CSS = {
    desk: [
      { p: 0, x: 66, y: 52, ry: -26, rx: -12, s: 1 }, { p: 0.3, x: 68, y: 52, ry: 24, rx: -15, s: 1 },
      { p: 0.58, x: 32, y: 52, ry: -22, rx: -10, s: 1 }, { p: 0.8, x: 50, y: 50, ry: 0, rx: -5, s: 1.08 }, { p: 1, x: 50, y: 50, ry: 0, rx: 0, s: 7 }
    ],
    phone: [
      { p: 0, x: 50, y: 33, ry: -24, rx: -12, s: 1 }, { p: 0.3, x: 50, y: 31, ry: 22, rx: -15, s: 1 },
      { p: 0.58, x: 50, y: 31, ry: -20, rx: -10, s: 1 }, { p: 0.8, x: 50, y: 40, ry: 0, rx: -5, s: 1.05 }, { p: 1, x: 50, y: 44, ry: 0, rx: 0, s: 7 }
    ]
  };
  function heroCssPose(p, phone) {
    const K = phone ? HERO_CSS.phone : HERO_CSS.desk; p = clamp(p, 0, 1);
    let i = 0; while (i < K.length - 2 && p > K[i + 1].p) i++;
    const a = K[i], b = K[i + 1], u = sm(a.p, b.p, p), o = {};
    ['x', 'y', 'ry', 'rx', 's'].forEach(k => { o[k] = lerp(a[k], b[k], u); });
    return o;
  }

  /* ---------- certificaciones (CV 2025 y hoja de vida en GitHub) ---------- */
  const CERTS = [
    { id: 'sec', name: 'Ciberseguridad', items: [
      ['Ciberseguridad: Hacker Ético', 'Cisco'], ['Técnico en Seguridad Informática', 'Fundación Carlos Slim'],
      ['Hacking Ético 2025: Metasploit Framework', 'Udemy'], ['Introducción al Hacking', 'hack4u'],
      ['Hacking Web', 'hack4u'], ['Python Ofensivo', 'hack4u'], ['Introducción a Linux', 'hack4u']] },
    { id: 'dev', name: 'Desarrollo de software', items: [
      ['Desarrollo .NET 8: Arquitectura, Seguridad, Monitoreo y Documentación de APIs', 'Udemy'],
      ['React para Programadores ASP.NET Core, Clean Architecture', 'Udemy'],
      ['C++ avanzado', 'Azul School'], ['Desarrollo web: HTML y CSS', 'Azul School'], ['C++', 'Sololearn']] },
    { id: 'db', name: 'Bases de datos', items: [['Administrador de Base de Datos', 'Fundación Carlos Slim'], ['SQL', 'Sololearn']] },
    { id: 'net', name: 'Redes', items: [
      ['CCNA v7: Introducción a las Redes', 'Cisco'], ['CCNA v7: Switching, Routing y Wireless Essentials', 'Cisco'],
      ['CCNA v7: Redes Empresariales, Seguridad y Automatización', 'Cisco']] }
  ];
  const certTotal = () => CERTS.reduce((s, c) => s + c.items.length, 0);
  const certPlatforms = () => [...new Set(CERTS.flatMap(c => c.items.map(i => i[1])))].sort();
  const certVisible = f => CERTS.map(c => f === 'all' || f === c.id);

  /* ---------- e-commerce: rutas reales de los controladores del backend ---------- */
  const API = {"Category":[["GET","list","public"]],"Country":[["GET","","public"]],"Order":[["POST","address","auth"],["POST","","auth"],["PUT","","admin"],["GET","{id}","auth"],["GET","paginationByUsername","auth"],["GET","paginationAdmin","admin"]],"Payment":[["POST","","auth"]],"Product":[["GET","list","public"],["GET","pagination","public"],["GET","paginationAdmin","admin"],["GET","{id}","public"],["POST","create","admin"],["PUT","update","admin"],["DELETE","status/{id}","admin"]],"Review":[["POST","","auth"],["DELETE","{id}","admin"],["GET","paginationReviews","admin"]],"ShoppingCart":[["GET","{id}","public"],["PUT","{id}","public"],["DELETE","item/{id}","public"]],"Usuario":[["POST","login","public"],["POST","register","public"],["POST","forgotpassword","public"],["POST","resetpassword","public"],["POST","updatepassword","auth"],["PUT","update","auth"],["PUT","updateAdminUser","admin"],["PUT","updateAdminStastusUser","admin"],["GET","{id}","admin"],["GET","","auth"],["GET","username/{username}","admin"],["GET","paginationAdmin","admin"],["GET","roles","public"]]};
  const apiCount = () => Object.values(API).reduce((s, v) => s + v.length, 0);
  const apiPath = (ctl, route) => '/api/v1/' + ctl + (route ? '/' + route : '');
  const ARCH = [
    ['Api', ['Controllers', 'Middlewares', 'Errors', 'Program.cs']],
    ['Core / Ecommerce.Application', ['Features: Addresses, Auths, Categories, Countries, Images,', 'Orders, Payments, Products, Reviews, ShoppingCarts', 'Behaviors, Contracts, Mappings, Specifications', 'Models: Authorization, Email, ImageManagement, Payment, Token']],
    ['Core / Ecommerce.Domain', ['Product, Category, Image, Review, Country, Usuario', 'Order, OrderItem, OrderAddress, ShoppingCart, ShoppingCartItem']],
    ['Infrastructure', ['Persistence, Repositories, Specification, Migrations', 'ImageCloudinary, MessageImplementation, Services']]
  ];
  const FRONT = [
    ['layout', ['Header', 'Search', 'Footer', 'Loader', 'MetaData']],
    ['products y product', ['Products', 'Product', 'ProductDetail']],
    ['cart', ['Cart', 'Shipping', 'Payment', 'ConfirmOrder', 'CheckoutSteps', 'OrderSuccess']],
    ['security', ['Login', 'Register', 'Profile', 'UpdateProfile', 'UpdatePassword', 'ForgotPassword', 'NewPassword']],
    ['route', ['ProtectedRoute']]
  ];

  /* ---------- stack en capas ---------- */
  const STACK = [
    { name: 'Interfaz', tools: ['React', 'Redux Toolkit', 'Formik y Yup', 'Bootstrap', 'HTML/CSS'] },
    { name: 'API', tools: ['.NET 8', 'ASP.NET Core', 'Entity Framework Core', 'Clean Architecture', 'CQRS con MediatR'] },
    { name: 'Datos', tools: ['SQL Server', 'MySQL', 'Oracle', 'DbUp'] },
    { name: 'Pruebas', tools: ['Playwright', 'Selenium', 'Cypress', 'Katalon', 'Appium', 'pytest', 'Jest'] },
    { name: 'Entrega y seguridad', tools: ['Git', 'GitHub Actions', 'Jenkins', 'Docker', 'SonarQube', 'Linux', 'Cisco CCNA'] }
  ];
  const LANGS = ['C#', 'JavaScript', 'TypeScript', 'Go', 'Python', 'Java', 'C++', 'SQL'];
  /* Anillo de tecnologías: cada herramienta aparece una sola vez, agrupada por capa. */
  const TECH_GROUPS = [{ name: 'Lenguajes', tools: LANGS }, ...STACK];
  const techRing = () => TECH_GROUPS.flatMap((g, gi) => g.tools.map(t => ({ t, g: gi })));
  /* Ángulos de un anillo con elementos de ancho distinto: mismo espacio entre vecinos y radio para que den la vuelta exacta. */
  function ringLayout(widths, gap) {
    const C = widths.reduce((a, w) => a + w + gap, 0), r = C / (2 * Math.PI); let acc = 0;
    const angles = widths.map(w => { const a = (acc + w / 2) / C * 360; acc += w + gap; return a; });
    return { r, angles };
  }
  /* Rotación que deja al frente el centro de un grupo de ángulos (para encender una capa). */
  const ringToFront = (angles, idx) => { if (!idx.length) return 0; let sx = 0, sy = 0; idx.forEach(i => { sx += Math.sin(angles[i] * Math.PI / 180); sy += Math.cos(angles[i] * Math.PI / 180); }); return -Math.atan2(sx, sy) * 180 / Math.PI; };

  const TESTS = [['Playwright', 145], ['node:test', 105], ['Go testing', 104], ['pytest', 43], ['Cypress', 25], ['Selenium', 24], ['Katalon', 17], ['Appium', 15]];
  const testTotal = () => TESTS.reduce((s, t) => s + t[1], 0);

  return {
    clamp, lerp, sm, ease, wrapPi, pinProgress, passProgress,
    HERO_KEYS, heroPose, STAGE_WIN, stageOpacity, heroScreen,
    PROJECT_SCREENS, PROJECT_CAPS, CODE_LINES, SCREEN_SECS, autoScreen, fitCover, uniRadius,
    GAL, IMAGES, ringRadius, ringFront, ringFacing, HERO_CSS, heroCssPose,
    CERTS, certTotal, certPlatforms, certVisible,
    API, apiCount, apiPath, ARCH, FRONT,
    STACK, LANGS, TECH_GROUPS, techRing, ringLayout, ringToFront, TESTS, testTotal
  };
});
