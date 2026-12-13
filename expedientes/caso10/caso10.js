/* =====================================================================
   EXPEDIENTES · Caso 10 «La evasión de la 5 Sur» — EXPEDIENTE FINAL
   Motor (caso10.js). Autocontenido, cero dependencias, español neutro sin voseo.
   Reglas de la casa: física auditada manda · g = 9,8 m/s² · iconos SVG inline.

   CADENA DE CUATRO ETAPAS (cada resultado alimenta la siguiente):
   · A · Huella del frenazo (U6-U7, trabajo y energía en pendiente con roce).
       a = μk·g·cosθ − g·senθ  (frenada en bajada: la gravedad RESTA frenado)
       MRUV con marcas d y tiempo de frenada t (disco del tacógrafo):
         v0 = d/t + ½·a·t        vE = v0 − a·t   (rapidez al entrar a la curva)
       Nota de método: v0 = √(2·a·d) supone detención total al final de las
       marcas; la cadena exige rapidez NO nula en la entrada, por eso se usa t.
   · B · Derrape en la curva peraltada (U5, dinámica circular con roce).
       v_der = √( g·R·(μs + tanθp) / (1 − μs·tanθp) )   (roce estático máximo)
       Derrapa si vE > v_der. Equivale a f_necesario > μs·N.
   · C · Choque con el objeto de la berma (U9, momentum 2D con e).
       Eje n = normal a la defensa; eje t = paralelo. Momentum por componentes:
         t: m1·u_t = m1·v1t (roce nulo en la tangencial, se conserva)
         n: m1·u_n = m1·v1n + m2·v2n ;  restitución  v2n − v1n = e·u_n
         v1n = (m1 − e·m2)/(m1+m2)·u_n ;  v2n = m1·(1+e)/(m1+m2)·u_n
         u_n = vE·cosβ ;  u_t = vE·senβ
       Choque parcialmente plástico, e = 0,40 (U9: 0 < e < 1).
   · D · Volcamiento sobre el peldaño (U3-U10, torque alrededor de la rueda externa).
       Eje de vuelco = rueda externa. Con inclinación efectiva de la línea de
       ruedas tanθe = tanθp − h_esc/e (el peldaño baja la rueda externa):
         v_vuelco² = g·R·(e/2 + h·tanθe) / (h − (e/2)·tanθe)
       Deducción: Σ τ = 0 en marco rotado con pseudofuerza m·v²/R:
         −mg·((e/2)cosθe + h senθe) + (m v²/R)(h cosθe − (e/2)senθe) = 0
       La masa se cancela. Con e/2 (no e): la mitad de la vía es el brazo.

   CONTRAFÁCTICO: frenar Δt antes ⇒ el camión llega con
       vE' = √(vE² − 2·a·v0·Δt)   (la frenada empieza antes, a la misma v0)

   Semilla 20261213 (gen 1): caso de referencia DEFECTO. Otras semillas: rng + rango()
   con rechazo hasta hallar caso coherente (máx. 2000 intentos; sin respaldo silencioso).
   ===================================================================== */
(function (root) {
  'use strict';
  var G = 9.8;
  var ER = 0.40;                       // coeficiente de restitución (choque parcialmente plástico)
  var RAD = Math.PI / 180, DEG = 180 / Math.PI;
  var MASA_CHASIS = 7000;              // kg: cabina + chasis (ficha técnica)
  var SEMILLA_DEF = 20261213;
  var DEFECTO = {                      // caso de referencia (semilla por defecto)
    thb: 6, muk: 0.62, t: 1.1, d: 31.0,        // A
    R: 70, thp: 3, mus: 0.70,                  // B
    m1: 13000, m2: 1200, beta: 30,             // C
    e: 2.5, h: 1.6, hesc: 0.25                 // D
  };
  var DT_CF = 0.8;                     // contrafáctico: frenar 0,8 s antes

  /* ---------------- kit determinista (mismo arnés que caso08) ---------------- */
  function rng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rango(r, a, b, p, dec) {
    var n = Math.floor((b - a) / p + 1e-9) + 1;
    var k = Math.min(n - 1, Math.floor(r() * n));
    return Number((a + k * p).toFixed(dec));
  }

  /* ---------------- generación de parámetros ---------------- */
  function dibujarParams(r) {
    return {
      thb: rango(r, 5, 8, 1, 0),        muk: rango(r, 0.55, 0.70, 0.01, 2),
      t: rango(r, 0.9, 1.3, 0.1, 1),    d: rango(r, 28, 36, 0.1, 1),
      R: rango(r, 55, 75, 1, 0),        thp: rango(r, 3, 8, 1, 0),
      mus: rango(r, 0.70, 0.85, 0.01, 2),
      m1: rango(r, 8000, 14000, 500, 0), m2: rango(r, 1200, 1800, 100, 0),
      beta: rango(r, 15, 35, 1, 0),
      e: rango(r, 2.4, 2.6, 0.1, 1),    h: rango(r, 1.6, 2.2, 0.1, 1),
      hesc: rango(r, 0.05, 0.25, 0.01, 2)
    };
  }

  /* ---------------- cálculo de la cadena ---------------- */
  function postChoque(P, v) {
    var M = P.m1 + P.m2;
    var b = P.beta * RAD;
    var un = v * Math.cos(b), ut = v * Math.sin(b);
    var v1n = (P.m1 - ER * P.m2) / M * un;
    var v2n = P.m1 * (1 + ER) / M * un;
    var vpost = Math.hypot(ut, v1n);
    return {
      un: un, ut: ut, v1n: v1n, v2n: v2n, vpost: vpost,
      psi: Math.atan2(ut, v1n) * DEG,              // rumbo desde la normal (mismo origen que β)
      dpsi: Math.atan2(ut, v1n) * DEG - P.beta,
      Kpre: 0.5 * P.m1 * v * v,
      Kpost: 0.5 * P.m1 * (ut * ut + v1n * v1n) + 0.5 * P.m2 * v2n * v2n
    };
  }

  function calc(P, dt) {
    dt = dt || 0;
    var th = P.thb * RAD;
    var a = P.muk * G * Math.cos(th) - G * Math.sin(th);
    var v0 = P.d / P.t + 0.5 * a * P.t;
    var vE = v0 - a * P.t;
    var tp = Math.tan(P.thp * RAD);
    var vder = Math.sqrt(G * P.R * (P.mus + tp) / (1 - P.mus * tp));
    var fneed = P.m1 * (vE * vE / P.R * Math.cos(P.thp * RAD) - G * Math.sin(P.thp * RAD));
    var fmax = P.mus * P.m1 * (G * Math.cos(P.thp * RAD) + vE * vE / P.R * Math.sin(P.thp * RAD));
    var derrapa = vE > vder;
    var c = postChoque(P, vE);
    var te = tp - P.hesc / P.e;
    var vtipStep = Math.sqrt(G * P.R * (P.e / 2 + P.h * te) / (P.h - (P.e / 2) * te));
    var vtipFlat = Math.sqrt(G * P.R * (P.e / 2 + P.h * tp) / (P.h - (P.e / 2) * tp));
    var vuelco = derrapa && c.vpost > vtipStep;
    var vEcf = Math.sqrt(Math.max(vE * vE - 2 * a * v0 * dt, 0));
    var derrapaCF = vEcf > vder;
    var cf = postChoque(P, vEcf);
    var vuelcoCF = derrapaCF ? (cf.vpost > vtipStep) : (vEcf > vtipFlat);
    return {
      a: a, v0: v0, vE: vE, d: P.d, t: P.t,
      tp: tp, vder: vder, fneed: fneed, fmax: fmax, derrapa: derrapa, margenB: vE - vder,
      c: c, vpost: c.vpost, psi: c.psi, dpsi: c.dpsi,
      te: te, vtipStep: vtipStep, vtipFlat: vtipFlat, vuelco: vuelco,
      dt: dt, vEcf: vEcf, derrapaCF: derrapaCF, cf: cf, vuelcoCF: vuelcoCF,
      vpostCF: derrapaCF ? cf.vpost : null
    };
  }

  /* ---------------- verificación de coherencia (margen mínimo) ---------------- */
  function coherente(P) {
    var r = calc(P, DT_CF);
    return r.derrapa && Math.abs(r.margenB) >= 0.8 &&
      (r.vtipFlat - r.vder) >= 0.8 &&
      Math.abs(r.vpost - r.vtipStep) >= 0.8 &&
      Math.abs(r.vtipFlat - r.vpost) >= 0.8 &&
      r.v0 > 20 && r.v0 < 40;
  }

  /* Semilla → caso. La semilla por defecto usa el caso de referencia (DEFECTO). */
  function generarCaso(seed, gen) {
    seed = Number(seed) || SEMILLA_DEF;
    gen = Number(gen) || 1;
    var P = null, intentos = 1;
    if (seed === SEMILLA_DEF && gen === 1) {
      P = JSON.parse(JSON.stringify(DEFECTO));
    } else {
      var r = rng(seed * 31 + gen * 7919), hallado = false;
      for (intentos = 1; intentos <= 2000; intentos++) {
        P = dibujarParams(r);
        if (coherente(P)) { hallado = true; break; }
      }
      if (!hallado) throw new Error('caso10: semilla ' + seed + ' sin caso coherente en 2000 intentos');
    }
    P.seed = seed; P.gen = gen; P.intentos = intentos;
    P.m1 = Number(P.m1); P.m2 = Number(P.m2);
    P.carga = P.m1 - MASA_CHASIS;
    P.restos = restosDe(P.m2);
    return P;
  }
  function restosDe(m2) {
    var r1 = Math.round(m2 * 0.45 / 10) * 10;      /* kg, múltiplos de 10 */
    var r2 = Math.round(m2 * 0.35 / 10) * 10;
    var r3 = m2 - r1 - r2;
    return [r1, r2, r3];
  }

  root.Caso10Modelo = {
    G: G, ER: ER, RAD: RAD, DEG: DEG, DEFECTO: DEFECTO, DT_CF: DT_CF, SEMILLA_DEF: SEMILLA_DEF,
    MASA_CHASIS: MASA_CHASIS, rng: rng, rango: rango, dibujarParams: dibujarParams,
    calc: calc, postChoque: postChoque, coherente: coherente, generarCaso: generarCaso, restosDe: restosDe
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Caso10Modelo;
})(typeof window !== 'undefined' ? window : globalThis);

/* =====================================================================
   INTERFAZ (solo navegador). Construye todo el expediente dentro de
   #caso10-root. Las lecturas registradas alimentan los cálculos del informe;
   el DCL, la escena y el veredicto usan el peritaje oficial de la semilla.
   ===================================================================== */
(function (root) {
  'use strict';
  if (typeof document === 'undefined') return;
  var M = root.Caso10Modelo, G = M.G, ER = M.ER, RAD = M.RAD, DT = M.DT_CF;
  var $ = function (id) { return document.getElementById(id); };
  function coma(x, d) { return Number(x).toFixed(d === undefined ? 2 : d).replace('.', ','); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function parse(v) { return Number(String(v).replace(',', '.')); }

  var ICO = {
    cinta: '<path d="M4 7h16v10H4z"/><path d="M8 7v4M12 7v6M16 7v4"/>',
    transp: '<path d="M4 18a8 8 0 0 1 16 0"/><path d="M12 18l4.5-6"/><path d="M12 18h0"/>',
    red: '<path d="M4 4l16 16M20 4L4 20"/><path d="M3 12h18M12 3v18"/>',
    plomada: '<path d="M12 3v12"/><path d="M8.5 7h7"/><path d="M12 15l-2 5h4z"/>',
    pista: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5V15h8v-1.5A6 6 0 0 0 12 3z"/>',
    check: '<path d="M5 12l4 4 10-10"/>',
    lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3"/><path d="M6 11h12v9H6z"/>',
    alerta: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    libro: '<path d="M4 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H4z"/><path d="M20 5h-7"/>',
    reloj: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M10 2h4"/>',
    cam: '<path d="M3 7h18v12H3z"/><path d="M8 7l2-3h4l2 3"/>',
    sello: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/>',
    error: '<path d="M12 3l9 16H3z"/><path d="M12 9v4M12 16v.5"/>',
    flecha: '<path d="M5 12h12M13 6l6 6-6 6"/>'
  };
  function ico(n, c) { return '<svg class="ico ' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + ICO[n] + '</svg>'; }

  /* ---------- lecturas (diligencias) ---------- */
  var LECT = [
    { k: 'd', off: 'd', herr: 'cinta', nom: 'Marcas de frenada d (a lo largo de la pendiente)', u: 'm', min: 20, max: 45, step: 0.1, tol: 0.3, def: 30, dec: 1, efecto: 'cambia v₀ = d/t + ½·a·t, y con él v_E, el choque y el vuelco.' },
    { k: 'R', off: 'R', herr: 'cinta', nom: 'Radio de la curva R (desde el centro)', u: 'm', min: 40, max: 90, step: 1, tol: 1, def: 65, dec: 0, efecto: 'cambia v_der (la curva más abierta soporta más rapidez) y el umbral de vuelco.' },
    { k: 'thb', off: 'thb', herr: 'transp', nom: 'Ángulo de la pendiente θb', u: '°', min: 2, max: 10, step: 1, tol: 0.5, def: 5, dec: 0, efecto: 'cambia la aceleración a (la componente del peso), y con ella v₀ y v_E.' },
    { k: 'thp', off: 'thp', herr: 'transp', nom: 'Peralte θp de la curva', u: '°', min: 1, max: 10, step: 1, tol: 0.5, def: 5, dec: 0, efecto: 'cambia v_der y el umbral de vuelco en la curva.' },
    { k: 'beta', off: 'beta', herr: 'transp', nom: 'Ángulo de impacto β (desde la normal a la defensa)', u: '°', min: 5, max: 45, step: 1, tol: 0.5, def: 25, dec: 0, efecto: 'reparte la velocidad entre normal y tangente: cambia v_post y el rumbo ψ.' },
    { k: 'm2', off: 'm2', herr: 'red', nom: 'Masa del objeto m₂ (suma de los restos)', u: 'kg', min: 800, max: 2200, step: 10, tol: 25, def: 1500, dec: 0, efecto: 'reparte el impulso del choque: cambia v_post y el rumbo.' },
    { k: 'hcm', off: 'h', herr: 'plomada', nom: 'Altura del centro de masa h', u: 'm', min: 1, max: 2.5, step: 0.05, tol: 0.05, def: 1.8, dec: 2, efecto: 'cambia el brazo del peso respecto a la rueda exterior: cambia el umbral de vuelco.' },
    { k: 'hesc', off: 'hesc', herr: 'plomada', nom: 'Altura del peldaño h_esc', u: 'm', min: 0, max: 0.35, step: 0.01, tol: 0.02, def: 0.10, dec: 2, efecto: 'cambia la inclinación efectiva tan θe = tan θp − h_esc/e y el umbral de vuelco.' }
  ];
  var HERR = {
    cinta: { nom: 'Cinta métrica', ico: 'cinta', txt: 'Mide distancias a lo largo de la pendiente y radios de curva.' },
    transp: { nom: 'Transportador', ico: 'transp', txt: 'Mide ángulos de pendiente, peralte e impacto.' },
    red: { nom: 'Red de restos', ico: 'red', txt: 'Cuenta y pesa los restos del objeto de la berma; registre la suma.' },
    plomada: { nom: 'Plomada', ico: 'plomada', txt: 'Baja la vertical desde el centro de masa y desde el borde del peldaño.' }
  };
  var ETAPA = {
    A: { titulo: 'Frenada en la pendiente', ico: 'reloj', ley: 'Segunda ley de Newton a lo largo de la pendiente y cinemática del MRUV (U5, U6 y U7).', sup: 'Roce cinético μk constante; frenada uniforme durante el tiempo t del tacógrafo; la rapidez de entrada a la curva es la que queda tras frenar.', ini: 0 },
    B: { titulo: 'Derrape en la curva peraltada', ico: 'libro', ley: 'Segunda ley en la dirección radial, con roce estático máximo μs·N (U5, dinámica circular).', sup: 'Peralte uniforme; roce estático como único aporte lateral además de la normal; velocidad constante en la curva.', ini: 0.25 },
    C: { titulo: 'Choque con el objeto de la berma', ico: 'alerta', ley: 'Momentum lineal por componentes, con restitución e = 0,40 sobre la normal a la defensa (U9).', sup: 'Impulso impulsivo en la normal; la componente tangencial no recibe impulso; la energía cinética no se conserva.', ini: 0.5 },
    D: { titulo: 'Volcamiento sobre el peldaño', ico: 'sello', ley: 'Equilibrio de torques en el marco rotado con pseudofuerza m·v²/R, respecto de la rueda exterior (U3).', sup: 'La masa se cancela; el brazo del peso es e/2; h es la altura del centro de masa; el peldaño cambia la inclinación efectiva.', ini: 0.75 }
  };
  var CAMPOS = {
    A: [{ k: 'v0', nom: 'v₀ · rapidez al inicio de las marcas', u: 'm/s' }, { k: 'vE', nom: 'v_E · rapidez al entrar a la curva', u: 'm/s' }],
    B: [{ k: 'vder', nom: 'v_der · rapidez de derrape en la curva', u: 'm/s' }, { k: 'derr', nom: '¿Derrapa al entrar a la curva?', tipo: 'bool' }],
    C: [{ k: 'vpost', nom: 'v_post · rapidez después del choque', u: 'm/s' }, { k: 'psi', nom: 'ψ · rumbo tras el choque, desde la normal', u: '°' }],
    D: [{ k: 'vuelco', nom: '¿Vuelca sobre el peldaño?', tipo: 'bool' }],
    E: [{ k: 'causa', nom: 'Causa raíz del hecho', tipo: 'sel' }, { k: 'cf', nom: '¿Habría vuelcado con frenada Δt antes?', tipo: 'bool' }]
  };
  var CAUSAS = {
    frenada: 'Frenada tardía en la pendiente: la entrada a la curva fue demasiado rápida',
    choque: 'El choque con la berma desvió el rumbo hacia el peldaño',
    peldano: 'El peldaño de la berma fue la causa única del vuelco',
    velocidad: 'La velocidad de entrada excede la adherencia y el peldaño la vuelve letal, aun con frenada antes',
    sinvuelco: 'No hubo vuelco: el hecho se limitó al derrape y al choque'
  };

  /* ---------- errores típicos: valor que produce cada error y su porqué ---------- */
  var ERR = [
    { id: 'A1', et: 'A', k: 'v0', nom: 'v₀ = √(2·a·d)', porque: 'Esa fórmula supone que el camión se detiene justo al final de las marcas. Aquí la rapidez no es nula al salir de las marcas: el camión sigue rodando. Use v₀ = d/t + ½·a·t, que usa el tiempo de frenada.', v: function (P, R) { return Math.sqrt(2 * R.a * P.d); } },
    { id: 'A2', et: 'A', k: 'v0', nom: 'Gravedad que ayuda a frenar (signo)', porque: 'En bajada la componente del peso apunta en el sentido del movimiento: resta frenado. Con el signo contrario la aceleración sale mayor y v₀ queda subestimada.', v: function (P, R) { var a2 = P.muk * G * Math.cos(P.thb * RAD) + G * Math.sin(P.thb * RAD); return P.d / P.t + 0.5 * a2 * P.t; } },
    { id: 'A3', et: 'A', k: 'vE', nom: 'v_E = v₀ (sin restar la frenada)', porque: 'La rapidez al entrar a la curva es la que queda tras frenar durante t: v_E = v₀ − a·t. Usar v₀ sobrestima la entrada a la curva.', v: function (P, R) { return R.v0; } },
    { id: 'B1', et: 'B', k: 'vder', nom: 'Usar μk en lugar de μs', porque: 'El derrape comienza cuando el roce estático llega a su máximo μs·N. Con μk el camión ya estaría deslizando, y la rapidez de derrape se calcula mal.', v: function (P, R) { var tp = Math.tan(P.thp * RAD); return Math.sqrt(G * P.R * (P.muk + tp) / (1 - P.muk * tp)); } },
    { id: 'B2', et: 'B', k: 'vder', nom: 'Ignorar el peralte', porque: 'El peralte inclina la normal hacia el centro y aporta fuerza centrípeta sin roce. Ignorarlo subestima la rapidez de derrape.', v: function (P, R) { return Math.sqrt(P.mus * G * P.R); } },
    { id: 'C1', et: 'C', k: 'vpost', nom: 'Choque elástico (e = 1)', porque: 'Con e = 1 se conserva la energía cinética. El choque real es parcialmente plástico con e = 0,40: parte de la energía se pierde en deformación.', v: function (P, R) { var M2 = P.m1 + P.m2, un = R.c.un, v1n = (P.m1 - P.m2) / M2 * un; return Math.hypot(R.c.ut, v1n); } },
    { id: 'C2', et: 'C', k: 'vpost', nom: 'Choque perfectamente plástico (e = 0)', porque: 'Con e = 0 ambos cuerpos quedan unidos en la normal. Aquí el objeto sale con v₂n = m₁(1+e)/(m₁+m₂)·u_n: la restitución e = 0,40 no es nula.', v: function (P, R) { var M2 = P.m1 + P.m2, v1n = P.m1 / M2 * R.c.un; return Math.hypot(R.c.ut, v1n); } },
    { id: 'C3', et: 'C', k: 'vpost', nom: 'Olvidar la componente tangencial', porque: 'La componente paralela a la defensa no recibe impulso y se conserva. Sin ella la rapidez post-choque queda mal calculada.', v: function (P, R) { return Math.abs(R.c.v1n); } },
    { id: 'C4', et: 'C', k: 'vpost', nom: 'β medido desde la tangente', porque: 'β se mide desde la normal: u_n = v_E·cos β y u_t = v_E·sen β. Intercambiar el coseno y el seno cambia la componente que recibe impulso.', v: function (P, R) { var b = P.beta * RAD, un = R.vE * Math.sin(b), ut = R.vE * Math.cos(b), M2 = P.m1 + P.m2, v1n = (P.m1 - ER * P.m2) / M2 * un; return Math.hypot(ut, v1n); } },
    { id: 'C5', et: 'C', k: 'psi', nom: 'ψ = β (rumbo igual al impacto)', porque: 'El rumbo cambia porque el impulso actúa solo en la normal y la componente tangencial se conserva. Por eso ψ ≠ β en general.', v: function (P, R) { return P.beta; } },
    { id: 'D1', et: 'D', k: 'vuelco', nom: 'Brazo del peso igual a e (no e/2)', porque: 'El eje de vuelco es la rueda exterior: el brazo del peso es la mitad de la vía, e/2. Con e completo el umbral sale demasiado alto.', b: function (P, R) { var te = R.te, v2 = G * P.R * (P.e + P.h * te) / (P.h - P.e * te); return R.derrapa && R.vpost > Math.sqrt(v2); } },
    { id: 'D2', et: 'D', k: 'vuelco', nom: 'Ignorar el peldaño', porque: 'El peldaño baja la rueda exterior y cambia la inclinación efectiva. Sin él, el umbral de vuelco sube y el veredicto se invierte.', b: function (P, R) { return R.derrapa && R.vpost > R.vtipFlat; } },
    { id: 'CF1', et: 'E', k: 'cf', nom: 'Restar Δt a v_E', porque: 'Adelantar el frenado no resta Δt a la rapidez. Con la misma deceleración, v_E² = v_E² − 2·a·v₀·Δt: el efecto depende de v₀. Una resta lineal exagera o minimiza el cambio.', b: function (P, R) { var vw = R.vE - R.a * DT; if (vw <= 0) return false; if (vw > R.vder) { return M.postChoque(P, vw).vpost > R.vtipStep; } return vw > R.vtipFlat; } },
    { id: 'E1', et: 'E', k: 'causa', nom: 'Culpar solo al peldaño', porque: 'El peldaño decide el vuelco, pero solo después de que el camión llega al choque con una rapidez y un rumbo. La causa raíz es el eslabón que cambia el desenlace al alterarlo: el contrafáctico lo muestra.', c: 'peldano' }
  ];
  function causaOf(R) { return !R.vuelco ? 'sinvuelco' : (!R.vuelcoCF ? 'frenada' : 'velocidad'); }

  /* ---------- estado ---------- */
  var P, R, S = { p: 0.1, cam: 'cenital', dtcf: DT, L: {}, reg: {}, ans: {}, done: {}, hint: { A: 0, B: 0, C: 0, D: 0, E: 0 }, fb: {}, detectados: {}, sello: false };
  function cargar() {
    var q = new URLSearchParams(window.location.search);
    var seed = Number(q.get('seed')) || M.SEMILLA_DEF;
    var gen = Number(q.get('gen')) || 1;
    S.seed = seed; S.gen = gen;
    P = M.generarCaso(seed, gen);
    R = M.calc(P, DT);
    LECT.forEach(function (r) { S.L[r.k] = r.def; });
  }
  function oficial(k) { var r = LECT.filter(function (x) { return x.k === k; })[0]; return P[r.off]; }
  function pst() {
    var X = Object.assign({}, P);
    LECT.forEach(function (r) { X[r.off] = S.L[r.k]; });
    return X;
  }
  function calcLect() { return M.calc(pst(), DT); }
  function bloqueada(et) {
    var r = S.reg;
    if (et === 'A') return !(r.d && r.thb);
    if (et === 'B') return !(S.done.A && r.R && r.thp);
    if (et === 'C') return !(S.done.B && r.beta && r.m2);
    if (et === 'D') return !(S.done.C && r.hcm && r.hesc);
    if (et === 'E') return !S.done.D;
    return false;
  }
  function fase(p) {
    if (p < 0.25) return { ph: 'A', f: p / 0.25 };
    if (p < 0.5) return { ph: 'B', f: (p - 0.25) / 0.25 };
    if (p < 0.75) return { ph: 'C', f: (p - 0.5) / 0.25 };
    return { ph: 'D', f: Math.min(1, (p - 0.75) / 0.25) };
  }

  /* ---------- magnitudes físicas en el instante del barril ---------- */
  function instante(p) {
    var F = fase(p), out = { ph: F.ph, f: F.f };
    if (F.ph === 'A') {
      out.tau = F.f * P.t; out.v = R.v0 - R.a * out.tau; out.s = R.v0 * out.tau - 0.5 * R.a * out.tau * out.tau;
      out.N = P.m1 * G * Math.cos(P.thb * RAD); out.Wpar = P.m1 * G * Math.sin(P.thb * RAD); out.f = P.muk * out.N;
      out.Fnet = out.f - out.Wpar;
    } else if (F.ph === 'B') {
      out.v = R.vE; var th = P.thp * RAD;
      out.N = P.m1 * (G * Math.cos(th) + R.vE * R.vE / P.R * Math.sin(th));
      out.fneed = P.m1 * (R.vE * R.vE / P.R * Math.cos(th) - G * Math.sin(th));
      out.fmax = P.mus * out.N; out.Fc = P.m1 * R.vE * R.vE / P.R;
    } else if (F.ph === 'C') {
      var J = P.m1 * (R.c.un - R.c.v1n);
      out.Jf = F.f * J; out.v1n = R.c.un - F.f * J / P.m1; out.v2n = F.f * J / P.m2; out.ut = R.c.ut;
      out.v = Math.hypot(out.ut, out.v1n); out.un = R.c.un; out.J = J;
    } else {
      out.v = R.vpost; out.te = R.te;
      out.tau_W = P.m1 * G * (P.e / 2 * Math.cos(Math.atan(R.te)) + P.h * Math.sin(Math.atan(R.te)));
      out.tau_C = P.m1 * out.v * out.v / P.R * (P.h * Math.cos(Math.atan(R.te)) - P.e / 2 * Math.sin(Math.atan(R.te)));
      out.tilt = R.vuelco ? F.f * 38 : F.f * 3;
    }
    return out;
  }

  /* ---------- DCL vivo ---------- */
  function flecha(x1, y1, x2, y2, col, etiq, lx, ly) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    var hx = x2 - ux * 8, hy = y2 - uy * 8, px = -uy * 5, py = ux * 5;
    var tx = (lx !== undefined) ? x2 + lx : x2 + ux * 12 + 4, ty = (ly !== undefined) ? y2 + ly : y2 + uy * 12 + 4;
    return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + hx.toFixed(1) + '" y2="' + hy.toFixed(1) + '" stroke="' + col + '" stroke-width="2.4"/>' +
      '<polygon points="' + x2.toFixed(1) + ',' + y2.toFixed(1) + ' ' + (hx + px).toFixed(1) + ',' + (hy + py).toFixed(1) + ' ' + (hx - px).toFixed(1) + ',' + (hy - py).toFixed(1) + '" fill="' + col + '"/>' +
      (etiq ? '<text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" fill="' + col + '" font-size="12" font-family="var(--mono)">' + etiq + '</text>' : '');
  }
  function dclSVG(ph, st) {
    var W = 460, H = 250, s = '', sc;
    if (ph === 'A') {
      sc = 70 / st.N;
      s += '<g transform="translate(230,118) rotate(' + P.thb + ')">' +
        '<line x1="-230" y1="0" x2="230" y2="0" stroke="#8fa0c8" stroke-width="3"/>' +
        '<rect x="-34" y="-26" width="68" height="26" fill="#23304a" stroke="#e6ecff"/>' +
        '<circle cx="-20" cy="0" r="6" fill="#04060c" stroke="#e6ecff"/><circle cx="20" cy="0" r="6" fill="#04060c" stroke="#e6ecff"/>' +
        flecha(-40, -13, 10, -13, '#35d0ba', 'v') +
        flecha(0, 0, 0, -70, '#ffb454', 'N', 8, -4) +
        flecha(0, -14, -st.f * sc, -14, '#ff6b6b', 'f', -4, -8) +
        flecha(0, -20, st.Wpar * sc, -20, '#8fa0c8', 'W∥', 10, -6) +
        '</g>';
      s += '<text x="20" y="28" fill="#8fa0c8" font-size="12" font-family="var(--mono)">θb = ' + coma(P.thb, 0) + '° · el peso en bajada empuja hacia adelante</text>';
      return svgWrap(W, H, s);
    }
    if (ph === 'B') {
      sc = 70 / st.N;
      var th = P.thp * RAD, cs = Math.cos(th), sn = Math.sin(th);
      var Fc = st.Fc * sc, Wl = P.m1 * G * sc;
      s += '<g transform="translate(230,150) rotate(' + (-P.thp) + ')">' +
        '<line x1="-200" y1="0" x2="200" y2="0" stroke="#8fa0c8" stroke-width="3"/>' +
        '<rect x="-30" y="-30" width="60" height="28" fill="#23304a" stroke="#e6ecff"/>' +
        '<circle cx="-18" cy="0" r="6" fill="#04060c" stroke="#e6ecff"/><circle cx="18" cy="0" r="6" fill="#04060c" stroke="#e6ecff"/>' +
        flecha(0, -16, 0, -16 - 70, '#ffb454', 'N', 8, -4) +
        flecha(0, -22, -st.fneed * sc, -22, '#ff6b6b', 'f nec.', -6, -10) +
        flecha(0, -10, -Fc * cs, -10 + Fc * sn, '#35d0ba', 'm·v²/R', -6, 18) +
        flecha(0, -16, -Wl * sn, -16 + Wl * cs, '#8fa0c8', 'W', 8, 4) +
        '</g>';
      s += '<text x="20" y="28" fill="#8fa0c8" font-size="12" font-family="var(--mono)">θp = ' + coma(P.thp, 0) + '° · peralte hacia el centro (izquierda)</text>';
      s += '<text x="20" y="46" fill="' + (st.fneed > st.fmax ? '#ff6b6b' : '#35d0ba') + '" font-size="12" font-family="var(--mono)">f nec. / μs·N = ' + coma(st.fneed / st.fmax, 2) + '</text>';
      return svgWrap(W, H, s);
    }
    if (ph === 'C') {
      var kk = 110 / Math.max(R.vE, 1);
      s += '<line x1="30" y1="140" x2="430" y2="140" stroke="#8fa0c8" stroke-width="3"/><text x="34" y="134" fill="#8fa0c8" font-size="12" font-family="var(--mono)">defensa</text>';
      s += '<line x1="230" y1="140" x2="230" y2="210" stroke="#4a5a80" stroke-dasharray="4 4"/><text x="400" y="176" fill="#4a5a80" font-size="11" font-family="var(--mono)">normal n</text>';
      s += '<rect x="200" y="112" width="60" height="18" fill="#23304a" stroke="#ffb454"/>';
      s += '<rect x="200" y="212" width="60" height="26" fill="#23304a" stroke="#e6ecff"/>';
      s += flecha(230, 212, 230 + st.ut * kk, 212 - st.un * kk, '#8fa0c8', '');
      s += flecha(230, 212, 230 + st.ut * kk, 212 - st.v1n * kk, '#35d0ba', '');
      s += flecha(230, 112, 230, 112 - st.v2n * kk, '#ff6b6b', '');
      s += '<text x="20" y="28" fill="#8fa0c8" font-size="12" font-family="var(--mono)">J acumulado = ' + coma(st.Jf, 0) + ' N·s · β = ' + coma(P.beta, 0) + '° desde la normal</text>';
      s += '<text x="20" y="246" fill="#8fa0c8" font-size="11" font-family="var(--mono)">gris: u antes · verde: v₁ después (camión) · rojo: v₂ (objeto)</text>';
      return svgWrap(W, H, s);
    }
    // D: vista lateral. Giro alrededor de la rueda exterior (origen del marco rotado).
    var sc2 = 58, tilt = st.tilt || 0, xw = 110, yo = 200, e2 = P.e / 2, hs = P.h;
    s += '<line x1="30" y1="200" x2="440" y2="200" stroke="#8fa0c8" stroke-width="3"/>';
    s += '<rect x="250" y="200" width="190" height="' + Math.max(2, P.hesc * 100).toFixed(1) + '" fill="#4a5a80" opacity=".5"/>';
    s += '<g transform="translate(' + xw + ',' + yo + ') rotate(' + tilt.toFixed(1) + ')">' +
      '<rect x="0" y="' + (-hs * sc2).toFixed(1) + '" width="' + (P.e * sc2).toFixed(1) + '" height="' + (hs * sc2 * 0.25).toFixed(1) + '" fill="#23304a" stroke="#e6ecff"/>' +
      '<line x1="0" y1="0" x2="' + (P.e * sc2).toFixed(1) + '" y2="0" stroke="#e6ecff"/>' +
      '<circle cx="0" cy="0" r="4" fill="#ffd23f"/>' +
      '<circle cx="' + (e2 * sc2).toFixed(1) + '" cy="' + (-hs * sc2).toFixed(1) + '" r="3" fill="#e6ecff"/>' +
      flecha(e2 * sc2, -hs * sc2, e2 * sc2, -hs * sc2 + 60, '#ff6b6b', 'm₁g') +
      flecha(e2 * sc2, -hs * sc2, e2 * sc2 + 74, -hs * sc2, '#35d0ba', 'm·v²/R') +
      flecha(0, 0, 0, -66, '#ffb454', 'N_ext') +
      '</g>';
    s += '<text x="20" y="30" fill="#8fa0c8" font-size="12" font-family="var(--mono)">pivote ● rueda exterior · e/2 = ' + coma(e2, 2) + ' m · h = ' + coma(hs, 2) + ' m (CM ●)</text>';
    return svgWrap(W, H, s);
  }
  function svgWrap(W, H, inner) {
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="dcl-svg" role="img" aria-label="Diagrama de cuerpo libre">' + inner + '</svg>';
  }

  /* ---------- escena (cenital / picado) y camión ---------- */
  var ZON = { A: [60, 300], B: [300, 520], C: [520, 640], D: [640, 900] };
  function escenaSVG(F, I) {
    var x = 0, y = 150, rot = 0, tilt = 0, z = ZON[F.ph];
    x = z[0] + F.f * (z[1] - z[0]);
    var pic = S.cam === 'picado', K = 2.5;
    function yRoad(xx) {
      if (!pic) return 150;
      var base = 110;
      if (xx < 300) return base + (xx - 60) * K * Math.tan(P.thb * RAD);
      var yb = base + 240 * K * Math.tan(P.thb * RAD);
      if (xx >= 760) return yb + P.hesc * 200;
      return yb;
    }
    if (F.ph === 'C') rot = F.f * 9;
    if (F.ph === 'D') tilt = I.tilt;
    y = yRoad(x);
    var g = '';
    if (!pic) {
      g += '<rect x="40" y="128" width="260" height="44" fill="#1c2639"/><text x="60" y="118" fill="#8fa0c8" font-size="12" font-family="var(--mono)">A · pendiente ' + coma(P.thb, 0) + '°</text>';
      g += '<rect x="300" y="128" width="220" height="44" fill="#2a3450"/><text x="310" y="118" fill="#8fa0c8" font-size="12" font-family="var(--mono)">B · curva peraltada ' + coma(P.thp, 0) + '°</text>';
      g += '<rect x="520" y="128" width="120" height="44" fill="#1c2639"/><text x="524" y="118" fill="#8fa0c8" font-size="12" font-family="var(--mono)">C · berma</text>';
      g += '<rect x="640" y="128" width="260" height="44" fill="#1c2639"/><text x="650" y="118" fill="#8fa0c8" font-size="12" font-family="var(--mono)">D · peldaño</text>';
      g += '<rect x="760" y="172" width="8" height="' + Math.max(2, P.hesc * 60).toFixed(1) + '" fill="#ffd23f"/>';
      g += '<rect x="594" y="186" width="34" height="22" fill="#ffb454" opacity=".8"/><text x="590" y="222" fill="#ffb454" font-size="11" font-family="var(--mono)">m₂</text>';
    } else {
      var yb = 110 + 240 * K * Math.tan(P.thb * RAD);
      g += '<path d="M60 110 L300 ' + yb.toFixed(1) + ' L760 ' + yb.toFixed(1) + ' L760 ' + (yb + P.hesc * 200).toFixed(1) + ' L900 ' + (yb + P.hesc * 200).toFixed(1) + ' L900 ' + (yb + 60).toFixed(1) + '" fill="none" stroke="#8fa0c8" stroke-width="3"/>';
      g += '<text x="70" y="96" fill="#8fa0c8" font-size="11" font-family="var(--mono)">perfil ×' + K + ' vertical (esquema)</text>';
      g += '<rect x="594" y="' + (yb + 4).toFixed(1) + '" width="34" height="18" fill="#ffb454" opacity=".8"/>';
    }
    var t = '<g transform="translate(' + x.toFixed(1) + ',' + (y - 6).toFixed(1) + ') rotate(' + (pic ? (-P.thb * (x < 300 ? 1 : 0)) : rot).toFixed(1) + ')">' +
      '<g transform="rotate(' + tilt.toFixed(1) + ')"><rect x="-26" y="-12" width="52" height="18" rx="3" fill="#e6ecff"/>' +
      '<rect x="12" y="-18" width="14" height="10" fill="#35d0ba"/><circle cx="-16" cy="8" r="5" fill="#04060c" stroke="#e6ecff"/><circle cx="14" cy="8" r="5" fill="#04060c" stroke="#e6ecff"/></g></g>';
    return '<svg viewBox="0 0 960 300" class="escena-svg" role="img" aria-label="Escena de la 5 Sur, vista ' + (pic ? 'de picado' : 'cenital') + '">' +
      (pic ? '' : '<rect x="0" y="0" width="960" height="300" fill="none"/>') + g + t +
      '<text x="20" y="284" fill="#8fa0c8" font-size="12" font-family="var(--mono)">' + (pic ? 'Vista de picado · perfil con zonas A→D' : 'Vista cenital · zonas A→D sobre la 5 Sur') + '</text></svg>';
  }

  /* ---------- construcción del DOM ---------- */
  function build() {
    var h = '';
    h += '<header class="carpeta-tapa"><div class="tapa-izq"><p class="marca-menor">' + ico('sello', 'ico-sello') + ' Unidad de Reconstrucción del Complejo de Newton</p>' +
      '<h1 class="titulo-caso">Caso 10 · La evasión de la 5 Sur</h1>' +
      '<p class="subtitulo">Cadena de cuatro etapas: frenada en pendiente → derrape en curva → choque con la berma → volcamiento sobre el peldaño</p></div>' +
      '<div class="tapa-der"><div class="stamp stamp-giro">CONFIDENCIAL</div><div class="ficha-codigo"><span>EXPEDIENTE</span><strong id="nro-exp">N.º 2026-010</strong><span id="gen-exp"></span></div></div></header>';

    h += '<section class="hoja" id="sec-exp" aria-labelledby="h-exp"><div class="hoja-cabecera"><h2 id="h-exp">' + ico('libro') + ' 1 · Expediente abierto</h2><span class="stamp stamp-chico">RECEPCIÓN 07:12</span></div>' +
      '<div class="ficha"><p class="narrativa">Madrugada de un viernes. Un camión de carga sube la 5 Sur con su remolque bien cerrado. En la pendiente la cuadrilla encontró dos marcas de frenada paralelas, después una curva peraltada y, al final, una huella quebrada contra el peldaño de la berma. Nadie vio nada. Queda lo que la ruta recuerda: marcas, restos y la altura de un peldaño. Hay que reconstruir la cadena completa.</p>' +
      '<p class="objetivo"><strong>Consigna.</strong> Mida con las herramientas de la carpeta: cinta, transportador, red de restos y plomada. Con esas lecturas, resuelva las etapas A a D en orden. Cada etapa se enciende cuando la anterior queda resuelta.</p>' +
      '<dl class="ficha-datos" id="ficha-datos"></dl></div></section>';

    h += '<section class="hoja" id="sec-escena" aria-labelledby="h-esc"><div class="hoja-cabecera"><h2 id="h-esc">' + ico('cam') + ' 2 · Escena y barril de tiempo</h2>' +
      '<div class="camaras" role="group" aria-label="Cámara"><button type="button" data-cam="cenital" aria-pressed="true">Cenital</button><button type="button" data-cam="picado" aria-pressed="false">Picado</button></div></div>' +
      '<div class="escena" id="escena"></div>' +
      '<div class="barril"><label for="barril">' + ico('reloj') + ' Barril de tiempo</label><input id="barril" type="range" min="0" max="1000" value="100" step="1"><output id="barril-out"></output></div>' +
      '<div class="lect-barril" id="lect-barril"></div>' +
      '<div class="dcl-panel" id="dcl-panel"><h3 id="dcl-tit"></h3><div id="dcl-svg"></div><div class="sensores" id="sensores"></div><p class="teoria" id="teoria"></p></div>' +
      '</section>';

    h += '<section class="hoja" id="sec-medidores" aria-labelledby="h-med"><div class="hoja-cabecera"><h2 id="h-med">' + ico('check') + ' Medidores encadenados</h2></div><div class="medidores" id="medidores"></div></section>';

    h += '<section class="hoja" id="sec-dilig" aria-labelledby="h-dil"><div class="hoja-cabecera"><h2 id="h-dil">' + ico('cinta') + ' 3 · Diligencias</h2><span class="stamp stamp-chico">LECTURAS DE CAMPO</span></div><div class="dilig" id="dilig"></div><div class="remesura" id="remesura" aria-live="polite"></div></section>';

    h += '<section class="hoja" id="sec-etapas" aria-labelledby="h-eta"><div class="hoja-cabecera"><h2 id="h-eta">' + ico('alerta') + ' 4 · Informe encadenado (a–d)</h2></div><div class="etapas" id="etapas"></div></section>';

    h += '<section class="hoja" id="sec-e" aria-labelledby="h-e"><div class="hoja-cabecera"><h2 id="h-e">' + ico('libro') + ' 5 · Parte e · causa raíz y contrafáctico</h2></div>' +
      '<div class="parte-e" id="parte-e"></div>' +
      '<div class="cf"><h3>Contrafáctico en vivo</h3><label for="cf-dt">Frenada Δt antes (s): <output id="cf-dt-out"></output></label>' +
      '<input id="cf-dt" type="range" min="0" max="1.5" step="0.1" value="0.8"><div id="cf-tabla"></div></div></section>';

    h += '<section class="hoja" id="sec-ver" aria-labelledby="h-ver"><div class="hoja-cabecera"><h2 id="h-ver">' + ico('sello') + ' 6 · Veredicto</h2></div><div id="veredicto"></div></section>';

    h += '<section class="hoja" id="sec-err" aria-labelledby="h-err"><div class="hoja-cabecera"><h2 id="h-err">' + ico('error') + ' Errores típicos y su porqué</h2></div><div class="errores" id="errores"></div></section>';

    $('caso10-root').innerHTML = h;
    buildFicha(); buildDilig(); buildEtapas(); buildParteE(); buildErrores();
  }

  function buildFicha() {
    var m1t = coma(P.m1 / 1000, 1), car = coma(P.carga / 1000, 1);
    $('ficha-datos').innerHTML =
      '<div><dt>Lugar</dt><dd>5 Sur · pendiente, curva peraltada y berma</dd></div>' +
      '<div><dt>Masa del camión m₁ (ficha)</dt><dd>' + m1t + ' t (incluye carga de ' + car + ' t)</dd></div>' +
      '<div><dt>Vía e (ficha del eje)</dt><dd>' + coma(P.e, 2) + ' m</dd></div>' +
      '<div><dt>Tiempo de frenada t (tacógrafo)</dt><dd>' + coma(P.t, 1) + ' s</dd></div>' +
      '<div><dt>Roce cinético μk / roce estático μs (laboratorio)</dt><dd>' + coma(P.muk, 2) + ' / ' + coma(P.mus, 2) + '</dd></div>' +
      '<div><dt>Coeficiente de restitución e (ensayo de la defensa)</dt><dd>' + coma(M.ER, 2) + '</dd></div>' +
      '<div><dt>g</dt><dd>9,8 m/s²</dd></div>';
    $('nro-exp').textContent = 'N.º 2026-010 · ' + S.seed;
    $('gen-exp').textContent = 'generación ' + S.gen + ' · semilla ' + S.seed;
  }

  function buildDilig() {
    var grupos = ['cinta', 'transp', 'red', 'plomada'], h = '';
    grupos.forEach(function (g) {
      var info = HERR[g];
      var rows = LECT.filter(function (r) { return r.herr === g; });
      h += '<article class="instr" data-herr="' + g + '"><h3>' + ico(info.ico) + ' ' + info.nom + '</h3><p class="instr-txt">' + info.txt + '</p>';
      rows.forEach(function (r) {
        h += '<div class="lectura" data-row="' + r.k + '"><label for="L-' + r.k + '">' + r.nom + '</label>' +
          '<div class="lect-ctl"><input id="L-' + r.k + '" type="range" min="' + r.min + '" max="' + r.max + '" step="' + r.step + '" value="' + r.def + '" data-read="' + r.k + '">' +
          '<output id="V-' + r.k + '" class="lect-val"></output><span class="estado" id="E-' + r.k + '"></span></div>' +
          '<svg class="escala" id="S-' + r.k + '" viewBox="0 0 220 26" aria-hidden="true"></svg></div>';
      });
      h += '</article>';
    });
    $('dilig').innerHTML = h;
  }

  function buildEtapas() {
    var h = '';
    ['A', 'B', 'C', 'D'].forEach(function (et) {
      var E = ETAPA[et];
      h += '<article class="etapa" id="et-' + et + '" data-et="' + et + '">' +
        '<header><h3>' + ico(E.ico) + ' Etapa ' + et + ' · ' + E.titulo + '</h3><span class="estado-et" id="est-' + et + '"></span></header>' +
        '<details class="modelo" open><summary>Ley aplicada y supuestos</summary><p><strong>Ley:</strong> ' + E.ley + '</p><p><strong>Supuestos:</strong> ' + E.sup + '</p></details>' +
        '<div class="campos">';
      CAMPOS[et].forEach(function (c) {
        if (c.tipo === 'bool') {
          h += '<label class="campo">' + c.nom + ' <select data-ans="' + c.k + '" data-et="' + et + '"><option value="">—</option><option value="si">Sí</option><option value="no">No</option></select></label>';
        } else {
          h += '<label class="campo">' + c.nom + ' <span class="unidad">' + c.u + '</span> <input type="text" inputmode="decimal" data-ans="' + c.k + '" data-et="' + et + '" autocomplete="off"></label>';
        }
      });
      h += '</div><div class="acciones"><button type="button" class="btn" data-check="' + et + '">Comprobar etapa ' + et + '</button>' +
        '<button type="button" class="btn ghost" data-ver="' + et + '">' + ico('flecha') + ' Ver DCL de la etapa</button>' +
        '<button type="button" class="btn ghost" data-pista="' + et + '">' + ico('pista') + ' Pista <span id="pn-' + et + '">0</span>/4</button></div>' +
        '<div class="pistas" id="pistas-' + et + '"></div><div class="fb" id="fb-' + et + '" aria-live="polite"></div></article>';
    });
    $('etapas').innerHTML = h;
  }

  function buildParteE() {
    var c = CAMPOS.E;
    var opts = Object.keys(CAUSAS).map(function (k) { return '<option value="' + k + '">' + CAUSAS[k] + '</option>'; }).join('');
    $('parte-e').innerHTML = '<article class="etapa" id="et-E" data-et="E"><header><h3>' + ico('libro') + ' Parte e · causa raíz y contrafáctico</h3><span class="estado-et" id="est-E"></span></header>' +
      '<div class="campos"><label class="campo">' + c[0].nom + ' <select data-ans="causa" data-et="E"><option value="">—</option>' + opts + '</select></label>' +
      '<label class="campo">' + c[1].nom + ' <select data-ans="cf" data-et="E"><option value="">—</option><option value="si">Sí</option><option value="no">No</option></select></label></div>' +
      '<div class="acciones"><button type="button" class="btn" data-check="E">Comprobar parte e</button><button type="button" class="btn ghost" data-pista="E">' + ico('pista') + ' Pista <span id="pn-E">0</span>/4</button></div>' +
      '<div class="pistas" id="pistas-E"></div><div class="fb" id="fb-E" aria-live="polite"></div></article>';
  }

  function buildErrores() {
    var h = '';
    ERR.forEach(function (e) {
      h += '<article class="error-card" data-err="' + e.id + '"><header>' + ico('error') + ' <strong>' + e.id + ' · ' + esc(e.nom) + '</strong> <span class="det" id="det-' + e.id + '"></span></header><p>' + esc(e.porque) + '</p></article>';
    });
    $('errores').innerHTML = h;
  }

  /* ---------- actualización (texto y gráficos según estado) ---------- */
  function update() {
    var I = instante(S.p), F = fase(S.p);
    $('barril').value = Math.round(S.p * 1000);
    $('barril-out').textContent = 'Etapa ' + F.ph + ' · ' + coma(S.p * 100, 0) + ' % del recorrido';
    $('escena').innerHTML = escenaSVG(F, I);
    var lb = 'Etapa ' + F.ph + ' · v = ' + coma(I.v, 2) + ' m/s (' + coma(I.v * 3.6, 1) + ' km/h)';
    if (F.ph === 'A') lb += ' · τ = ' + coma(I.tau, 2) + ' s · recorrido ' + coma(I.s, 1) + ' m';
    if (F.ph === 'C') lb += ' · impulso acumulado J = ' + coma(I.Jf, 0) + ' N·s';
    $('lect-barril').innerHTML = ico('reloj') + ' ' + lb;
    $('barril-out').textContent = 'Etapa ' + F.ph + ' · ' + coma(S.p * 100, 0) + ' % del recorrido';

    $('dcl-tit').textContent = 'DCL vivo · etapa ' + F.ph + ' · ' + ETAPA[F.ph].titulo;
    $('dcl-svg').innerHTML = dclSVG(F.ph, I);
    $('sensores').innerHTML = sensoresHTML(I);
    $('teoria').innerHTML = '<strong>Modelo:</strong> ' + ETAPA[F.ph].ley;

    LECT.forEach(function (r) {
      var v = S.L[r.k], vo = document.getElementById('V-' + r.k);
      if (vo) vo.textContent = coma(v, r.dec) + ' ' + r.u;
      var est = document.getElementById('E-' + r.k);
      if (est) {
        var dev = Math.abs(v - oficial(r.k)) > r.tol + 1e-9;
        est.innerHTML = !S.reg[r.k] ? '<span class="pend">Sin registrar</span>' : (dev ? '<span class="desv">' + ico('alerta') + ' fuera de tolerancia</span>' : '<span class="ok">' + ico('check') + ' registrada</span>');
      }
      var sv = document.getElementById('S-' + r.k);
      if (sv) sv.innerHTML = escalaSVG(r, v);
    });

    var med = ['A', 'B', 'C', 'D'], html = '';
    med.forEach(function (et, idx) {
      var lit = !!S.done[et], bl = bloqueada(et);
      var val = lit ? valorEtapa(et) : '—';
      html += '<div class="medidor ' + (lit ? 'lit' : (bl ? 'bloq' : 'activo')) + '"><span class="med-et">' + et + '</span>' +
        '<span class="med-nom">' + ETAPA[et].titulo + '</span><span class="med-val">' + (lit ? val : (bl ? ico('lock') : '—')) + '</span></div>';
    });
    $('medidores').innerHTML = html;

    med.forEach(function (et) {
      var art = document.getElementById('et-' + et); if (!art) return;
      art.classList.toggle('bloq', bloqueada(et));
      art.classList.toggle('resuelta', !!S.done[et]);
      var est = document.getElementById('est-' + et);
      est.innerHTML = S.done[et] ? ico('check') + ' resuelta' : (bloqueada(et) ? ico('lock') + ' bloqueada' : 'abierta');
    });
    var eE = document.getElementById('et-E'); eE.classList.toggle('bloq', bloqueada('E')); eE.classList.toggle('resuelta', !!S.done.E);
    $('est-E').innerHTML = S.done.E ? ico('check') + ' resuelta' : (bloqueada('E') ? ico('lock') + ' bloqueada' : 'abierta');

    $('remesura').innerHTML = remesuraHTML();
    cargarCF();
    pintarVeredicto();
    pintarErrores();
  }

  function valorEtapa(et) {
    if (et === 'A') return coma(parse(S.ans.v0), 2) + ' / ' + coma(parse(S.ans.vE), 2) + ' m/s';
    if (et === 'B') return coma(parse(S.ans.vder), 2) + ' m/s · derrapa';
    if (et === 'C') return coma(parse(S.ans.vpost), 2) + ' m/s · ψ ' + coma(parse(S.ans.psi), 1) + '°';
    return 'vuelca';
  }

  function escalaSVG(r, v) {
    var f = (v - r.min) / (r.max - r.min), x = 10 + f * 200;
    var off = oficial(r.k), fo = (off - r.min) / (r.max - r.min), xo = 10 + fo * 200;
    return '<line x1="10" y1="13" x2="210" y2="13" stroke="#4a5a80" stroke-width="2"/>' +
      '<rect x="' + (10 + (fo - r.tol / (r.max - r.min)) * 200).toFixed(1) + '" y="8" width="' + (2 * r.tol / (r.max - r.min) * 200).toFixed(1) + '" height="10" fill="rgba(53,208,186,.25)"/>' +
      '<circle cx="' + x.toFixed(1) + '" cy="13" r="6" fill="#ffb454"/>';
  }

  function sensoresHTML(I) {
    var s = [];
    if (I.ph === 'A') {
      s.push(['N', I.N, 'N']); s.push(['f = μk·N', I.f, 'N']); s.push(['W∥ = m·g·sen θb', I.Wpar, 'N']); s.push(['f − W∥ = m·a', I.Fnet, 'N']);
      s.push(['a = (f − W∥)/m', (I.Fnet / P.m1), 'm/s²']);
    } else if (I.ph === 'B') {
      s.push(['N', I.N, 'N']); s.push(['f necesario', I.fneed, 'N']); s.push(['μs·N (máximo)', I.fmax, 'N']);
      s.push(['m·v²/R (centrípeta)', I.Fc, 'N']); s.push(['cociente necesario/máximo', I.fneed / I.fmax, '']);
    } else if (I.ph === 'C') {
      s.push(['J acumulado', I.Jf, 'N·s']); s.push(['v₁n (truck, normal)', I.v1n, 'm/s']); s.push(['v₂n (objeto, normal)', I.v2n, 'm/s']); s.push(['u_t (tangencial, se conserva)', I.ut, 'm/s']);
    } else {
      s.push(['τ peso (respecto a rueda ext.)', I.tau_W, 'N·m']); s.push(['τ pseudofuerza', I.tau_C, 'N·m']); s.push(['inclinación efectiva tan θe', R.te, '']);
    }
    return '<dl>' + s.map(function (x) { return '<div class="sens"><dt>' + x[0] + '</dt><dd>' + (x[2] === '' ? coma(x[1], 2) : coma(x[1], x[2] === 'm/s' || x[2] === 'm/s²' ? 2 : 0) + ' ' + x[2]) + '</dd></div>'; }).join('') + '</dl>';
  }

  function remesuraHTML() {
    var desv = LECT.filter(function (r) { return S.reg[r.k] && Math.abs(S.L[r.k] - oficial(r.k)) > r.tol + 1e-9; });
    if (!desv.length) return '';
    var R2 = calcLect();
    var h = '<h3>' + ico('alerta') + ' Remesura · lecturas fuera de tolerancia</h3><ul>';
    desv.forEach(function (r) {
      var d = S.L[r.k] - oficial(r.k);
      h += '<li><strong>' + r.nom + '</strong>: registrada ' + coma(S.L[r.k], r.dec) + ' ' + r.u + ', oficial ' + coma(oficial(r.k), r.dec) + ' ' + r.u + ' (desviación ' + (d > 0 ? '+' : '') + coma(d, r.dec) + ' ' + r.u + '). Efecto: ' + r.efecto + '</li>';
    });
    h += '</ul><p>Propagación en la cadena (oficial → con lecturas registradas):</p><table class="prop"><thead><tr><th>Magnitud</th><th>Oficial</th><th>Con lecturas</th><th>Diferencia</th></tr></thead><tbody>';
    [['v₀', R.v0, R2.v0, 'm/s'], ['v_E', R.vE, R2.vE, 'm/s'], ['v_der', R.vder, R2.vder, 'm/s'], ['v_post', R.vpost, R2.vpost, 'm/s'], ['v_vuelco (peldaño)', R.vtipStep, R2.vtipStep, 'm/s']].forEach(function (x) {
      h += '<tr><td>' + x[0] + '</td><td>' + coma(x[1], 2) + ' ' + x[3] + '</td><td>' + coma(x[2], 2) + ' ' + x[3] + '</td><td>' + (x[2] - x[1] >= 0 ? '+' : '') + coma(x[2] - x[1], 2) + '</td></tr>';
    });
    h += '</tbody></table>';
    if (R2.derrapa !== R.derrapa) h += '<p class="desv">Con esas lecturas cambia el veredicto de derrape.</p>';
    if (R2.vuelco !== R.vuelco) h += '<p class="desv">Con esas lecturas cambia el veredicto de vuelco.</p>';
    h += '<p>Corrija la lectura desviada en su diligencia; el informe se evalúa contra el peritaje oficial.</p>';
    return h;
  }

  function pintarPistas(et) {
    var n = S.hint[et], el = $('pistas-' + et), h = '';
    var L = pistaNiveles(et);
    for (var i = 0; i < n && i < 4; i++) {
      h += '<div class="pista"><span class="pista-n">Nivel ' + (i + 1) + ' · ' + L[i].t + '</span><div>' + L[i].h + '</div></div>';
    }
    el.innerHTML = h;
    $('pn-' + et).textContent = n;
  }

  function pistaNiveles(et) {
    var f = function (x, d) { return coma(x, d === undefined ? 2 : d); };
    if (et === 'A') {
      var A1 = P.muk * G * Math.cos(P.thb * RAD), A2 = G * Math.sin(P.thb * RAD);
      return [
        { t: 'DCL', h: 'Sobre el camión en la pendiente actúan el peso W = m₁·g, la normal N = m₁·g·cos θb y el roce cinético f = μk·N, opuesto al movimiento. La componente W∥ = m₁·g·sen θb apunta en el sentido del movimiento: <strong>resta frenado</strong>. Vea el DCL de la etapa A.' },
        { t: 'ecuaciones', h: 'a = μk·g·cos θb − g·sen θb &nbsp;·&nbsp; v₀ = d/t + ½·a·t &nbsp;·&nbsp; v_E = v₀ − a·t' },
        { t: 'despeje', h: 'a = ' + f(P.muk) + ' · 9,8 · cos ' + f(P.thb, 0) + '° − 9,8 · sen ' + f(P.thb, 0) + '° = ' + f(A1) + ' − ' + f(A2) + ' = <strong>' + f(R.a) + ' m/s²</strong><br>v₀ = ' + f(P.d, 1) + '/' + f(P.t, 1) + ' + ½·' + f(R.a) + '·' + f(P.t, 1) + ' = ' + f(P.d / P.t) + ' + ' + f(0.5 * R.a * P.t) + ' <br>v_E = v₀ − a·t = ' + f(R.v0) + ' − ' + f(R.a) + '·' + f(P.t, 1) + ' = ' + f(R.vE) + ' m/s' },
        { t: 'resultado', h: 'v₀ = <strong>' + f(R.v0) + ' m/s</strong> · v_E = <strong>' + f(R.vE) + ' m/s</strong>. Con las lecturas oficiales, la rapidez de entrada a la curva es ' + f(R.vE) + ' m/s.' }
      ];
    }
    if (et === 'B') {
      var tp = Math.tan(P.thp * RAD);
      return [
        { t: 'DCL', h: 'En la curva, la centrípeta m·v²/R apunta al centro. La normal N tiene componente hacia el centro por el peralte. El roce estático f puede llegar hasta μs·N. El derrape ocurre cuando el roce necesario supera ese máximo. Vea el DCL de la etapa B.' },
        { t: 'ecuaciones', h: 'v_der² = g·R·(μs + tan θp) / (1 − μs·tan θp) &nbsp;·&nbsp; derrapa si v_E &gt; v_der' },
        { t: 'despeje', h: 'tan θp = tan ' + f(P.thp, 0) + '° = ' + f(tp, 3) + ' <br>numerador = ' + f(P.mus) + ' + ' + f(tp, 3) + ' = ' + f(P.mus + tp, 3) + ' <br>denominador = 1 − ' + f(P.mus) + '·' + f(tp, 3) + ' = ' + f(1 - P.mus * tp, 3) + '<br>v_der = √(9,8·' + f(P.R, 0) + '·' + f(P.mus + tp, 3) + ' / ' + f(1 - P.mus * tp, 3) + ') = <strong>' + f(R.vder) + ' m/s</strong>' },
        { t: 'resultado', h: 'v_der = <strong>' + f(R.vder) + ' m/s</strong>. Como v_E = ' + f(R.vE) + ' &gt; ' + f(R.vder) + ', <strong>sí derrapa</strong> (margen ' + f(R.margenB) + ' m/s).' }
      ];
    }
    if (et === 'C') {
      return [
        { t: 'DCL', h: 'Momentum por componentes: la normal n es perpendicular a la defensa, la tangente t es paralela. En t no hay impulso: u_t se conserva. En n, m₁·u_n = m₁·v₁n + m₂·v₂n, con restitución v₂n − v₁n = e·u_n y e = 0,40. Vea el DCL de la etapa C.' },
        { t: 'ecuaciones', h: 'u_n = v_E·cos β &nbsp;·&nbsp; u_t = v_E·sen β &nbsp;·&nbsp; v₁n = (m₁ − e·m₂)/(m₁ + m₂) · u_n &nbsp;·&nbsp; v_post = √(u_t² + v₁n²) &nbsp;·&nbsp; ψ = arctan(u_t / v₁n)' },
        { t: 'despeje', h: 'u_n = ' + f(R.vE) + '·cos ' + f(P.beta, 0) + '° = ' + f(R.c.un) + ' · u_t = ' + f(R.vE) + '·sen ' + f(P.beta, 0) + '° = ' + f(R.c.ut) + '<br>v₁n = (' + f(P.m1, 0) + ' − 0,40·' + f(P.m2, 0) + ')/(' + f(P.m1 + P.m2, 0) + ') · ' + f(R.c.un) + ' = ' + f(R.c.v1n) + '<br>v_post = √(' + f(R.c.ut) + '² + ' + f(R.c.v1n) + '²) = ' + f(R.vpost) + ' m/s' },
        { t: 'resultado', h: 'v_post = <strong>' + f(R.vpost) + ' m/s</strong> · ψ = <strong>' + f(R.psi, 1) + '°</strong>, desviado ' + f(R.dpsi, 1) + '° de β. La energía cinética no se conserva: el choque es parcialmente plástico.' }
      ];
    }
    if (et === 'D') {
      return [
        { t: 'DCL', h: 'El camión vuelca si el torque de la pseudofuerza m·v²/R respecto de la rueda exterior supera al torque del peso. El brazo del peso es e/2 y la altura es h. El peldaño baja la rueda exterior: tan θe = tan θp − h_esc/e. Vea el DCL de la etapa D.' },
        { t: 'ecuaciones', h: 'v_vuelco² = g·R·(e/2 + h·tan θe) / (h − (e/2)·tan θe) &nbsp;·&nbsp; vuelca si v_post &gt; v_vuelco' },
        { t: 'despeje', h: 'tan θe = ' + f(P.thp, 0) + '° … ' + f(Math.tan(P.thp * RAD), 3) + ' − ' + f(P.hesc) + '/' + f(P.e) + ' = ' + f(R.te, 3) + '<br>v_vuelco = √(9,8·' + f(P.R, 0) + '·(' + f(P.e / 2) + ' + ' + f(P.h) + '·' + f(R.te, 3) + ') / (' + f(P.h) + ' − ' + f(P.e / 2) + '·' + f(R.te, 3) + ')) = <strong>' + f(R.vtipStep) + ' m/s</strong>' },
        { t: 'resultado', h: R.vuelco ? 'v_post = ' + f(R.vpost) + ' &gt; ' + f(R.vtipStep) + ' · <strong>sí vuelca</strong>.' : 'v_post = ' + f(R.vpost) + ' &lt; ' + f(R.vtipStep) + ' · <strong>no vuelca</strong>.' }
      ];
    }
    return [
      { t: 'DCL', h: 'La causa raíz es el eslabón que cambia el desenlace al alterarlo. Pruebe el contrafáctico: frenar Δt antes, con la misma deceleración, reduce v_E² en 2·a·v₀·Δt.' },
      { t: 'ecuaciones', h: 'v_E′² = v_E² − 2·a·v₀·Δt &nbsp;·&nbsp; si derrapa′ → v_post′ (choque) → vuelco′ si v_post′ &gt; v_vuelco' },
      { t: 'despeje', h: 'v_E′ = √(' + f(R.vE) + '² − 2·' + f(R.a) + '·' + f(R.v0) + '·' + f(DT, 1) + ') = <strong>' + f(R.vEcf) + ' m/s</strong>' },
      { t: 'resultado', h: 'Con frenada ' + f(DT, 1) + ' s antes: ' + (R.vuelcoCF ? '<strong>sí habría vuelcado</strong>' : '<strong>no habría vuelcado</strong>') + '. Causa raíz: ' + CAUSAS[causaOf(R)] + '.' }
    ];
  }

  /* ---------- comprobación ---------- */
  function okNum(k, x) {
    if (k === 'v0') return Math.abs(x - R.v0) <= Math.max(0.15, 0.015 * R.v0);
    if (k === 'vE') return Math.abs(x - R.vE) <= Math.max(0.15, 0.015 * R.vE);
    if (k === 'vder') return Math.abs(x - R.vder) <= Math.max(0.15, 0.015 * R.vder);
    if (k === 'vpost') return Math.abs(x - R.vpost) <= Math.max(0.15, 0.015 * R.vpost);
    if (k === 'psi') return Math.abs(x - R.psi) <= 1.0;
    return false;
  }
  function refVal(k) { return { v0: R.v0, vE: R.vE, vder: R.vder, vpost: R.vpost, psi: R.psi }[k]; }
  function fieldOk(et, k) {
    var v = S.ans[k];
    if (k === 'derr') return v === (R.derrapa ? 'si' : 'no');
    if (k === 'vuelco') return v === (R.vuelco ? 'si' : 'no');
    if (k === 'cf') return v === (R.vuelcoCF ? 'si' : 'no');
    if (k === 'causa') return v === causaOf(R);
    return okNum(k, parse(v));
  }
  function matchErr(et, k) {
    var v = S.ans[k], out = [];
    ERR.forEach(function (e) {
      if (e.et !== et || e.k !== k) return;
      if (e.c !== undefined) { if (v === e.c) out.push(e); return; }
      if (e.b !== undefined) { var w = e.b(P, R); var off = (k === 'vuelco') ? R.vuelco : (R.vuelcoCF); if (!(k === 'cf' || k === 'vuelco')) return; if (((v === 'si') === w) && w !== off) out.push(e); return; }
      var wn = e.v(P, R), x = parse(v);
      if (Math.abs(x - wn) <= Math.max(0.1, 0.02 * Math.abs(wn))) out.push(e);
    });
    return out;
  }
  function comprobar(et) {
    var campos = CAMPOS[et], vacios = campos.filter(function (c) { return !S.ans[c.k]; });
    var msg = $('fb-' + et);
    if (vacios.length) { msg.innerHTML = '<p class="fb-warn">Complete todos los campos de la etapa ' + et + '.</p>'; return; }
    var malos = campos.filter(function (c) { return !fieldOk(et, c.k); });
    if (!malos.length) {
      S.done[et] = true;
      var sig = { A: 'B', B: 'C', C: 'D', D: 'E' }[et];
      msg.innerHTML = '<p class="fb-ok">' + ico('check') + ' Etapa ' + et + ' resuelta.' + (sig ? ' Se enciende el medidor ' + sig + ' cuando estén registradas sus lecturas.' : ' La cadena está completa: revise el veredicto.') + '</p>';
      update();
      return;
    }
    var h = '<p class="fb-err">' + ico('alerta') + ' Revisar: ' + malos.map(function (c) { return c.nom.split(' · ')[0]; }).join(', ') + '.</p>';
    malos.forEach(function (c) {
      var m = matchErr(et, c.k);
      m.forEach(function (e) { S.detectados[e.id] = true; h += '<div class="error-hit"><strong>Error típico ' + e.id + ': ' + esc(e.nom) + '.</strong> ' + esc(e.porque) + '</div>'; });
    });
    var rem = remesuraHTML();
    if (rem) h += '<div class="rem-in">' + rem + '</div>';
    if (h.indexOf('error-hit') < 0 && !rem) h += '<p>Revise la pista de ecuaciones y el despeje de esta etapa (botón Pista).</p>';
    msg.innerHTML = h;
    update();
  }

  function comprobarE() {
    var vacios = CAMPOS.E.filter(function (c) { return !S.ans[c.k]; });
    var msg = $('fb-E');
    if (vacios.length) { msg.innerHTML = '<p class="fb-warn">Complete la causa y el contrafáctico.</p>'; return; }
    var malos = CAMPOS.E.filter(function (c) { return !fieldOk('E', c.k); });
    if (!malos.length) { S.done.E = true; msg.innerHTML = '<p class="fb-ok">' + ico('check') + ' Parte e resuelta.</p>'; update(); return; }
    var h = '<p class="fb-err">' + ico('alerta') + ' Revisar la parte e.</p>';
    malos.forEach(function (c) { matchErr('E', c.k).forEach(function (e) { S.detectados[e.id] = true; h += '<div class="error-hit"><strong>Error típico ' + e.id + ': ' + esc(e.nom) + '.</strong> ' + esc(e.porque) + '</div>'; }); });
    msg.innerHTML = h; update();
  }

  /* ---------- contrafáctico, veredicto y errores ---------- */
  function cargarCF() {
    var dt = S.dtcf, C = M.calc(P, dt);
    $('cf-dt-out').textContent = coma(dt, 1) + ' s';
    var pv = function (x) { return x === null ? '—' : coma(x, 2) + ' m/s'; };
    var fil = [
      ['Entrada a la curva v_E', coma(R.vE, 2) + ' m/s', coma(C.vEcf, 2) + ' m/s', C.vEcf < R.vE ? 'menor' : '—'],
      ['¿Derrapa en la curva?', R.derrapa ? 'sí' : 'no', C.derrapaCF ? 'sí' : 'no', ''],
      ['Rapidez post-choque', coma(R.vpost, 2) + ' m/s', C.derrapaCF ? coma(C.vpostCF || C.cf.vpost, 2) + ' m/s' : '— (no derrapa)', ''],
      ['Umbral de vuelco en el peldaño', coma(R.vtipStep, 2) + ' m/s', coma(R.vtipStep, 2) + ' m/s', ''],
      ['¿Vuelca?', R.vuelco ? 'sí' : 'no', C.vuelcoCF ? 'sí' : 'no', C.vuelcoCF === R.vuelco ? 'sin cambio' : 'cambia']
    ];
    var h = '<table class="cf-tab"><thead><tr><th>Etapa / magnitud</th><th>Real</th><th>Con Δt = ' + coma(dt, 1) + ' s</th><th>Efecto</th></tr></thead><tbody>';
    fil.forEach(function (r) { h += '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + r[3] + '</td></tr>'; });
    $('cf-tabla').innerHTML = h + '</tbody></table>';
  }

  function pintarVeredicto() {
    var todas = ['A', 'B', 'C', 'D', 'E'].every(function (x) { return S.done[x]; });
    var items = [['a', 'A', 'v₀ y v_E'], ['b', 'B', 'v_der y derrape'], ['c', 'C', 'v_post y ψ'], ['d', 'D', 'vuelco'], ['e', 'E', 'causa raíz y contrafáctico']];
    var h = '<ul class="veredicto-lista">';
    items.forEach(function (it) { h += '<li>' + (S.done[it[1]] ? ico('check') + ' ' : ico('lock') + ' ') + '<strong>' + it[0] + ')</strong> ' + it[2] + '</li>'; });
    h += '</ul>';
    h += '<div class="veredicto-acc"><button type="button" class="btn" id="btn-firmar"' + (todas ? '' : ' disabled') + '>' + ico('sello') + ' Firmar informe</button> <button type="button" class="btn ghost" id="btn-reabrir">Reabrir · generación ' + (S.gen + 1) + '</button></div>';
    if (S.sello) {
      h += '<div class="sello-final"><div class="stamp stamp-giro">FIRMADO</div><p>Informe firmado. Veredicto: ' + (R.vuelco ? 'vuelco sobre el peldaño' : 'sin vuelco') + '. Causa raíz: ' + CAUSAS[causaOf(R)] + '.</p></div>';
    }
    $('veredicto').innerHTML = h;
  }

  function pintarErrores() {
    ERR.forEach(function (e) {
      var el = document.getElementById('det-' + e.id);
      if (el) el.textContent = S.detectados[e.id] ? 'detectado en su informe' : '';
    });
  }

  /* ---------- eventos ---------- */
  function onInput(ev) {
    var t = ev.target;
    if (t.id === 'barril') { S.p = Number(t.value) / 1000; update(); return; }
    if (t.id === 'cf-dt') { S.dtcf = Number(t.value); cargarCF(); return; }
    if (t.hasAttribute && t.hasAttribute('data-read')) {
      var k = t.getAttribute('data-read'); S.L[k] = Number(t.value); S.reg[k] = true; update(); return;
    }
    if (t.hasAttribute && t.hasAttribute('data-ans')) { S.ans[t.getAttribute('data-ans')] = t.value.trim(); }
  }
  function onClick(ev) {
    var t = ev.target.closest('button'); if (!t) return;
    if (t.hasAttribute('data-cam')) {
      S.cam = t.getAttribute('data-cam');
      document.querySelectorAll('[data-cam]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); });
      update(); return;
    }
    if (t.hasAttribute('data-check')) { var et = t.getAttribute('data-check'); if (et === 'E') comprobarE(); else comprobar(et); return; }
    if (t.hasAttribute('data-ver')) { var e2 = t.getAttribute('data-ver'); S.p = ETAPA[e2].ini + 0.12; $('barril').value = Math.round(S.p * 1000); update(); $('sec-escena').scrollIntoView({ block: 'start' }); return; }
    if (t.hasAttribute('data-pista')) { var e3 = t.getAttribute('data-pista'); S.hint[e3] = Math.min(4, S.hint[e3] + 1); pintarPistas(e3); return; }
    if (t.id === 'btn-firmar') { S.sello = true; update(); return; }
    if (t.id === 'btn-reabrir') {
      var q = new URLSearchParams(window.location.search); q.set('gen', String(S.gen + 1));
      window.location.search = q.toString(); return;
    }
  }

  function exponer() {
    root.__caso10 = {
      estado: function () { return { seed: S.seed, gen: S.gen, p: S.p, cam: S.cam, done: S.done, reg: S.reg, ans: S.ans, hint: S.hint, detectados: S.detectados, sello: S.sello, dtcf: S.dtcf }; },
      oficial: function () { return { P: P, R: { a: R.a, v0: R.v0, vE: R.vE, vder: R.vder, derrapa: R.derrapa, vpost: R.vpost, psi: R.psi, vtipStep: R.vtipStep, vtipFlat: R.vtipFlat, vuelco: R.vuelco, vEcf: R.vEcf, derrapaCF: R.derrapaCF, vuelcoCF: R.vuelcoCF, causa: causaOf(R) } }; },
      causa: causaOf
    };
  }

  cargar();
  build();
  document.getElementById('caso10-root').addEventListener('input', onInput);
  document.getElementById('caso10-root').addEventListener('change', onInput);
  document.getElementById('caso10-root').addEventListener('click', onClick);
  $('cf-dt').addEventListener('input', onInput);
  $('barril').addEventListener('input', onInput);
  document.querySelectorAll('[data-cam]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-cam') === S.cam)); });
  S.reg = {};
  update();
  exponer();
})(typeof window !== 'undefined' ? window : globalThis);
