/* =====================================================================
   EXPEDIENTES · Caso 09 «El disparo del polígono» — MODELO (caso09_modelo.js)
   Puro (sin DOM). Lo usan el motor (caso09.js), la verificación en Node
   (verif_caso09.js) y el QA. g = 9,8 m/s².

   FÍSICA (capítulo U11 · Movimiento angular, §E8 péndulo balístico rotacional):
   · Varilla delgada homogénea (M_v, largo L) pivotada en O (extremo superior).
     Bloque macizo (M_b) en el extremo, tratado como masa puntual a distancia L
     (r ≪ L; supuesto explicitado en el informe). Bala (m_b) a rapidez v_b
     que SE INCRUSTA en el bloque: choque perfectamente inelástico.
   · Solo cuenta la componente PERPENDICULAR a la varilla en el plano del
     péndulo: v_b·cos φ (φ = desalineación del disparo). La componente fuera
     del plano (v_b·sen φ, a lo largo del eje de giro) NO produce torque en O.
   · Impacto (instantáneo): se conserva L respecto de O (la reacción del pivote
     pasa por O ⇒ torque nulo). El peso no aporta torque en el impacto breve.
         m_b·v_b·cosφ·L = I_f·ω₀ ,   I_f = (1/3)·M_v·L² + (M_b+m_b)·L²
   · Subida: se conserva la energía MECÁNICA del sistema entero (desde el
     impacto hasta θ_máx, donde ω = 0). El centro de masas sube:
         ½·I_f·ω₀² = [M_v·g·L/2 + (M_b+m_b)·g·L]·(1 − cos θ_máx)
   · Choque: NO se conserva la energía mecánica (ΔEc < 0). Se conserva L,
     no E. ΔEc = Ec_final − ½·m_b·v_b² < 0 siempre (demostración: I_f ≥ m_b·L²
     ⇒ (m_b·L·cosφ)² / (2·I_f) ≤ ½·m_b, con igualdad imposible pues M_v, M_b > 0).
   · Periodo visual de pequeñas oscilaciones (solo para la animación):
         T_pf = 2π·√( I_f / (M_tot·g·h_cm) ),  h_cm = (M_v·L/2 + (M_b+m_b)·L)/M_tot
   · El rango de generación se AUDITA: el caso se RECHAZA (se vuelve a sortear
     con la misma semilla determinista) si θ_máx queda fuera de [15°, 75°].
     Así el informe nunca contiene un péndulo que da la vuelta o apenas se mueve.
   ===================================================================== */
(function (root, factory) {
  var m = factory();
  if (typeof module === 'object' && module.exports) module.exports = m;
  else root.CASO09_MODELO = m;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var G = 9.8;
  var TH_MIN = 15, TH_MAX = 75;     // ° · ventana de coherencia del caso (auditada)

  function rad(d) { return d * Math.PI / 180; }
  function deg(x) { return x * 180 / Math.PI; }

  /* ---------------- mini kit determinista (semilla) ---------------- */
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
  function rango(r, a, b, p) {
    var n = Math.floor((b - a) / p + 1e-9) + 1;
    var k = Math.min(n - 1, Math.floor(r() * n));
    return Number((a + k * p).toFixed(10));
  }

  /* ---------------- física base ----------------
     p: {Mv (kg), L (m), Mb (kg), mb (kg), v (m/s), phi (°)} */
  function calc(p) {
    var Mv = p.Mv, L = p.L, Mb = p.Mb, mb = p.mb, v = p.v, phi = p.phi;
    var c = Math.cos(rad(phi));
    var Mt = Mv + Mb + mb;
    var If = Mv * L * L / 3 + (Mb + mb) * L * L;          // I_f respecto de O
    var hcm = (Mv * L / 2 + (Mb + mb) * L) / Mt;           // centro de masas desde O
    var Ub = Mv * G * L / 2 + (Mb + mb) * G * L;           // = Mt·g·h_cm
    var w0 = mb * v * c * L / If;                           // ω₀ tras el choque (L conservado)
    var Erot = 0.5 * If * w0 * w0;                         // Ec de rotación tras el choque
    var cosT = 1 - Erot / Ub;                              // energía mecánica en la subida
    var th = deg(Math.acos(cosT));
    var Ebal = 0.5 * mb * v * v;                           // Ec de la bala antes del choque
    var dE = Erot - Ebal;                                  // ΔEc del choque (< 0)
    var Tpf = 2 * Math.PI * Math.sqrt(If / (Mt * G * hcm));
    return {
      Mv: Mv, L: L, Mb: Mb, mb: mb, v: v, phi: phi,
      c: c, Mt: Mt, If: If, hcm: hcm, Ub: Ub,
      w0: w0, Erot: Erot, cosT: cosT, th: th,
      Ebal: Ebal, dE: dE, Tpf: Tpf
    };
  }

  /* ---------------- generación del caso (determinista) ----------------
     Rangos del caso (cartel + balanza + cinta + transportador):
       M_v 1,2–1,8 kg (paso 0,1) · L 1,0–1,4 m (0,1) · M_b 2,5–4,0 kg (0,5)
       m_b 15–30 g (1 g) · v_b 350–500 m/s (cronógrafo en km/h: 1260–1800 km/h, paso 36)
       φ 0–35° (paso 5).
     Cada intento saca los 6 números en orden; si θ_máx queda fuera de la
     ventana, se sortea de nuevo (contador de rechazos en C.rechazos). */
  /* ventana de distinguibilidad: ningún error típico puede quedar a menos de UMBRAL_DIST
     (relativo) del valor correcto; si no, el informe aceptaría una física equivocada. */
  var UMBRAL_DIST = 0.008;   // 0,8 %: 60 % por encima de la tolerancia de acierto (0,5 %)
  function distinguible(C) {
    var E = esperados(C);
    var grupos = [[E.a, erroresA(C)], [E.b, erroresB(C)], [E.c, erroresC(C)]];
    return grupos.every(function (g) {
      return g[1].every(function (er) { return Math.abs(er.v - g[0]) >= UMBRAL_DIST * Math.abs(g[0]); });
    });
  }
  function generarCaso(seed) {
    var r = rng(seed);
    var rechazos = 0, C = null;
    for (var intento = 0; intento < 500; intento++) {
      var Mv = rango(r, 1.2, 1.8, 0.1);
      var L = rango(r, 1.0, 1.4, 0.1);
      var Mb = rango(r, 2.5, 4.0, 0.5);
      var mb_g = rango(r, 15, 30, 1);
      var vkmh = rango(r, 1260, 1800, 36);
      var phi = rango(r, 10, 35, 5);   // φ ≥ 10°: con menos, el error «v_b completa» (1/cos φ) queda < 1,5 % y no se distingue
      var base = calc({ Mv: Mv, L: L, Mb: Mb, mb: mb_g / 1000, v: vkmh / 3.6, phi: phi });
      if (base.th >= TH_MIN && base.th <= TH_MAX && distinguible(Object.assign({}, base))) {
        C = base;
        C.seed = seed;
        C.vkmh = vkmh;
        C.mb_g = mb_g;
        C.rechazos = rechazos;
        break;
      }
      rechazos++;
    }
    if (!C) throw new Error('caso09: no se pudo generar un caso coherente con la semilla ' + seed);
    C.Tv = 0;   // lo fija el motor (depende de T_imp)
    return C;
  }

  /* ---------------- esperados (lo que el informe pide) ----------------
     (a) ω₀ en rad/s · (b) θ_máx en grados · (c) ΔEc en J (negativo) */
  function esperados(C) {
    return { a: C.w0, b: C.th, c: C.dE };
  }

  /* ---------------- errores típicos (13) ----------------
     Cada error: {v: valor que resulta del error, txt: retroalimentación}.
     (a): 8 · (b): 3 · (c): 2. Los obligatorios del capítulo están todos:
     energía en el choque, momentum lineal, I del péndulo simple, bala fuera
     de I_f, 1/3 de la varilla olvidado, v_b en vez de v_b·cos φ, km/h y g/kg. */
  function erroresA(C) {
    var mb = C.mb, v = C.v, L = C.L, c = C.c, If = C.If, Mv = C.Mv, Mb = C.Mb;
    var M_tot = C.Mt;
    var hcm = C.hcm;
    return [
      { v: v * Math.sqrt(mb / If), txt: 'Usted conservó la ENERGÍA MECÁNICA durante el choque (½·m_b·v² = ½·I·ω²). En un choque inelástico la energía NO se conserva: la bala se incrusta y se pierde energía en deformación y calor. Lo que se conserva en el impacto es el momento angular respecto de O: m_b·v_b·cosφ·L = I_f·ω₀.' },
      { v: mb * v * c / (M_tot * hcm), txt: 'Usted usó conservación del MOMENTUM LINEAL. El pivote O ejerce impulso externo sobre el sistema, así que p no se conserva. Lo que se conserva en el impacto es L respecto de O.' },
      { v: mb * v * c * L / ((Mb + mb) * L * L), txt: 'Usted usó I del péndulo SIMPLE puntual, I = (M_b+m_b)·L². Aquí el sistema es una VARILLA con masa distribuida más la masa puntual: I_f = (1/3)·M_v·L² + (M_b+m_b)·L².' },
      { v: mb * v * c * L / (Mb * L * L + Mv * L * L / 3), txt: 'Usted olvidó la BALA dentro de I_f. Tras incrustarse, la bala forma parte del cuerpo que gira: entra con su brazo L en (M_b+m_b)·L².' },
      { v: mb * v * c * L / (Mv * L * L + (Mb + mb) * L * L), txt: 'Usted olvidó el 1/3 de la VARILLA: usó M_v·L² en vez de (1/3)·M_v·L². La varilla delgada que gira por su extremo tiene I = (1/3)·M_v·L².' },
      { v: mb * v * L / If, txt: 'Usted usó v_b completa. Sólo la componente PERPENDICULAR a la varilla en el plano del péndulo hace torque: v_b·cosφ. La componente fuera del plano cae en el eje de giro y no mueve el péndulo.' },
      { v: mb * (3.6 * v) * c * L / If, txt: 'Usted usó la rapidez del cronógrafo en km/h como si fuera m/s. Convierta: v_b [m/s] = v [km/h] / 3,6.' },
      { v: (mb * 1000) * v * c * L / If, txt: 'Usted tomó la masa de la bala en GRAMOS como si fueran kilogramos. Convierta: m_b [kg] = m_b [g] / 1000.' }
    ];
  }
  function erroresB(C) {
    var Ec = C.Erot, g = G, L = C.L;
    return [
      { v: deg(Math.acos(1 - Ec / (C.Mt * g * L))), txt: 'Usted puso el centro de masas en L (en el extremo). El centro de masas del CONJUNTO es ponderado: h_cm = (M_v·L/2 + (M_b+m_b)·L)/M_tot = ' + C.hcm.toFixed(3).replace('.', ',') + ' m. Y en la subida la energía potencial se da al centro de masas del conjunto.' },
      { v: deg(Math.acos(1 - Ec / ((C.Mb + C.mb) * g * L))), txt: 'Usted olvidó la VARILLA en la energía potencial: su centro de masas (L/2) también sube al subir el péndulo. La energía potencial total es [M_v·g·L/2 + (M_b+m_b)·g·L]·(1 − cos θ).' },
      { v: C.th * Math.PI / 180, txt: 'Usted dio el ángulo en RADIANES. El informe pide θ_máx en grados (la fórmula de la energía usa cos θ, pero el resultado se entrega en °).' }
    ];
  }
  function erroresC(C) {
    return [
      { v: -C.dE, txt: 'Usted dio el signo al revés. ΔEc = Ec_final − Ec_inicial: la energía del choque DISMINUYE, así que ΔEc es negativo. Un valor positivo significa que el choque habría creado energía.' },
      { v: C.Erot - 0.5 * C.mb * (C.v * C.c) * (C.v * C.c), txt: 'Usted usó sólo la componente perpendicular en la energía inicial. La energía inicial de la bala es ½·m_b·v_b² completa: la bala llegó con toda su rapidez, aunque sólo cos φ de ella produce giro.' }
    ];
  }

  return {
    G: G,
    TH_MIN: TH_MIN,
    UMBRAL_DIST: UMBRAL_DIST, distinguible: distinguible,
    TH_MAX: TH_MAX,
    rng: rng,
    rango: rango,
    calc: calc,
    generarCaso: generarCaso,
    esperados: esperados,
    erroresA: erroresA,
    erroresB: erroresB,
    erroresC: erroresC
  };
});
