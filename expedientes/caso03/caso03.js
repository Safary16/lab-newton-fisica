/* =====================================================================
   EXPEDIENTES · Caso 03 «La grúa del muelle» — MOTOR (caso03.js)
   Prototipo autocontenido · cero dependencias · español neutro · g = 9,8.
   Mismos IDs y forma del hook que caso01.js/caso02.js: el arnés
   caso03/qa_caso03.py es el mismo flujo de operador del piloto.

   FÍSICA (derivación completa · determinismo: state(t) reversible):
   · Escena: grúa pórtico con contrapeso sobre el muelle. El volcamiento
     ocurre girando hacia el mar alrededor del BORDE DE VOLCAMIENTO (A),
     la esquina exterior de la vía de sotavento, que en esta grúa es además
     el muñón de la pluma. ESE es el pivote del análisis — NO el eje de
     giro de la grúa (error típico estrella del caso: los brazos no se
     miden desde el eje sino desde A).
   · Geometría del enunciado (cotas del pórtico, cartel de la escena):
     - eje de giro → borde de volcamiento A: 2,2 m (hacia el contrapeso).
     - CG de la grúa: dista x_cg del EJE hacia el contrapeso ⇒ su brazo
       horizontal respecto de A es (x_cg + 2,2).
     - contrapeso: su brazo se mide con la cinta P₁→P₂ desde el EJE
       (d medido) ⇒ brazo respecto de A es (d + 2,2).
   · Pluma: barra A→O de longitud R (cinta O→A: punta de pluma O → borde
     de volcamiento A) inclinada θ sobre el suelo (transportador). La carga
     cuelga VERTICAL desde la punta ⇒ su brazo efectivo sobre A es la
     proyección horizontal de la distancia medida:  R·cos θ.
   · Momentos sobre A (positivo = volcante, hacia el mar):
       τ_volcante = m_c·g·(R·cos θ)            [carga colgada de la punta]
       τ_estable  = m_grúa·g·(x_cg + 2,2) + m_cw·g·(d + 2,2)
     Límite de volcamiento: Στ_A = 0 ⇔ τ_volcante = τ_estable.
       (a) τ_estable (N·m).
       (b) masa máxima izable a la distancia medida:
           m_máx = τ_estable / (g·R·cos θ).
       (c) (i) exceso = m_real − m_máx (kg).
           (ii) a mitad de pluma el brazo es (R/2)·cos θ ⇒
                m_máx(R/2) = τ_estable / (g·(R/2)·cos θ) = 2·m_máx.
                Si m_real ≤ 2·m_máx ⇒ NO habría volcado a mitad de pluma.
   · Dinámica del barril (solo narrativa; la pericia es estática):
     [0, t₁): la pluma baja de su ángulo de maniobra θ₀ = θ + 14° a su
       inclinación final θ mientras iza el contenedor desde la cubierta del
       buque. El brazo horizontal crece: R·cos θ(t) sube monótono y cruza
       el límite justo en la posición final (todo se generó así: al partir,
       τ_volcante < τ_estable; al llegar, τ_volcante > τ_estable).
     [t₁, t₂): VOLCAMIENTO: la grúa gira alrededor de A hacia el mar con
       φ creciente acelerada (φ = Φ₁·u²). Cámara lenta 0,25× en t₁
       (instante crítico del barril).
     [t₂, t₃): caída al mar (sigue girando + traslación vertical).
     [t₃, T]: restos a flote, balanceo amortiguado determinista.
     Todo state(t) es función pura del tiempo: al retroceder el barril, la
     escena se revierte por completo (sin historia interna).
   · DCL vivo (sensor): fuerzas sobre la grúa en el instante t:
     peso propio (en su CG), peso del contrapeso, T de la carga en la punta
     y reacción N concentrada en A (en el límite de volcamiento la reacción
     se concentra en el borde: por eso los momentos se toman en A). En
     caída libre N = 0. El panel de momentos compara τ_volcante(t) contra
     τ_estable en vivo.
   ===================================================================== */
(function () {
  'use strict';
  var G = 9.8;
  var EJE_A = 2.2; // cota del pórtico: eje de giro → borde de volcamiento A (m)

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
  function num(x, d) {
    if (typeof x !== 'number' || !isFinite(x)) return String(x);
    if (d === undefined) d = 2;
    var s = x.toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    if (s === '-0') s = '0';
    return s.replace('.', ',');
  }
  function sig(x) { return num(Number(x.toPrecision(3)), 3); }
  var rad = function (d) { return d * Math.PI / 180; };
  var deg = function (r) { return r * 180 / Math.PI; };
  function $(id) { return document.getElementById(id); }
  function easeIO(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }

  /* ================= generación del caso + estado ================= */
  function generarCaso(seed) {
    var r = rng(seed);
    var R = rango(r, 18, 26, 2);             // cinta O→A: punta de pluma → borde de volcamiento (m)
    var th = rango(r, 20, 34, 2);            // ángulo FINAL de la pluma sobre el suelo (°)
    var th0 = th + 14;                       // ángulo de maniobra de la pluma (°)
    var xg = rango(r, 0.8, 1.6, 0.2);        // CG de la grúa: distancia al eje hacia el contrapeso (m)
    var mg = rango(r, 38000, 52000, 2000);   // masa propia de la grúa (kg)
    var mcw = rango(r, 22000, 34000, 2000);  // masa del contrapeso (kg)
    var d = rango(r, 3.5, 5.5, 0.5);         // cinta P₁→P₂: brazo del contrapeso desde el EJE (m)
    /* τ_estable sobre A (N·m) y masa máxima REAL a plena punta (kg) */
    var tauEst = G * (mg * (xg + EJE_A) + mcw * (d + EJE_A));
    var bMaxTrue = tauEst / (G * R * Math.cos(rad(th)));
    /* La carga real excede el límite… pero NO lo excedía al iniciar la
       maniobra (brazo menor con la pluma a θ₀): ratio máximo tal que
       ratio·cos θ₀ / cos θ < 1. Genera ratio ∈ [1,04 … 0,95·cos θ/cos θ₀]. */
    var rMax = 0.95 * Math.cos(rad(th)) / Math.cos(rad(th0));
    var ratio = rango(r, 1.04, rMax, 0.01);
    var mcont = Math.ceil(bMaxTrue * ratio / 50) * 50; // masa del contenedor (manifiesto, kg): redondeo HACIA ARRIBA ⇒ ratio ≥ 1,04

    var yStack = 3.5;                          // tope de la pila del buque (m)
    var ell1 = 3.2;                            // largo final del cabo bajo la punta (m)
    var ell0 = R * Math.sin(rad(th0)) - yStack;// cabo inicial (contenedor apoyado en la pila)
    return {
      seed: seed, R: R, th: th, th0: th0, xg: xg, mg: mg, mcw: mcw, d: d,
      mcont: mcont, tauEst: tauEst, bMaxTrue: bMaxTrue,
      yStack: yStack, ell0: ell0, ell1: ell1,
      t1: 5.0, t2: 7.6, t3: 9.9, T: 12.0,
      base: { phi1: 75, phi2: 118, drop: 4.5 }
    };
  }

  /* estado determinista state(t) — barril REVERSIBLE (función pura de t) */
  function state(C, t) {
    if (t < 0) t = 0;
    if (t > C.T) t = C.T;
    if (t < C.t1) {
      var u = t / C.t1, e2 = easeIO(u);
      return {
        fase: 'maniobra', phi: 0, drop: 0,
        thT: C.th0 + (C.th - C.th0) * e2,
        ell: C.ell0 + (C.ell1 - C.ell0) * e2
      };
    }
    if (t < C.t2) {
      var u2 = (t - C.t1) / (C.t2 - C.t1);
      var phi2 = C.base.phi1 * u2 * u2;
      return { fase: 'volcamiento', phi: phi2, drop: 0, thT: C.th - phi2, ell: C.ell1 };
    }
    if (t < C.t3) {
      var u3 = (t - C.t2) / (C.t3 - C.t2);
      var phi3 = C.base.phi1 + (C.base.phi2 - C.base.phi1) * u3;
      return {
        fase: 'caida', phi: phi3, drop: C.base.drop * u3 * u3,
        thT: C.th - phi3, ell: C.ell1
      };
    }
    var u4 = t - C.t3;
    var bob = 0.35 * Math.exp(-u4) * Math.sin(2 * Math.PI * u4 / 1.1);
    return { fase: 'deriva', phi: C.base.phi2, drop: C.base.drop - bob, thT: C.th - C.base.phi2, ell: C.ell1 };
  }

  /* geometría rígida: la grúa (cuerpo + pluma + carga) gira en torno a A y cae */
  function gira(st, p) {                      // p mundo en la configuración de trabajo → dibujo
    var a = rad(st.phi);
    return {
      x: p.x * Math.cos(a) + p.y * Math.sin(a),
      y: -p.x * Math.sin(a) + p.y * Math.cos(a) - st.drop
    };
  }
  /* ---------------- mundo → píxeles ---------------- */
  var cv, ctx, W = 0, H = 0, dpr = 1;
  var C = null, gen = 1;
  var t = 0, jugando = false, velo = 1, raf = 0, ultimo = 0;
  var herramienta = null, cinta = null, trans = null, dclActivo = false;
  var med = { R: null, th: null, d: null };   // R=cinta O→A · th=ángulo pluma · d=cinta P₁→P₂
  var intentos = { a: 0, b: 0, c: 0 }, resuelto = { a: false, b: false, c: false };
  var escala = 1, ox = 0, oy = 0;

  function medirMundo() {
    var x0 = -16, x1 = 36;
    var y1 = Math.max(20, C.R * Math.sin(rad(C.th0)) + 4), y0 = -7.5;
    var hh = Math.max(240, H - 30), pad = 14;
    escala = Math.min((W - 2 * pad) / (x1 - x0), (hh - 2 * pad) / (y1 - y0));
    if (!(escala > 0) || !isFinite(escala)) escala = 1;
    ox = pad - x0 * escala + (W - 2 * pad - (x1 - x0) * escala) / 2;
    oy = pad + (hh - 2 * pad - (y1 - y0) * escala) / 2 + y1 * escala;
  }
  function px(p) { return { x: ox + p.x * escala, y: oy - p.y * escala }; }

  /* imanes (puestos topográficos — la configuración REGISTRADA, inmóvil) */
  function imanes() {
    return [
      { id: 'O', etiqueta: 'O · punta de la pluma', x: C.R * Math.cos(rad(C.th)), y: C.R * Math.sin(rad(C.th)) },
      { id: 'A', etiqueta: 'A · borde de volcamiento', x: 0, y: 0 },
      { id: 'P1', etiqueta: 'P₁ · bajo el contrapeso', x: -(EJE_A + C.d), y: 0 },
      { id: 'P2', etiqueta: 'P₂ · plomada del eje de giro', x: -EJE_A, y: 0 }
    ];
  }

  /* puntos del cuerpo en la configuración actual (antes de la rotación de volcamiento) */
  function geom(st) {
    var thT = rad(st.thT);
    var tip = { x: C.R * Math.cos(thT), y: C.R * Math.sin(thT) };
    var carga = { x: tip.x, y: tip.y - st.ell - 1.3 }; // centro del contenedor bajo el cabo
    return {
      tip: tip, carga: carga,
      cgGrua: { x: -(EJE_A + C.xg), y: 6.4 },
      cgCw: { x: -(EJE_A + C.d), y: 4.6 },
      eje: { x: -EJE_A, y: 0 }
    };
  }

  /* ============ dibujo ============ */
  function rect(x, y, w, h2, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h2); }
  function linea(x1, y1, x2, y2, c, w2) {
    ctx.strokeStyle = c; ctx.lineWidth = w2 || 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function texto(s, x, y, c, px2, al) {
    ctx.fillStyle = c; ctx.font = (px2 || 11) + 'px system-ui,sans-serif';
    ctx.textAlign = al || 'left'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
  }
  function flecha(x1, y1, x2, y2, c, et) {
    linea(x1, y1, x2, y2, c, 2);
    var a = Math.atan2(y2 - y1, x2 - x1);
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 7 * Math.cos(a - 0.4), y2 - 7 * Math.sin(a - 0.4));
    ctx.lineTo(x2 - 7 * Math.cos(a + 0.4), y2 - 7 * Math.sin(a + 0.4));
    ctx.closePath(); ctx.fill();
    if (et) texto(et, x2 + 5, y2 + (y2 < y1 ? -7 : 9), c, 9);
  }

  function dibujar() {
    if (!C) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rect(0, 0, W, H, '#0a0f1e');
    medirMundo();
    var st = state(C, t);
    var g0 = px({ x: 0, y: 0 });

    /* cielo nocturno (estrellas fijas) */
    [[0.12, 0.16], [0.3, 0.1], [0.52, 0.2], [0.68, 0.12], [0.84, 0.22], [0.21, 0.3], [0.75, 0.34]].forEach(function (e) {
      rect(W * e[0], H * e[1], 1.6, 1.6, 'rgba(230,236,255,.35)');
    });

    /* mar (derecha del borde del muelle, x > 5 m) */
    var pMar = px({ x: 5, y: -3 }), pMarF = px({ x: 36, y: -7.5 });
    rect(pMar.x, pMar.y, Math.max(0, pMarF.x - pMar.x), Math.max(0, pMarF.y - pMar.y), '#0d1a33');
    ctx.strokeStyle = 'rgba(125,203,255,.25)'; ctx.lineWidth = 1;
    for (var wz = 0; wz < 4; wz++) {
      ctx.beginPath();
      var yy = pMar.y + 8 + wz * 12;
      for (var xx = pMar.x; xx < pMarF.x; xx += 10) {
        ctx.moveTo(xx, yy); ctx.lineTo(xx + 5, yy - 1.5); ctx.lineTo(xx + 10, yy);
      }
      ctx.stroke();
    }

    /* muelle (puente) + testero */
    var pIz = px({ x: -16, y: 0 }), pDer = px({ x: 5, y: 0 });
    rect(pIz.x, pDer.y, Math.max(0, pDer.x - pIz.x), Math.max(2, 0.8 * escala), '#22304d');
    rect(pDer.x - 2, pDer.y, 3, Math.max(0, pMar.y - pDer.y), '#1a2340');

    /* buque amarrado con pilas de contenedores */
    dibujarBuque(st);

    /* grúa (cuerpo + pluma + contrapeso + carga) con transformación rígida */
    dibujarGrua(st);

    /* configuración REGISTRADA (t = t₁) como trazo de peritaje si la grúa ya se movió */
    if (st.phi > 0.01 || st.drop > 0.01) {
      ctx.setLineDash([3, 4]);
      var oReg = px({ x: C.R * Math.cos(rad(C.th)), y: C.R * Math.sin(rad(C.th)) });
      linea(g0.x, g0.y, oReg.x, oReg.y, 'rgba(87,224,200,.4)', 1.2);
      ctx.setLineDash([]);
      texto('configuración registrada (t = t₁)', oReg.x + 6, oReg.y - 8, 'rgba(87,224,200,.5)', 9);
    }

    dibujarPanelCorte(st);
    dibujarCartel();
    if (dclActivo || herramienta === 'sensor') dibujarDCL(st);
    dibujarImanes();
    dibujarPanel(st);
  }

  function dibujarBuque() {
    /* casco a la derecha del muelle (mundo x 7..33, cubierta a −0,6 m) */
    var a = px({ x: 7, y: -0.6 }), b = px({ x: 33, y: -3.4 });
    ctx.fillStyle = '#1d2b47';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, a.y); ctx.lineTo(b.x, b.y + 6); ctx.lineTo(a.x + 8, b.y + 6); ctx.closePath();
    ctx.fill();
    texto('BQUE. «MAR AUSTRAL»', a.x + 12, a.y + 8, 'rgba(230,236,255,.4)', 9);
    /* pilas de contenedores en cubierta */
    var pilas = [[10, 2], [13.2, 3], [16.4, 2], [22.8, 3], [26, 2]];
    pilas.forEach(function (pl) {
      for (var i = 0; i < pl[1]; i++) {
        var p = px({ x: pl[0], y: -0.6 + 2.6 * (i + 1) }), s = px({ x: pl[0] + 2.9, y: -0.6 + 2.6 * i });
        rect(p.x, p.y, s.x - p.x, s.y - p.y, i % 2 ? '#3c556e' : '#2f4a5c');
        ctx.strokeStyle = '#0a0f1e'; ctx.lineWidth = 1;
        ctx.strokeRect(p.x, p.y, s.x - p.x, s.y - p.y);
      }
    });
  }

  function dibujarGrua(st) {
    var gg = geom(st);
    function GP(p) { return px(gira(st, p)); }
    var pA = GP({ x: 0, y: 0 });

    /* patas + vigas del pórtico */
    var pL = GP({ x: -4.4, y: 0 }), pLs = GP({ x: -4.4, y: 7.2 }), pAs = GP({ x: 0, y: 7.2 });
    linea(pL.x, pL.y, pLs.x, pLs.y, '#5d7099', 5);
    linea(pA.x, pA.y, pAs.x, pAs.y, '#5d7099', 5);
    linea(pLs.x, pLs.y, pAs.x, pAs.y, '#5d7099', 5);
    /* casa de máquinas y contrapeso */
    var c1 = GP({ x: -7.6, y: 7.8 }), c2 = GP({ x: -1.1, y: 10.2 });
    rect(Math.min(c1.x, c2.x), Math.min(c1.y, c2.y), Math.abs(c2.x - c1.x), Math.abs(c2.y - c1.y), '#33415f');
    var k1 = GP({ x: -(EJE_A + C.d) - 1.3, y: 3.5 }), k2 = GP({ x: -(EJE_A + C.d) + 1.3, y: 5.7 });
    rect(Math.min(k1.x, k2.x), Math.min(k1.y, k2.y), Math.abs(k2.x - k1.x), Math.abs(k2.y - k1.y), '#4a5878');
    ctx.strokeStyle = '#0a0f1e'; ctx.lineWidth = 1;
    ctx.strokeRect(Math.min(k1.x, k2.x), Math.min(k1.y, k2.y), Math.abs(k2.x - k1.x), Math.abs(k2.y - k1.y));
    texto('CONTRAPESO', Math.min(k1.x, k2.x) - 2, Math.min(k1.y, k2.y) - 8, 'rgba(230,236,255,.55)', 9);
    /* brazo del contrapeso (viga trasera) */
    var vb1 = GP({ x: -(EJE_A + C.d) - 1.3, y: 4.6 }), vb2 = GP({ x: -0.8, y: 4.6 });
    linea(vb1.x, vb1.y, vb2.x, vb2.y, '#5d7099', 4);

    /* pluma (barra A→O con su textura de celosía) */
    var pTip = GP(gg.tip);
    linea(pA.x, pA.y, pTip.x, pTip.y, '#8b93ad', 5);
    var dx = pTip.x - pA.x, dy = pTip.y - pA.y, Ln = Math.hypot(dx, dy) || 1;
    linea(pA.x - dy / Ln * 3, pA.y + dx / Ln * 3, pTip.x - dy / Ln * 3, pTip.y + dx / Ln * 3, 'rgba(125,203,255,.4)', 1);
    texto('pluma', pA.x + dx * 0.55 - 20, pA.y + dy * 0.55 - 8, 'rgba(230,236,255,.6)', 10);

    /* muñón / borde de volcamiento */
    ctx.fillStyle = '#8b93ad';
    ctx.beginPath(); ctx.arc(pA.x, pA.y, 4, 0, 7); ctx.fill();

    /* CG de la grúa (mira topográfica) */
    var pCG = GP(gg.cgGrua);
    ctx.strokeStyle = '#ffd489'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(pCG.x, pCG.y, 4.5, 0, 7); ctx.stroke();
    linea(pCG.x - 7, pCG.y, pCG.x + 7, pCG.y, '#ffd489', 1.1);
    linea(pCG.x, pCG.y - 7, pCG.x, pCG.y + 7, '#ffd489', 1.1);
    texto('CG de la grúa', pCG.x + 9, pCG.y - 8, '#ffd489', 9);

    /* cabo + contenedor (el contenedor cuelga vertical bajo la punta) */
    var cen = GP(gg.carga), hw = 3.0 * escala, hh = 1.3 * escala;
    var pBoca = { x: cen.x, y: cen.y - hh };
    linea(pTip.x, pTip.y, pBoca.x, pBoca.y, '#c9d3f2', 1.2);
    rect(cen.x - hw, cen.y - hh, 2 * hw, 2 * hh, '#c46a6a');
    ctx.strokeStyle = '#0a0f1e'; ctx.lineWidth = 1;
    ctx.strokeRect(cen.x - hw, cen.y - hh, 2 * hw, 2 * hh);
    for (var ci = -2; ci <= 2; ci++) linea(cen.x + ci * hw / 3 + 2, cen.y - hh + 1, cen.x + ci * hw / 3 + 2, cen.y + hh - 1, 'rgba(10,15,30,.4)', 1);
    texto('CONTENEDOR · ' + num(C.mcont, 0) + ' kg (manifiesto)', cen.x - hw, cen.y - hh - 8, 'rgba(255,125,125,.8)', 9);

    /* etiquetas del pórtico */
    var pEj = GP({ x: -EJE_A, y: 8.6 });
    ctx.setLineDash([2, 4]);
    var pEj0 = GP({ x: -EJE_A, y: 0 });
    linea(pEj0.x, pEj0.y, pEj.x, pEj.y, 'rgba(230,236,255,.35)', 1);
    ctx.setLineDash([]);
    texto('eje de giro', pEj.x + 4, pEj.y, 'rgba(230,236,255,.5)', 9);
  }

  function dibujarImanes() {
    imanes().forEach(function (M) {
      var p = px(M);
      ctx.strokeStyle = '#57e0c8'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(p.x - 5, p.y); ctx.lineTo(p.x + 5, p.y);
      ctx.moveTo(p.x, p.y - 5); ctx.lineTo(p.x, p.y + 5); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, 7); ctx.stroke();
      texto(M.id, p.x + 8, p.y - 8, '#57e0c8', 11);
    });
  }

  /* ---- panel de la pluma: transportador del ángulo θ (patrón del caso 02) ---- */
  function panelCorte() {
    var w2 = Math.min(330, W * 0.46), h2 = 168;
    return { x: W - w2 - 12, y: H - h2 - 12, w: w2, h: h2 };
  }
  function geomCorte() {
    /* el alzado C–C muestra la pluma como barra desde V (muñón A) hacia arriba-derecha */
    var P = panelCorte(), L = P.w - 52;
    var V = { x: P.x + 26, y: P.y + P.h - 34 };
    var H1 = { x: V.x + L, y: V.y };
    var H2 = { x: V.x + L * Math.cos(rad(C.th)), y: V.y - L * Math.sin(rad(C.th)) };
    return { P: P, V: V, H1: H1, H2: H2, L: L };
  }
  function dibujarPanelCorte() {
    var g = geomCorte(), P = g.P;
    ctx.fillStyle = 'rgba(10,15,30,.92)'; ctx.fillRect(P.x, P.y, P.w, P.h);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(230,236,255,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(P.x, P.y, P.w, P.h); ctx.setLineDash([]);
    texto('ALZADO C–C · PLUMA (medición del ángulo θ)', P.x + 8, P.y + 12, 'rgba(230,236,255,.65)', 10);
    linea(g.V.x, g.V.y, g.H1.x, g.H1.y, '#8b93ad', 2);
    linea(g.H1.x, g.H1.y, g.V.x + 6, g.V.y, 'rgba(139,147,173,.3)', 6);
    linea(g.V.x, g.V.y, g.H2.x, g.H2.y, '#c9d3f2', 3);
    ctx.strokeStyle = '#ffd489'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(g.V.x, g.V.y, 30, 0, rad(C.th), false); ctx.stroke();
    texto('θ = ' + num(C.th, 0) + '°', g.V.x + 36, g.V.y - 24, '#ffd489', 11);
    texto('puente', g.H1.x - 10, g.H1.y + 10, 'rgba(230,236,255,.5)', 9);
    texto('pluma', g.H2.x - 26, g.H2.y - 4, 'rgba(230,236,255,.5)', 9);
    texto('V = muñón = borde de volcamiento A', g.V.x + 4, g.V.y - 48, 'rgba(230,236,255,.45)', 8);
    if (trans) {
      var ang = rad(trans.brazo);
      linea(g.V.x, g.V.y, g.V.x + 34 * Math.cos(ang), g.V.y - 34 * Math.sin(ang), '#ffd489', 2);
    }
    rect(P.x + P.w - 96, P.y + 24, 86, 30, '#141b30');
    ctx.strokeStyle = '#3a4666'; ctx.strokeRect(P.x + P.w - 96, P.y + 24, 86, 30);
    texto('pluma inclinada', P.x + P.w - 90, P.y + 34, '#ffd489', 9);
    texto('sobre el suelo', P.x + P.w - 90, P.y + 46, 'rgba(230,236,255,.55)', 9);
  }
  function dibujarCartel() {
    var w2 = Math.min(330, W * 0.46), h2 = 64;
    var P = { x: 12, y: 12, w: w2, h: h2 };
    ctx.fillStyle = 'rgba(10,15,30,.92)'; ctx.fillRect(P.x, P.y, P.w, P.h);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(230,236,255,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(P.x, P.y, P.w, P.h); ctx.setLineDash([]);
    texto('CARTEL DE LA ESCENA', P.x + 8, P.y + 12, 'rgba(230,236,255,.65)', 10);
    texto('contenedor ' + num(C.mcont, 0) + ' kg · grúa ' + num(C.mg, 0) + ' kg (CG a ' + num(C.xg, 1) + ' m del eje)',
      P.x + 8, P.y + 28, '#ffd489', 9);
    texto('contrapeso ' + num(C.mcw, 0) + ' kg · eje de giro → borde A: 2,2 m', P.x + 8, P.y + 42, '#ffd489', 9);
    texto('g = 9,8 m/s² · volcamiento alrededor de A', P.x + 8, P.y + 55, 'rgba(230,236,255,.55)', 9);
  }
  /* ---------------- DCL vivo (sensor de fuerzas) ----------------
     Cuerpo: la GRÚA completa (estructura + contrapeso + pluma) con la carga
     colgando de la punta. En el instante t:
       · Peso propio  P_g = m_g·g  aplicado en el CG de la grúa.
       · Peso contra- P_cw = m_cw·g  aplicado en el CG del contrapeso.
       · Tensión      T = m_c·(g + a_v)  que la carga ejerce EN LA PUNTA
         (hacia abajo; a_v = aceleración vertical del contenedor).
       · Reacción     N  concentrada EN EL BORDE DE VOLCAMIENTO A: en el
         límite de volcamiento la reacción del puente se concentra en el
         borde (el instante crítico se estudia ahí: N_A, y Στ_A = 0).
       · En caída libre la grúa ya no apoya ⇒ N = 0.
     El panel de momentos compara en vivo el momento VOLCANTE de la carga
     (m_c·g·R·cos θ(t), brazo horizontal desde A) contra el momento
     ESTABLE (fijo: grúa + contrapeso, cada uno con SU brazo desde A). */
  function acelVert(tt) {
    var dt = 0.05;
    function yC(tq) { var s = state(C, tq), gg = geom(s); return gira(s, gg.carga).y; }
    return (yC(tt + dt) - 2 * yC(tt) + yC(Math.max(0, tt - dt))) / (dt * dt);
  }
  function dibujarDCL(st) {
    var gg = geom(st);
    var pCg = px(gira(st, gg.cgGrua)), pCw = px(gira(st, gg.cgCw));
    var pTip = px(gira(st, gg.tip)), pA = px(gira(st, { x: 0, y: 0 }));
    var av = Math.max(-8, Math.min(8, acelVert(t)));
    var T = C.mcont * (G + av);
    var enAire = st.fase === 'caida' || st.fase === 'deriva';

    flecha(pCg.x, pCg.y, pCg.x, pCg.y + 30, '#ff7d7d', 'P grúa = ' + sig(C.mg * G) + ' N');
    flecha(pCw.x, pCw.y, pCw.x, pCw.y + 30, '#ff7d7d', 'P contrapeso = ' + sig(C.mcw * G) + ' N');
    flecha(pTip.x, pTip.y, pTip.x, pTip.y + 26, '#ffd489', 'T carga = ' + sig(T) + ' N');
    if (enAire) {
      texto('en caída: la grúa no apoya (N = 0)', pA.x + 8, pA.y + 26, '#7ddcff', 9);
    } else {
      flecha(pA.x, pA.y, pA.x, pA.y - 34, '#7ddcff', 'N en A = ' + sig((C.mg + C.mcw) * G + T) + ' N');
    }

    /* panel de momentos sobre A (vivo) */
    var tauL = C.mcont * G * C.R * Math.cos(rad(st.thT));
    var w2 = Math.min(330, W * 0.46), h2 = 86;
    var P = { x: 12, y: H - h2 - 12, w: w2, h: h2 };
    ctx.fillStyle = 'rgba(10,15,30,.92)'; ctx.fillRect(P.x, P.y, P.w, P.h);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(230,236,255,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(P.x, P.y, P.w, P.h); ctx.setLineDash([]);
    texto('DCL · MOMENTOS SOBRE EL BORDE A (instante t)', P.x + 8, P.y + 12, 'rgba(230,236,255,.65)', 10);
    var alza = tauL >= C.tauEst;
    texto('volcante (carga):  τ = ' + sig(tauL) + ' N·m', P.x + 8, P.y + 30, alza ? '#ff7d7d' : '#ffd489', 9);
    texto('estabilizante (grúa + contrapeso):  τ = ' + sig(C.tauEst) + ' N·m', P.x + 8, P.y + 45, '#57e0c8', 9);
    texto('brazo de la carga = R·cos ' + 'θ = ' + num(C.R * Math.cos(rad(st.thT)), 1) + ' m', P.x + 8, P.y + 60, 'rgba(230,236,255,.6)', 9);
    texto(alza ? '¡LÍMITE SOBREPASADO · volcamiento inminente!' : 'dentro del límite estático', P.x + 8, P.y + 75, alza ? '#ff7d7d' : 'rgba(230,236,255,.55)', 9);
  }

  function dibujarPanel() {
    var st = state(C, t);
    var w2 = Math.min(330, W * 0.46), h2 = 34;
    var P = { x: 12, y: 78, w: w2, h: h2 };
    ctx.fillStyle = 'rgba(10,15,30,.92)'; ctx.fillRect(P.x, P.y, P.w, P.h);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(230,236,255,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(P.x, P.y, P.w, P.h); ctx.setLineDash([]);
    texto(faseTexto(st), P.x + 8, P.y + 12, '#ffd489', 9);
    texto('presión sobre A = posición final de la carga', P.x + 8, P.y + 25, 'rgba(230,236,255,.55)', 8);
  }

  /* ---------------- instrumentos ---------------- */
  function toast(msg) {
    var el = $('toast'); el.textContent = msg; el.hidden = false;
    clearTimeout(el._tt); el._tt = setTimeout(function () { el.hidden = true; }, 4200);
  }
  function registrar(kind, valor1) {
    med[kind] = valor1;
    var et = { R: ['med-R', num(valor1, 1) + ' m'], th: ['med-th', num(valor1, 1) + '°'], d: ['med-d', num(valor1, 1) + ' m'] }[kind];
    $(et[0]).innerHTML = ' ' + et[1] + ' ';
    $(et[0]).style.color = '#57e0c8';
    $('med-mu').textContent = num(C.mcont, 0) + ' kg';
    $('ficha-estado').textContent = 'Diligencia registrada (' + ['R', 'th', 'd'].filter(function (k) { return med[k] !== null; }).length + '/3). ' +
      (med.R !== null && med.th !== null && med.d !== null ? 'Informe pericial liberado.' : 'Faltan mediciones.');
    if (med.R !== null && med.th !== null && med.d !== null && typeof liberarInforme === 'function') liberarInforme();
  }
  function imanCercano(wx, wy, tol) {
    var mejor = null, dm = 1e9;
    imanes().forEach(function (M2) {
      var d2 = Math.hypot(M2.x - wx, M2.y - wy);
      if (d2 < dm) { dm = d2; mejor = M2; }
    });
    return dm <= (tol || 6) ? mejor : null;
  }
  function soltarCinta() {
    if (!cinta || !cinta.a.mag || !cinta.b.mag) { toast('La cinta necesita dos puestos topográficos (imanes).'); return; }
    var ids = [cinta.a.mag.id, cinta.b.mag.id].sort().join('-');
    var md = Math.hypot(cinta.b.x - cinta.a.x, cinta.b.y - cinta.a.y);
    if (ids === 'A-O') {
      registrar('R', Math.round(md * 10) / 10);
      toast('Diligencia registrada: distancia punta de pluma → borde de volcamiento = ' + num(Math.round(md * 10) / 10, 1) + ' m.');
    } else if (ids === 'P1-P2') {
      registrar('d', Math.round(md * 10) / 10);
      toast('Diligencia registrada: brazo del contrapeso = ' + num(Math.round(md * 10) / 10, 1) + ' m.');
    } else toast('Medición libre (' + num(md, 1) + ' m) · para el expediente sirve O→A (punta → borde de volcamiento) o P₁→P₂ (brazo del contrapeso).');
  }

  /* ---- eventos de instrumentos sobre el lienzo ---- */
  function elegirHerr(h2) {
    herramienta = herramienta === h2 ? null : h2;
    [['btn-cinta', 'cinta'], ['btn-transportador', 'transportador'], ['btn-sensor', 'sensor']].forEach(function (par) {
      $(par[0]).setAttribute('aria-pressed', herramienta === par[1] ? 'true' : 'false');
    });
    if (herramienta === 'cinta') { cinta = null; $('her-ayuda').textContent = 'Cinta: toque un puesto topográfico (O, A, P₁, P₂) y arrastre hasta otro; al soltar se registra la diligencia.'; }
    else if (herramienta === 'transportador') { trans = { brazo: 0 }; dibujar(); $('her-ayuda').textContent = 'Transportador: en el alzado C–C, arrastre el brazo amarillo hasta alinearse con la pluma. Al acercarse, se engancha y registra θ.'; }
    else if (herramienta === 'sensor') { $('her-ayuda').textContent = 'Sensor: haga clic sobre el contenedor o el centro de gravedad para ver el DCL vivo del instante elegido con el barril.'; }
    else $('her-ayuda').textContent = 'Elija un instrumento y arrástrelo sobre el alzado. Los imanes lo enganchan a los puestos topográficos.';
  }
  function objetivBrazo() { return C.th; }   // brazo del transportador alineado con la pluma (alzado C–C)
  function alBajar(ev) {
    var p = posEnCanvas(ev);
    if (herramienta === 'cinta') {
      ev.preventDefault();
      var w = { x: (p.sx - ox) / escala, y: (oy - p.sy) / escala };
      var im = imanCercano(w.x, w.y, 8);
      cinta = { a: { x: im ? im.x : w.x, y: im ? im.y : w.y, mag: im }, b: { x: w.x, y: w.y, mag: null } };
      dibujar();
    } else if (herramienta === 'transportador') {
      ev.preventDefault();
      var g = geomCorte();
      trans = trans || { brazo: 0 };
      trans.brazo = Math.max(0, Math.min(180, deg(Math.atan2(g.V.y - p.sy, p.sx - g.V.x))));
      if (Math.abs(trans.brazo - objetivBrazo()) < 5) trans.brazo = objetivBrazo();
      dibujar();
    } else if (herramienta === 'sensor') {
      var st = state(C, t), gg = geom(st);
      var pc = px(gira(st, gg.carga)), pg = px(gira(st, gg.cgGrua));
      if (Math.hypot(pc.x - p.sx, pc.y - p.sy) < 42 || Math.hypot(pg.x - p.sx, pg.y - p.sy) < 42) { dclActivo = !dclActivo; dibujar(); }
      else toast('El sensor debe apuntar al contenedor o al centro de gravedad de la grúa.');
    }
  }
  function alMover(ev) {
    if (!herramienta) return;
    var p = posEnCanvas(ev);
    if (herramienta === 'cinta' && cinta) {
      ev.preventDefault();
      var w = { x: (p.sx - ox) / escala, y: (oy - p.sy) / escala };
      var im = imanCercano(w.x, w.y, 8);
      cinta.b = { x: im ? im.x : w.x, y: im ? im.y : w.y, mag: im };
      dibujar();
    } else if (herramienta === 'transportador' && trans) {
      ev.preventDefault();
      var g = geomCorte();
      var ang = Math.max(0, Math.min(180, deg(Math.atan2(g.V.y - p.sy, p.sx - g.V.x))));
      if (Math.abs(ang - objetivBrazo()) < 5) ang = objetivBrazo();
      trans.brazo = ang;
      dibujar();
    }
  }
  function alSubir() {
    if (herramienta === 'cinta' && cinta) soltarCinta();
    else if (herramienta === 'transportador' && trans) {
      if (Math.abs(trans.brazo - objetivBrazo()) < 0.05) {
        registrar('th', Math.round(C.th * 10) / 10);
        toast('Diligencia registrada: ángulo de la pluma θ = ' + num(Math.round(C.th * 10) / 10, 1) + '° (brazo enganchado).');
      } else {
        toast('Brazo a ' + num(trans.brazo, 1) + '° sobre el puente · alínelo con la pluma del alzado C–C: el imán lo engancha al acercarse.');
      }
    }
  }

  /* ---------------- barril de tiempo ---------------- */
  function faseTexto(st) {
    return st.fase === 'maniobra' ? 'maniobra de izaje · la pluma baja a su posición final'
      : st.fase === 'volcamiento' ? 'VOLCAMIENTO · la grúa gira hacia el mar sobre A'
      : st.fase === 'caida' ? 'caída de la grúa al mar'
      : 'restos a flote · balanceo amortiguado';
  }
  function puntRapidez(C2, tt) {                 // rapidez de la punta de la pluma (km/h)
    var a = geom(state(C2, Math.max(0, tt - 0.03))).tip, b = geom(state(C2, tt)).tip;
    var aa = gira(state(C2, Math.max(0, tt - 0.03)), a), bb = gira(state(C2, tt), b);
    return Math.hypot(bb.x - aa.x, bb.y - aa.y) / 0.03 * 3.6;
  }
  function pintarLecturas() {
    var st = state(C, t);
    $('lect-t').textContent = 't = ' + num(t, 2) + ' s';
    $('lect-v').textContent = 'v = ' + num(puntRapidez(C, t), 0) + ' km/h';
    $('lect-fase').textContent = faseTexto(st);
    var fr = Math.max(0, Math.min(1, t / C.T));
    $('tapo').style.left = (fr * 100) + '%';
    $('via-lleno').style.width = (fr * 100) + '%';
    $('marca-critica').style.left = (C.t1 / C.T * 100) + '%';
    var via = $('via');
    via.setAttribute('aria-valuemax', num(C.T, 1));
    via.setAttribute('aria-valuenow', num(t, 2));
    $('slowmo').hidden = !((Math.abs(t - C.t1) < 0.5) || velo < 1);
  }
  function tic(ts) {
    if (!jugando) return;
    if (!ultimo) ultimo = ts;
    var dt = Math.min(0.05, (ts - ultimo) / 1000); ultimo = ts;
    var slow = Math.abs(t - C.t1) < 0.5 ? 0.25 : 1; // cámara lenta narrativa del patrón
    t = Math.min(C.T, t + dt * velo * slow);
    if (t >= C.T) { jugando = false; iconosPlay(); }
    pintarLecturas(); dibujar(); raf = requestAnimationFrame(tic);
  }
  function iconosPlay() { $('ico-play').hidden = jugando; $('ico-pausa').hidden = !jugando; }
  function setT(nuevo) { t = Math.max(0, Math.min(C.T, nuevo)); pintarLecturas(); dibujar(); }

  function posEnCanvas(ev) {
    var r = cv.getBoundingClientRect();
    var cx = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
    var cy = (ev.touches ? ev.touches[0].clientY : ev.clientY) - r.top;
    return { sx: cx * (W / r.width), sy: cy * (H / r.height) };
  }
  function viaT(ev) {
    var r = $('via').getBoundingClientRect();
    var x = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width;
    jugando = false; iconosPlay();
    setT(Math.max(0, Math.min(1, x)) * C.T);
  }

  function init() {
    cv = $('cv'); ctx = cv.getContext('2d');
    function medirLienzo() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth; H = Math.max(340, Math.min(440, Math.round(W * 0.54)));
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.height = H + 'px';
      dibujar();
    }
    window.addEventListener('resize', medirLienzo);

    $('btn-play').addEventListener('click', function () {
      if (t >= C.T) t = 0;
      jugando = !jugando; ultimo = 0; iconosPlay();
      if (jugando) raf = requestAnimationFrame(tic); else cancelAnimationFrame(raf);
    });
    $('btn-reset-t').addEventListener('click', function () { jugando = false; iconosPlay(); setT(0); });
    Array.prototype.forEach.call(document.querySelectorAll('.btn-velo'), function (b) {
      b.addEventListener('click', function () {
        velo = parseFloat(b.getAttribute('data-velo'));
        Array.prototype.forEach.call(document.querySelectorAll('.btn-velo'), function (o) { o.classList.toggle('activo', o === b); });
      });
    });
    var via = $('via');
    via.addEventListener('pointerdown', function (ev) { via.setPointerCapture(ev.pointerId); viaT(ev); });
    via.addEventListener('pointermove', function (ev) { if (ev.buttons) viaT(ev); });
    via.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight') { setT(t + 0.1); ev.preventDefault(); }
      if (ev.key === 'ArrowLeft') { setT(t - 0.1); ev.preventDefault(); }
    });
    $('btn-cinta').addEventListener('click', function () { elegirHerr('cinta'); });
    $('btn-transportador').addEventListener('click', function () { elegirHerr('transportador'); });
    $('btn-sensor').addEventListener('click', function () { elegirHerr('sensor'); dclActivo = herramienta === 'sensor'; dibujar(); });
    cv.addEventListener('pointerdown', alBajar);
    cv.addEventListener('pointermove', alMover);
    cv.addEventListener('pointerup', alSubir);
    Array.prototype.forEach.call(document.querySelectorAll('.btn-entregar'), function (b) {
      b.addEventListener('click', function () { entregar(b.getAttribute('data-parte')); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.btn-pista'), function (b) {
      b.addEventListener('click', function () { pista(b.getAttribute('data-parte')); });
    });
    $('btn-firmar').addEventListener('click', firmar);
    var slCtf = $('ctf-th'); if (slCtf) slCtf.addEventListener('input', actualizarCtf);
    $('btn-reabrir').addEventListener('click', nuevoExpediente);

    C = generarCaso((Date.now() & 0xffffffff) >>> 0);
    if ($('ctf-th')) $('ctf-th').value = Math.round(C.th);
    actualizarCtf();
    $('ficha-mcont').textContent = num(C.mcont, 0) + ' kg';
    $('ficha-mgrua').textContent = num(C.mg, 0) + ' kg · CG a ' + num(C.xg, 1) + ' m del eje';
    $('ficha-mcw').textContent = num(C.mcw, 0) + ' kg';
    $('ficha-masa').textContent = num(C.mcont, 0) + ' kg (contenedor)';
    medirLienzo();
    pintarLecturas();
  }

  /* ---------------- informe pericial (a)(b)(c) encadenado ---------------- */
  function liberarInforme() {
    $('pep-candado').hidden = true; $('pep').hidden = false;
    $('p-mcont').textContent = num(C.mcont, 0) + ' kg';
    $('p-mcont2').textContent = num(C.mcont, 0) + ' kg';
    $('p-grua').textContent = num(C.mg, 0) + ' kg';
    $('p-cg').textContent = num(C.xg, 1) + ' m';
    $('p-cw').textContent = num(C.mcw, 0) + ' kg';
    $('p-R').textContent = num(med.R, 1) + ' m';
    $('p-th').textContent = num(med.th, 1) + '°';
    $('p-d').textContent = num(med.d, 1) + ' m';
  }
  function parseNum(s) {
    if (s == null) return NaN;
    return parseFloat(String(s).trim().replace(',', '.'));
  }
  /* Magnitudes del informe TODO con brazos tomados desde A (borde de
     volcamiento): brazo grúa = x_cg + 2,2 · brazo contrapeso = d + 2,2. */
  function esperados() {
    var a = G * (C.mg * (C.xg + EJE_A) + C.mcw * (med.d + EJE_A));   // (a) N·m
    var b = a / (G * med.R * Math.cos(rad(med.th)));                 // (b) kg
    return { a: a, b: b, c1: C.mcont - b, c2: 2 * b };
  }
  function erroresDe(parte, E) {
    var cosT = Math.cos(rad(med.th));
    var tauEje = G * (C.mg * C.xg + C.mcw * med.d);
    if (parte === 'a') return [
      { v: tauEje, t: 'Ese es el momento alrededor del EJE de la grúa. El volcamiento gira alrededor del BORDE DE VOLCAMIENTO A: el eje está 2,2 m de A hacia el contrapeso, así que cada brazo horizontal crece 2,2 m.' },
      { v: G * C.mg * (C.xg + EJE_A), t: 'Olvidó sumar el contrapeso a lo estabilizante: τ_est = m_grúa·g·(x_cg + 2,2) + m_cw·g·(d + 2,2).' },
      { v: (C.mg + C.mcw) * G, t: 'Eso es una FUERZA (el peso total, en N). Confundió fuerza con torque: un momento es fuerza × brazo horizontal, medido desde A (N·m).' },
      { v: C.mg * (C.xg + EJE_A) + C.mcw * (med.d + EJE_A), t: 'Puso las MASAS en la ecuación en vez de los PESOS (kg con N): las fuerzas son pesos ⇒ multiplicar por g = 9,8 m/s².' }
    ];
    if (parte === 'b') return [
      { v: tauEje / (G * med.R * cosT), t: 'Repitió el error del eje: usó los brazos desde el eje de la grúa en vez de desde el borde de volcamiento A (a cada brazo le faltan 2,2 m).' },
      { v: E.a / (G * med.R), t: 'Olvidó el cos θ del brazo de la carga: al colgar vertical, su brazo sobre A es la proyección HORIZONTAL de la distancia medida, R·cos θ, no R.' },
      { v: G * C.mg * (C.xg + EJE_A) / (G * med.R * cosT), t: 'Olvidó sumar el contrapeso a lo estabilizante; sin contrapeso la grúa admite mucho menos.' },
      { v: E.b * G, t: 'Eso es el PESO máximo en N (kg con N). La consigna pide la MASA máxima del contenedor: divide entre g.' }
    ];
    return [
      { v: E.b - C.mcont, t: 'Invirtió la resta (le dio negativo): el exceso es masa real − masa máxima = ' + num(E.c1, 2) + ' kg.' },
      { v: C.mcont, t: 'Esa es la masa REAL del contenedor, no el exceso. El exceso es lo que rebasa el límite: masa real − masa máxima.' },
      { v: (C.mcont - E.b) / E.b * 100, t: 'Eso es un PORCENTAJE. La consigna (i) pide kilogramos (kg con N: aquí no convierta a N, piden kg).' },
      { v: E.c1 * G, t: 'Convirtió el exceso a newton (multiplicó por g). La consigna pide kg: masas, no pesos.' },
      { v: E.c2, t: 'Esa es la masa máxima a MITAD de pluma (parte ii). La (i) pide cuánto excedía la carga real a plena punta.' }
    ];
  }
  function pistasDe(parte, E) {
    var thS = num(med.th, 1), RS = num(med.R, 1), dS = num(med.d, 1), xgS = num(C.xg, 1);
    if (parte === 'a') return [
      'Modelo: tome la grúa entera (estructura + contrapeso) como cuerpo rígido y gírela en torno al borde de volcamiento A. En el límite de volcamiento la reacción del puente se concentra en A y todos los momentos se toman AHÍ.',
      'Brazos horizontales DESDE A: el eje de giro está 2,2 m de A hacia el contrapeso ⇒ brazo del CG de la grúa = ' + xgS + ' + 2,2 = ' + num(C.xg + EJE_A, 1) + ' m; brazo del contrapeso = d + 2,2 = ' + dS + ' + 2,2 = ' + num(med.d + EJE_A, 1) + ' m.',
      'Estabilizan el peso propio y el contrapeso: τ_est = m_grúa·g·(x_cg + 2,2) + m_cw·g·(d + 2,2).',
      'Con los datos de la escena: τ_est = ' + num(C.mg, 0) + '·9,8·' + num(C.xg + EJE_A, 1) + ' + ' + num(C.mcw, 0) + '·9,8·' + num(med.d + EJE_A, 1) + ' = ' + num(E.a, 3) + ' N·m.'
    ];
    if (parte === 'b') return [
      'Modelo: la carga cuelga VERTICAL desde la punta de la pluma. Su brazo sobre A no es la distancia inclinada R sino su proyección horizontal: R·cos θ (con θ el ángulo de la pluma sobre el suelo, ' + thS + '°).',
      'Estado límite (grúa a punto de volcar): τ_volcante = τ_est ⇒ m·g·R·cos θ = valor de (a). Ahí la masa es la máxima.',
      'Despeje: m_máx = τ_est / (g·R·cos θ) = ' + num(E.a, 3) + ' / (9,8·' + RS + '·cos ' + thS + '°).',
      'Resultado: m_máx = ' + num(E.b, 3) + ' kg a ' + RS + ' m del borde de volcamiento.'
    ];
    return [
      'Modelo: encadene — la (b) es el límite a plena punta; la carga real del manifiesto es ' + num(C.mcont, 0) + ' kg.',
      '(i) exceso = masa real − masa máxima = ' + num(C.mcont, 0) + ' − ' + num(E.b, 2) + ' = ' + num(E.c1, 2) + ' kg.',
      '(ii) a mitad de pluma el brazo es (R/2)·cos θ ⇒ m_máx(R/2) = τ_est / (g·(R/2)·cos θ) = 2·m_máx = ' + num(E.c2, 2) + ' kg.',
      'Compare: ' + num(E.c2, 0) + ' kg > ' + num(C.mcont, 0) + ' kg ⇒ a mitad de pluma la MISMA carga no habría volcado: le sobraba margen.'
    ];
  }
  function correcto(parte) {
    var E = esperados();
    var campos = parte === 'c' ? [['in-c1', 'c1'], ['in-c2', 'c2']] : [['in-' + parte, parte]];
    return campos.every(function (cf) {
      var val = parseNum($(cf[0]).value);
      return isFinite(val) && Math.abs(val - E[cf[1]]) <= 0.02 * Math.abs(E[cf[1]]);
    });
  }
  function entregar(parte) {
    var orden = { a: [], b: ['a'], c: ['a', 'b'] }[parte];
    for (var i = 0; i < orden.length; i++) {
      if (!resuelto[orden[i]]) {
        $('fb-' + parte).innerHTML = '<em>Encadenado: resuelva primero la parte (' + orden[i] + ').</em>';
        return;
      }
    }
    var fb = $('fb-' + parte);
    if (resuelto[parte]) { fb.innerHTML = '<em>Esta parte ya quedó resuelta.</em>'; return; }
    intentos[parte]++;
    var E = esperados();
    if (correcto(parte)) {
      resuelto[parte] = true;
      var extra = parte === 'c'
        ? ' ✓ (i) excedía en ' + num(E.c1, 2) + ' kg · (ii) a mitad de pluma admite ' + num(E.c2, 2) + ' kg'
        : ' ✓ ' + num(E[parte], 3) + (parte === 'a' ? ' N·m' : ' kg') + ' · correcto al intento ' + intentos[parte];
      fb.innerHTML = '<strong>Correcto.</strong>' + extra;
      fb.style.color = '#57e0c8';
      if (parte === 'a') $('in-b').disabled = false;
      if (parte === 'b') { $('in-c1').disabled = false; $('in-c2').disabled = false; }
      if (resuelto.a && resuelto.b && resuelto.c) $('btn-firmar').disabled = false;
      return;
    }
    var lista = erroresDe(parte, E);
    var val = parseNum($('in-' + (parte === 'c' ? 'c1' : parte)).value);
    var pillado = null;
    lista.forEach(function (er) {
      if (isFinite(val) && Math.abs(val - er.v) <= 0.025 * Math.max(Math.abs(er.v), 1e-6)) pillado = er;
    });
    if (pillado) fb.innerHTML = '<strong>Casi… pero no.</strong> ' + pillado.t;
    else if (intentos[parte] >= 2) fb.innerHTML = '<strong>No cierra con la física.</strong> ' + pistasDe(parte, E).slice(-1)[0];
    else fb.innerHTML = '<strong>Ese número no se sostiene.</strong> Revise las pistas (botón «Pista») y los datos que usted midió.';
    fb.style.color = '#ff9d9d';
  }
  function pista(parte) {
    var cont = $('pistas-' + parte);
    var ps = pistasDe(parte, esperados());
    var usadas = cont.getAttribute('data-n') ? parseInt(cont.getAttribute('data-n'), 10) : 0;
    if (usadas >= ps.length) { cont.hidden = false; return; }
    var p = document.createElement('p');
    p.innerHTML = '<strong>Paso ' + (usadas + 1) + '.</strong> ' + ps[usadas];
    cont.appendChild(p);
    cont.hidden = false;
    cont.setAttribute('data-n', usadas + 1);
  }

  /* ---------------- firma y veredicto ---------------- */
  /* A6 · dónde se desvió: efecto AISLADO de cada diligencia discrepante sobre (a)/(b)/(c).
     Recalcula con el mismo esperados() del motor, dejando las otras diligencias en su valor oficial. */
  function esperadosCon(R, th, d) { var m0 = med; med = { R: R, th: th, d: d }; var E = esperados(); med = m0; return E; }
  /* ---- ¿y si…?: ángulo final de la pluma en vivo (A8; contrafáctico, no entra en el informe) ---- */
  function actualizarCtf() {
    var sl = $('ctf-th'); if (!sl || !C) return;
    var th = parseFloat(sl.value), mMax = C.tauEst / (G * C.R * Math.cos(rad(th))), dM = mMax - C.bMaxTrue;   // radio de la cinta O→A fijo
    $('ctf-th-v').textContent = num(th, 0);
    $('ctf-out').innerHTML = 'Masa máxima a plena punta = <strong>' + fmt(mMax) + ' kg</strong> · contenedor = ' + fmt(C.mcont) + ' kg · ' +
      (C.mcont > mMax ? 'supera la capacidad: vuelca' : 'dentro de la capacidad') + ' · Δ vs real = ' +
      (dM >= 0 ? '+' : '') + fmt(dM) + ' kg (' + (dM >= 0 ? '+' : '') + num(100 * dM / C.bMaxTrue, 1) + ' %).';
  }

  function fmt(x) { var s = num(Number(x.toPrecision(4)), 4), p = s.split(','); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return p.join(','); }
  function desvioTexto(filas, claves) {
    var DONDE = {"R": "la cinta se tendió desde el eje de la grúa en vez de desde el borde de volcamiento A, o con la punta mal ubicada", "th": "el transportador se alineó sin la inclinación real de la pluma sobre el suelo", "d": "la cinta P₁→P₂ se midió desde el eje en vez de desde el contrapeso"};
    var of = {}, us = {};
    filas.forEach(function (f, i) { of[claves[i]] = f[2]; us[claves[i]] = f[1]; });
    var E0 = esperadosCon(of.R, of.th, of.d);
    var partes = [['a', 'parte (a)'], ['b', 'parte (b)'], ['c1', 'parte (c)(i)'], ['c2', 'parte (c)(ii)']].filter(function (p) { return E0[p[0]] !== undefined; });
    var out = '';
    filas.forEach(function (f, i) {
      var k = claves[i];
      if (Math.abs(f[1] - f[2]) / f[2] <= 0.05) return;
      var sol = { R: of.R, th: of.th, d: of.d }; sol[k] = us[k];
      var E1 = esperadosCon(sol.R, sol.th, sol.d);
      var lista = partes.map(function (p) {
        var dif = (E1[p[0]] - E0[p[0]]) / E0[p[0]] * 100;
        if (Math.abs(dif) < 0.05) return p[1] + ': sin efecto';
        return p[1] + ': ' + fmt(E1[p[0]]) + ' en vez de ' + fmt(E0[p[0]]) + ' (' + (dif >= 0 ? '+' : '') + num(dif, 1) + ' %)';
      }).join('; ');
      out += '<li><strong>' + f[0] + '</strong> — causa probable: ' + DONDE[k] + '. Efecto aislado: ' + lista + '.</li>';
    });
    if (!out) return '';
    return '<p><strong>Dónde se desvió.</strong> Cada diligencia discrepante, con las demás en su valor oficial:</p><ul>' + out + '</ul>';
  }
  function firmar() {
    var secV = $('sec-veredicto'); secV.hidden = false;
    var filas = [
      ['Distancia punta de pluma → borde de volcamiento', med.R, C.R, ' m'],
      ['Ángulo de la pluma sobre el suelo', med.th, C.th, '°'],
      ['Brazo del contrapeso', med.d, C.d, ' m']
    ];
    var todoBien = true, txt = '<p><strong>Cotejo con el registro de pluma del Complejo.</strong> Sus diligencias frente a la medición oficial de la escena:</p><ul>';
    filas.forEach(function (f) {
      var desv = Math.abs(f[1] - f[2]) / f[2];
      var bien = desv <= 0.05;
      if (!bien) todoBien = false;
      txt += '<li>' + f[0] + ': usted ' + num(f[1], 1) + f[3] + ' · oficial ' + num(f[2], 1) + f[3] +
        ' — <strong>' + (bien ? 'coincide' : 'discrepa') + '</strong> (' + num(desv * 100, 1) + ' %)</li>';
    });
    txt += '</ul>';
    txt += desvioTexto(filas, ['R','th','d']);
    var tauCarga = C.mcont * G * C.R * Math.cos(rad(C.th));
    var exceso = C.mcont - C.bMaxTrue;
    var mMax2 = 2 * C.bMaxTrue;
    txt += '<p><strong>Lo que pasó.</strong> El contenedor del manifiesto pesaba ' + num(C.mcont, 0) + ' kg y colgaba de la punta de la pluma, a ' + num(C.R, 1) + ' m del borde de volcamiento con la pluma a ' + num(C.th, 0) + '°. ' +
      'Su momento volcante sobre el borde A era m_c·g·R·cos θ = ' + sig(tauCarga) + ' N·m, mientras que grúa y contrapeso solo estabilizaban con ' + sig(C.tauEst) + ' N·m: ' +
      'el límite estaba superado en ' + num(exceso, 0) + ' kg de carga (' + num(exceso / C.bMaxTrue * 100, 1) + ' % por encima de la masa máxima izable). ' +
      'Durante la maniobra la pluma bajó desde una posición más erguida (brazo menor) y el margen se fue reduciendo a cada grado: al llegar a la posición final, el momento volcante de la carga superó al estabilizante y la grúa comenzó a girar hacia el mar sobre A. El volcamiento empieza cuando el momento volcante supera al estabilizante; no hizo falta una causa externa. ' +
      'El error de origen no fue dinámico: era un error de composición de momentos — la carga real no cabía a esa distancia, ni con el contrapeso a plomo.</p>';
    if (C.mcont <= mMax2) {
      txt += '<p><strong>¿Y a mitad de pluma?</strong> No habría volcado. Con la carga colgada a ' + num(C.R / 2, 1) + ' m del borde A (brazo ' + num(C.R / 2 * Math.cos(rad(C.th)), 1) + ' m), la masa máxima era ' + num(mMax2, 0) + ' kg — más que los ' + num(C.mcont, 0) + ' kg del manifiesto —: el mismo contenedor a media pluma quedaba dentro del límite.</p>';
    } else {
      txt += '<p><strong>¿Y a mitad de pluma?</strong> Habría volcado igual: a media pluma el límite era ' + num(mMax2, 0) + ' kg y la carga real era ' + num(C.mcont, 0) + ' kg.</p>';
    }
    txt += '<p><strong>Veredicto.</strong> El volcamiento de la grúa del muelle se explica por sobrepaso del momento estabilizante alrededor del borde de volcamiento: ' +
      'la carga ' + num(C.mcont, 0) + ' kg excedía en ' + num(exceso, 0) + ' kg la masa máxima de ' + num(C.bMaxTrue, 0) + ' kg a la distancia medida. ' +
      'Volcó donde debía volcar una grúa así de cargada: contra su borde de sotavento, hacia el mar.</p>';
    $('veredicto-texto').innerHTML = txt;
    $('sello-final').hidden = !todoBien;
    $('sello-reabierto').hidden = todoBien;
    $('ficha-estado').textContent = todoBien ? 'Informe firmado · informe aprobado.' : 'Informe firmado · caso reabierto por discrepancia en las mediciones.';
    $('btn-firmar').disabled = true;
    secV.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function nuevoExpediente() {
    gen++; t = 0; jugando = false; iconosPlay();
    C = generarCaso((Date.now() ^ (gen * 2654435761)) >>> 0);
    med = { R: null, th: null, d: null };
    intentos = { a: 0, b: 0, c: 0 };
    resuelto = { a: false, b: false, c: false };
    cinta = null; trans = null; dclActivo = false; herramienta = null;
    ['btn-cinta', 'btn-transportador', 'btn-sensor'].forEach(function (id) { $(id).setAttribute('aria-pressed', 'false'); });
    ['med-R', 'med-th', 'med-d'].forEach(function (id) { $(id).textContent = ' — '; $(id).style.color = ''; });
    $('med-mu').textContent = ' — ';
    $('ficha-mcont').textContent = num(C.mcont, 0) + ' kg';
    $('ficha-mgrua').textContent = num(C.mg, 0) + ' kg · CG a ' + num(C.xg, 1) + ' m del eje';
    $('ficha-mcw').textContent = num(C.mcw, 0) + ' kg';
    $('ficha-masa').textContent = num(C.mcont, 0) + ' kg (contenedor)';
    $('ficha-estado').textContent = 'Expediente en instrucción · esperando diligencias de medición.';
    $('gen-exp').textContent = 'generación ' + gen;
    $('pep').hidden = true; $('pep-candado').hidden = false;
    ['a', 'b', 'c'].forEach(function (k) {
      $('pistas-' + k).hidden = true; $('pistas-' + k).innerHTML = ''; $('pistas-' + k).setAttribute('data-n', 0);
      $('fb-' + k).innerHTML = '';
    });
    $('in-a').value = ''; $('in-b').value = ''; $('in-c1').value = ''; $('in-c2').value = '';
    $('in-b').disabled = true; $('in-c1').disabled = true; $('in-c2').disabled = true;
    $('btn-firmar').disabled = true;
    $('sec-veredicto').hidden = true;
    if ($('ctf-th')) $('ctf-th').value = Math.round(C.th);
    actualizarCtf();
    pintarLecturas(); dibujar();
  }

  /* hook mínimo de QA (solo lectura para el arnés caso03/qa_caso03.py)
     Convención del arnés: med = {R: cinta O→A, th: ángulo del transportador,
     d: cinta P₁→P₂} · corte().th es el ángulo del BRAZO del transportador. */
  window.__caso03 = {
    med: function () { return { R: med.R, th: med.th, d: med.d }; },
    imanesPx: function () { return imanes().map(function (M2) { var p = px(M2); return { id: M2.id, x: p.x, y: p.y }; }); },
    corte: function () { var g = geomCorte(); return { V: { x: g.V.x, y: g.V.y }, r: Math.max(6, Math.min(46, g.L * 0.4)), th: C.th }; },
    esperados: function () { return esperados(); },
    caso: function () { return { R: C.R, th: C.th, d: C.d, mcont: C.mcont, mg: C.mg, mcw: C.mcw, t1: C.t1, T: C.T }; },
    firmado: function () { return !$('sec-veredicto').hidden; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
