/* =====================================================================
   EXPEDIENTES · Caso 01 «La curva de la Alameda» — MOTOR (caso01.js)
   Prototipo autocontenido · cero dependencias · español neutro · g=9,8.

   FÍSICA (todo determinista: state(t) para cualquier instante):
   · Geometría: la calzada llega por el oeste y empieza a curvar al norte
     (centro O, radio R). El vehículo NO toma la curva: entra a la curvatura
     por encima de la rapidez segura y pierde adherencia AHÍ (t₁ = instante
     crítico = inicio de las huellas). Sigue recto por la tangente (v⃗ inicial
     ya definida) con ruedas bloqueadas hasta detenerse en la berma.
   · Frenada/derrape rectilíneo: con ruedas bloqueadas el roce cinético es
     f = μ·N = μ·m·g y apunta contra v⃗ → a = −μ·g.
       v(τ) = v₀ − μ·g·τ      s(τ) = v₀·τ − ½·μ·g·τ²      (τ = t − t₁)
       detención: τ₂ = v₀/(μ·g)   →   d = v₀² / (2·μ·g)   →   v₀ = √(2·μ·g·d)
     (½·m·v₀² = trabajo del roce = μ·m·g·d)
   · Curva peraltada al límite de derrape hacia AFUERA (roce hacia abajo de
     la pendiente, f = μ·N). Ejes: y vertical, x radial hacia el centro:
       vertical: N·cos θ − f·sen θ − m·g = 0
       radial:   N·sen θ + f·cos θ = m·v²/R
     Con f = μ·N y dividiendo:
       v²/(g·R) = (sen θ + μ·cos θ)/(cos θ − μ·sen θ) = (tan θ + μ)/(1 − μ·tan θ)
       → v_máx = √( g·R·(tan θ + μ) / (1 − μ·tan θ) )
     Casos límite: θ=0 → √(μ·g·R) (curva plana) · μ=0 → √(g·R·tan θ) (lisa).
   · DCL vivo (corte A–A): mientras adhiere (τ < t₁, en la recta de acceso el
     DCL muestra el cálculo de la curva con la v actual: N,f del sistema 2×2);
     durante el deslizamiento: P = m·g (vertical), N = m·g (aquí el tramo del
     derrape es plano), f = μ·N contra v⃗.
   ===================================================================== */
(function () {
  'use strict';
  var G = 9.8;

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

  /* ---------------- generación del caso ---------------- */
  function generarCaso(seed) {
    var r = rng(seed);
    var R = rango(r, 45, 90, 5);              // m · radio de la curvatura
    var th = rango(r, 4, 12, 0.5);            // ° · peralte
    var mu = rango(r, 0.25, 0.40, 0.05);      // roce pavimento mojado (cartel)
    var mu2 = Math.max(0.15, Number((mu - 0.10).toFixed(2)));  // lluvia intensa
    var m = rango(r, 1150, 1850, 50);         // kg
    var tt = Math.tan(rad(th));
    function vmax(muu) { return Math.sqrt(G * R * (tt + muu) / (1 - muu * tt)); }
    var vseg = vmax(mu);
    var f0 = rango(r, 1.15, 1.50, 0.05);      // la rapidez real era 15–50 % mayor
    var v0 = vseg * f0;
    var d = v0 * v0 / (2 * mu * G);           // m · huellas (≈45–130 m)
    var la = rango(r, 45, 80, 5);             // m · recta de acceso
    var t1 = la / v0;                         // s · instante crítico (entrada a la curva)
    var dt2 = v0 / (mu * G);                  // s · duración del deslizamiento
    var T = t1 + dt2 + 1.2;                   // horizonte del barril (con colchón)
    // escena en metros (plano: x al este, y al norte). E = entrada = (0,0)
    return {
      seed: seed, R: R, th: th, mu: mu, mu2: mu2, m: m,
      vseg: vseg, vseg2: vmax(mu2), f0: f0, v0: v0, d: d,
      la: la, t1: t1, dt2: dt2, T: T, tau2: t1 + dt2,
      O: { x: 0, y: R }, E: { x: 0, y: 0 }, P2: { x: d, y: 0 },
      A0: { x: -la, y: 0 },
      // arco «de la curva que se pierde al norte» (φ de −90° a −15° alrededor de O)
      phi0: -90, phi1: -15, phiA: -52.5
    };
  }

  /* ---------------- estado determinista ---------------- */
  function state(C, t) {
    if (t < 0) t = 0;
    if (t <= C.t1) {                       // acceso recto, adherido, v constante
      var x = -C.la + C.v0 * t;
      return { fase: 'acceso', x: x, y: 0, v: C.v0, s: 0, orient: 0 };
    }
    var tau = t - C.t1;
    if (tau >= C.dt2) return { fase: 'detenido', x: C.d, y: 0, v: 0, s: C.d, orient: 0 };
    var s = C.v0 * tau - 0.5 * mu_ag(C) * tau * tau;
    var v = C.v0 - mu_ag(C) * tau;
    return { fase: 'derrape', x: s, y: 0, v: Math.max(0, v), s: s, orient: 0 };
  }
  function mu_ag(C) { return C.mu * G; }

  /* ---------------- DOM ---------------- */
  var cv, ctx, W = 0, H = 0, dpr = 1;
  var C = null, gen = 1;
  var t = 0, jugando = false, velo = 1, raf = 0, ultimo = 0;
  var herramienta = null;                   // 'cinta' | 'transportador' | 'sensor'
  var cinta = null;                         // { a:{x,y,mag}, b:{x,y,mag} }
  var trans = null;                         // { brazo: rad } (vértice fijo en V)
  var dclActivo = false;
  var med = { R: null, th: null, d: null }; // 1 decimal, tal como los mostró el perito
  var intentos = { a: 0, b: 0, c: 0 };
  var resuelto = { a: false, b: false, c: false };

  /* imanes «puestos topográficos» (coords mundo metros) */
  function imanes() {
    return [
      { id: 'O', etiqueta: 'O · centro', x: C.O.x, y: C.O.y },
      { id: 'A', etiqueta: 'A · eje de calzada', x: C.O.x + C.R * Math.cos(rad(C.phiA)), y: C.O.y + C.R * Math.sin(rad(C.phiA)) },
      { id: 'P1', etiqueta: 'P₁ · inicio huellas', x: 0, y: 0 },
      { id: 'P2', etiqueta: 'P₂ · berma', x: C.d, y: 0 }
    ];
  }

  /* ============ mundo → píxeles (plano) ============ */
  var escala = 1, ox = 0, oy = 0;
  function medirMundo() {
    var xs = [-C.la - 8, C.d + 10, C.O.x + 12], ys = [-12, C.O.y + 8, 0];
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
    var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var hh = Math.max(220, H - 40);
    var pad = 18;
    escala = Math.min((W - 2 * pad) / (x1 - x0), (hh - 2 * pad) / (y1 - y0));
    if (!(escala > 0) || !isFinite(escala)) escala = 1;   // blindaje: lienzo colapsado
    ox = pad - x0 * escala + (W - 2 * pad - (x1 - x0) * escala) / 2;
    oy = (pad + (hh - 2 * pad - (y1 - y0) * escala) / 2) + (y1 * escala);
  }
  function px(p) { return { x: ox + p.x * escala, y: oy - p.y * escala }; }
  function mundoDe(sx, sy) { return { x: (sx - ox) / escala, y: (oy - sy) / escala }; }

  /* ============ dibujo ============ */
  function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function linea(x1, y1, x2, y2, c, w) {
    ctx.strokeStyle = c; ctx.lineWidth = w || 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function texto(s, x, y, c, px2, al) {
    ctx.fillStyle = c; ctx.font = (px2 || 11) + 'px system-ui,sans-serif';
    ctx.textAlign = al || 'left'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
  }

  function dibujar() {
    if (!C) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rect(0, 0, W, H, '#0a0f1e');
    medirMundo();
    var st = state(C, t);

    // --- luminarias nocturnas (glow ámbar) ---
    [[-C.la * 0.6, 6], [4, 7.5], [C.d * 0.55, 6.5]].forEach(function (p) {
      var q = px({ x: p[0], y: p[1] });
      var g2 = ctx.createRadialGradient(q.x, q.y, 2, q.x, q.y, 26);
      g2.addColorStop(0, 'rgba(255,196,92,.34)'); g2.addColorStop(1, 'rgba(255,196,92,0)');
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(q.x, q.y, 26, 0, 7); ctx.fill();
      texto('•', q.x, q.y, '#ffd489', 16, 'center');
    });

    // --- calzada (recta de acceso + arco de la curva) ---
    var wCalle = 7 * escala;
    ctx.lineCap = 'round';
    var a0 = px({ x: -C.la - 6, y: 0 }), a1 = px({ x: 0, y: 0 });
    ctx.strokeStyle = '#1c2438'; ctx.lineWidth = wCalle;
    ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.stroke();
    // arco de la curva alrededor de O (de phi0 a phi1)
    var cO = px(C.O);
    ctx.beginPath(); ctx.arc(cO.x, cO.y, Math.max(0.5, C.R * escala), rad(C.phi0), rad(C.phi1), false);
    ctx.stroke();
    // berma al este del punto de entrada (bajo las huellas)
    var b0 = px({ x: 0, y: 0 }), b1 = px({ x: C.d + 7, y: 0 });
    ctx.strokeStyle = '#232c44'; ctx.lineWidth = wCalle * 0.92;
    ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();
    // línea de eje punteada sobre el acceso
    ctx.setLineDash([6, 8]); linea(a0.x, a0.y, a1.x, a1.y, 'rgba(230,236,255,.16)', 2); ctx.setLineDash([]);

    // texto de la curva
    var qCurva = px({ x: C.O.x + (C.R + 6) * Math.cos(rad(C.phiA)), y: C.O.y + (C.R + 6) * Math.sin(rad(C.phiA)) });
    texto('CURVA PERALTADA · R = ' + num(C.R, 0) + ' m', qCurva.x, qCurva.y, 'rgba(230,236,255,.5)', 11, 'center');

    // --- huellas del derrape (solo hasta s(t): ¡reversibles!) ---
    if (st.s > 0.4) {
      var p1 = px({ x: 0, y: -1.1 }), q1 = px({ x: st.s, y: -1.1 });
      var p2 = px({ x: 0, y: 1.1 }), q2 = px({ x: st.s, y: 1.1 });
      ctx.save();
      ctx.strokeStyle = 'rgba(30,28,26,.72)'; ctx.lineWidth = 0.55 * escala;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(q1.x, q1.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p2.x, p2.y); ctx.lineTo(q2.x, q2.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(20,18,16,.5)'; ctx.lineWidth = 0.25 * escala;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y + 3); ctx.lineTo(q1.x, q1.y + 3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p2.x, p2.y - 3); ctx.lineTo(q2.x, q2.y - 3); ctx.stroke();
      ctx.restore();
    }

    // --- cartela de escala ---
    var pE = px({ x: 0, y: (C.O.y + 8) * 0.72 });
    texto('PLANO · 1 cuadro ≈ 10 m  ·  escala gráfica →  |—————| = 10 m', pE.x - 6, pE.y, 'rgba(230,236,255,.35)', 10);
    linea(pE.x - 6, pE.y + 10, pE.x - 6 + 10 * escala, pE.y + 10, 'rgba(230,236,255,.5)', 2);

    dibujarCarro(st);
    dibujarImanes();
    dibujarCorte(st);
    dibujarCinta();
    dibujarTransportador();
    dibujarMarcaCriticaEnLienzo(st);
  }

  function dibujarCarro(st) {
    var p = px({ x: st.x, y: st.y });
    var largo = 4.4 * escala, alto = 2.0 * escala;
    ctx.save(); ctx.translate(p.x, p.y);
    // faros
    if (st.v > 0.5 || st.fase === 'acceso') {
      var g2 = ctx.createRadialGradient(largo * 0.6, 0, 2, largo * 0.6, 0, largo);
      g2.addColorStop(0, 'rgba(255,240,200,.5)'); g2.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(largo * 0.6, 0, Math.max(0.5, largo), 0, 7); ctx.fill();
    }
    rect(-largo / 2, -alto / 2, largo, alto, '#9fb4d8');
    rect(-largo * 0.18, -alto * 0.4, largo * 0.4, alto * 0.8, '#5d7099');
    rect(largo * 0.32, -alto * 0.3, largo * 0.14, alto * 0.6, '#ffe9b0');
    ctx.strokeStyle = '#0a0f1e'; ctx.lineWidth = 1;
    ctx.strokeRect(-largo / 2, -alto / 2, largo, alto);
    ctx.restore();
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

  function dibujarMarcaCriticaEnLienzo(st) {
    var p = px({ x: 0, y: -3.2 });
    texto('INSTANTE CRÍTICO t₁ · inicio de las huellas', p.x + 4, p.y, 'rgba(255,120,120,.8)', 10);
  }

  /* ---- corte A–A: peralte θ, transportador y DCL ---- */
  function panelCorte() {
    var w = Math.min(330, W * 0.46), h = 168;
    var x = W - w - 12, y = H - h - 12;
    return { x: x, y: y, w: w, h: h };
  }
  function geomCorte() {
    var P = panelCorte();
    var V = { x: P.x + 26, y: P.y + h_base(P) };            // vértice (borde interno)
    var L = P.w - 52;
    var H1 = { x: V.x + L, y: V.y };                        // horizontal
    var H2 = { x: V.x + L * Math.cos(rad(C.th)), y: V.y - L * Math.sin(rad(C.th)) }; // pendiente
    return { P: P, V: V, H1: H1, H2: H2, L: L };
  }
  function h_base(P) { return P.h - 34; }

  function dibujarCorte(st) {
    var g = geomCorte(), P = g.P;
    // marco de dibujo técnico
    ctx.fillStyle = 'rgba(10,15,30,.92)'; ctx.fillRect(P.x, P.y, P.w, P.h);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(230,236,255,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(P.x, P.y, P.w, P.h); ctx.setLineDash([]);
    texto('CORTE A–A · PERALTE (medición del ángulo θ)', P.x + 8, P.y + 12, 'rgba(230,236,255,.65)', 10);
    // suelo y pendiente
    linea(g.V.x, g.V.y, g.H1.x, g.H1.y, '#8b93ad', 2);
    linea(g.V.x, g.V.y, g.H2.x, g.H2.y, '#c9d3f2', 3);
    // pavimento mojado: brillo bajo la pendiente
    ctx.fillStyle = 'rgba(80,110,160,.12)';
    ctx.beginPath(); ctx.moveTo(g.V.x, g.V.y); ctx.lineTo(g.H2.x, g.H2.y); ctx.lineTo(g.H2.x, g.H2.y + 10); ctx.lineTo(g.V.x, g.V.y + 10); ctx.closePath(); ctx.fill();
    // carro de referencia sobre la pendiente
    var mc = { x: g.V.x + g.L * 0.55 * Math.cos(rad(C.th)), y: g.V.y - g.L * 0.55 * Math.sin(rad(C.th)) };
    ctx.save(); ctx.translate(mc.x, mc.y); ctx.rotate(-rad(C.th));
    rect(-14, -9, 28, 9, '#9fb4d8'); rect(-4, -8, 10, 7, '#5d7099');
    ctx.strokeStyle = '#0a0f1e'; ctx.strokeRect(-14, -9, 28, 9); ctx.restore();
    // arco del ángulo θ
    ctx.strokeStyle = '#ffd489'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(g.V.x, g.V.y, 30, -rad(C.th), 0, false); ctx.stroke();
    texto('θ = ' + num(C.th, 1) + '°', g.V.x + 40, g.V.y - 14, '#ffd489', 11);
    texto('A', g.H2.x - 2, g.H2.y - 10, 'rgba(230,236,255,.5)', 10);
    texto('A′', g.H1.x - 8, g.H1.y + 10, 'rgba(230,236,255,.5)', 10);
    // cartel de la escena (el μ del expediente)
    rect(P.x + P.w - 96, P.y + 24, 86, 30, '#141b30');
    ctx.strokeStyle = '#3a4666'; ctx.strokeRect(P.x + P.w - 96, P.y + 24, 86, 30);
    texto('μ = ' + num(C.mu, 2), P.x + P.w - 88, P.y + 34, '#ffd489', 11);
    texto('pavimento mojado', P.x + P.w - 88, P.y + 46, 'rgba(230,236,255,.55)', 8);
    if (dclActivo || herramienta === 'sensor') dibujarDCL(st, mc);
  }

  function fuerzasCurva(vv) {           // N y f del sistema 2×2 de la peraltada
    var tt = Math.tan(rad(C.th)), sn = Math.sin(rad(C.th)), cs = Math.cos(rad(C.th));
    // N·cs − f·sn = m·g ; N·sn + f·cs = m·v²/R   (f>0 ⇒ cuesta abajo)
    var mg = C.m * G, mv2R = C.m * vv * vv / C.R;
    var det = cs * cs + sn * sn; // = 1 (explícito para ver el sistema resuelto)
    var N = (mg * cs + mv2R * sn) / det;
    var f = (cs * mv2R - sn * mg) / det;
    return { N: N, f: f };
  }

  function dibujarDCL(st, mc) {
    var esc = 34 / Math.max(800, C.m * G);   // px por newton
    function flecha(x1, y1, x2, y2, c, et) {
      linea(x1, y1, x2, y2, c, 2);
      var a = Math.atan2(y2 - y1, x2 - x1);
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - 7 * Math.cos(a - 0.4), y2 - 7 * Math.sin(a - 0.4));
      ctx.lineTo(x2 - 7 * Math.cos(a + 0.4), y2 - 7 * Math.sin(a + 0.4));
      ctx.closePath(); ctx.fill();
      texto(et, x2 + 6, y2 + (y2 < y1 ? -6 : 8), c, 9);
    }
    var x0 = mc.x, y0 = mc.y - 4;
    if (st.fase === 'derrape') {
      // plano: P vertical, N vertical arriba, f = μ·N contra v⃗ (hacia −x)
      flecha(x0, y0, x0, y0 + 26, '#ff7d7d', 'P = ' + sig(C.m * G) + ' N');
      flecha(x0, y0, x0, y0 - 24, '#7ddcff', 'N = ' + sig(C.m * G) + ' N');
      flecha(x0, y0, x0 - 26, y0, '#ffd489', 'f = μN = ' + sig(C.mu * C.m * G) + ' N');
    } else if (st.fase === 'detenido') {
      flecha(x0, y0, x0, y0 + 26, '#ff7d7d', 'P = ' + sig(C.m * G) + ' N');
      flecha(x0, y0, x0, y0 - 24, '#7ddcff', 'N = ' + sig(C.m * G) + ' N');
    } else {
      // acceso: el peritaje proyecta el DCL de la curva con la v actual
      var F = fuerzasCurva(st.v);
      flecha(x0, y0, x0, y0 + 26, '#ff7d7d', 'P = mg = ' + sig(C.m * G) + ' N');
      var ux = -Math.sin(rad(C.th)), uy = Math.cos(rad(C.th));   // normal (balances)
      var n = Math.max(22, F.N * esc);
      flecha(x0, y0, x0 + ux * n, y0 - uy * n, '#7ddcff', 'N = ' + sig(F.N) + ' N');
      var fpx = Math.cos(rad(C.th)) * F.f * esc, fpy = Math.sin(rad(C.th)) * F.f * esc;
      flecha(x0, y0, x0 - fpx, y0 + fpy, '#ffd489',
        'f = ' + sig(Math.abs(F.f)) + ' N ' + (F.f >= 0 ? '(cuesta abajo)' : '(cuesta arriba)'));
      var excede = Math.abs(F.f) > C.mu * F.N;
      texto(excede ? 'f pedida supera μ·N = ' + sig(C.mu * F.N) + ' N → PIERDE ADHERENCIA'
        : '|f| ≤ μN = ' + sig(C.mu * F.N) + ' N → adhiere',
        panelCorte().x + 8, panelCorte().y + 26, excede ? '#ff7d7d' : '#57e0c8', 9);
    }
  }

  /* ---- cinta métrica arrastrable ---- */
  function dibujarCinta() {
    if (!cinta) return;
    var a = px(cinta.a), b = px(cinta.b);
    ctx.save();
    ctx.strokeStyle = '#ffd489'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 1;
    var dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
    for (var s = 0; s <= L; s += Math.max(8, 10 * escala)) {
      var fx2 = a.x + dx * s / L, fy2 = a.y + dy * s / L, nx = -dy / L, ny = dx / L;
      linea(fx2, fy2, fx2 + nx * 4, fy2 + ny * 4, '#8a5a00', 1);
    }
    var md = Math.hypot(cinta.b.x - cinta.a.x, cinta.b.y - cinta.a.y);
    var qm = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 14 };
    rect(qm.x - 34, qm.y - 9, 68, 17, 'rgba(10,15,30,.9)');
    ctx.strokeStyle = '#ffd489'; ctx.lineWidth = 1; ctx.strokeRect(qm.x - 34, qm.y - 9, 68, 17);
    texto(num(md, 1) + ' m', qm.x, qm.y, '#ffd489', 11, 'center');
    ctx.restore();
  }

  /* ---- transportador (en el corte) ---- */
  function dibujarTransportador() {
    if (herramienta !== 'transportador' || !trans) return;
    var g = geomCorte();
    var r = Math.max(6, Math.min(46, g.L * 0.4));
    ctx.save();
    ctx.strokeStyle = '#57e0c8'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(g.V.x, g.V.y, r, Math.PI, 2 * Math.PI); ctx.stroke();
    for (var a = 0; a <= 180; a += 10) {
      var ang = Math.PI + rad(a);
      var l = (a % 30 === 0) ? 8 : 4;
      linea(g.V.x + Math.cos(ang) * r, g.V.y + Math.sin(ang) * r,
        g.V.x + Math.cos(ang) * (r - l), g.V.y + Math.sin(ang) * (r - l), '#57e0c8', 1);
      if (a % 30 === 0) texto(a + '°', g.V.x + Math.cos(ang) * (r + 9), g.V.y + Math.sin(ang) * (r + 9), 'rgba(87,224,200,.8)', 8, 'center');
    }
    // brazo móvil medidor
    var bh = -rad(trans.brazo);
    linea(g.V.x, g.V.y, g.V.x + Math.cos(bh) * (r + 6), g.V.y + Math.sin(bh) * (r + 6), '#ffd489', 2);
    ctx.beginPath(); ctx.arc(g.V.x + Math.cos(bh) * (r + 6), g.V.y + Math.sin(bh) * (r + 6), 4, 0, 7); ctx.fillStyle = '#ffd489'; ctx.fill();
    ctx.restore();
  }

  /* ---------------- barril de tiempo ---------------- */
  function faseTexto(st) {
    return st.fase === 'acceso' ? 'acceso a la curva · adherido'
      : st.fase === 'derrape' ? 'derrape · huellas marcándose'
      : 'detenido en la berma';
  }
  function pintarLecturas() {
    var st = state(C, t);
    $('lect-t').textContent = 't = ' + num(t, 2) + ' s';
    $('lect-v').textContent = 'v = ' + num(st.v * 3.6, 0) + ' km/h';
    $('lect-fase').textContent = faseTexto(st);
    var fr = Math.max(0, Math.min(1, t / C.T));
    $('tapo').style.left = (fr * 100) + '%';
    $('via-lleno').style.width = (fr * 100) + '%';
    $('marca-critica').style.left = (C.t1 / C.T * 100) + '%';
    var via = $('via');
    via.setAttribute('aria-valuemax', num(C.T, 1));
    via.setAttribute('aria-valuenow', num(t, 2));
    var slow = jugando && Math.abs(t - C.t1) < 0.45;
    $('slowmo').hidden = !slow && !(velo < 1);
  }
  function tic(ts) {
    if (!jugando) return;
    if (!ultimo) ultimo = ts;
    var dt = Math.min(0.05, (ts - ultimo) / 1000); ultimo = ts;
    var slow = Math.abs(t - C.t1) < 0.45 ? 0.25 : 1;
    t = Math.min(C.T, t + dt * velo * slow);
    if (t >= C.T) { jugando = false; iconosPlay(); }
    pintarLecturas(); dibujar(); raf = requestAnimationFrame(tic);
  }
  function iconosPlay() {
    $('ico-play').hidden = jugando; $('ico-pausa').hidden = !jugando;
  }
  function setT(nuevo) {
    t = Math.max(0, Math.min(C.T, nuevo));
    pintarLecturas(); dibujar();
  }

  /* ---------------- instrumentos / medición ---------------- */
  function toast(msg) {
    var el = $('toast'); el.textContent = msg; el.hidden = false;
    clearTimeout(el._tt); el._tt = setTimeout(function () { el.hidden = true; }, 4200);
  }
  function registrar(kind, valor1) {
    med[kind] = valor1;
    var et = { R: ['med-R', num(valor1, 1) + ' m'], th: ['med-th', num(valor1, 1) + '°'], d: ['med-d', num(valor1, 1) + ' m'] }[kind];
    $(et[0]).innerHTML = ' ' + et[1] + ' ';
    $(et[0]).style.color = '#57e0c8';
    $('med-mu').textContent = 'μ = ' + num(C.mu, 2);
    $('ficha-estado').textContent = 'Diligencia registrada (' + ['th', 'R', 'd'].filter(function (k) { return med[k] !== null; }).length + '/3). ' +
      (med.R !== null && med.th !== null && med.d !== null ? 'Informe pericial liberado.' : 'Faltan mediciones.');
    if (med.R !== null && med.th !== null && med.d !== null) liberarInforme();
  }
  function imanCercano(wx, wy, tol) {
    var mejor = null, dm = 1e9;
    imanes().forEach(function (M) {
      var d2 = Math.hypot(M.x - wx, M.y - wy);
      if (d2 < dm) { dm = d2; mejor = M; }
    });
    return dm <= (tol || 6) ? mejor : null;
  }
  function soltarCinta() {
    if (!cinta || !cinta.a.mag || !cinta.b.mag) { toast('La cinta necesita dos puestos topográficos (imanes).'); return; }
    var ids = [cinta.a.mag.id, cinta.b.mag.id].sort().join('-');
    var md = Math.hypot(cinta.b.x - cinta.a.x, cinta.b.y - cinta.a.y);
    if (ids === 'A-O') { registrar('R', Math.round(md * 10) / 10); toast('Diligencia registrada: radio R = ' + num(Math.round(md * 10) / 10, 1) + ' m.'); }
    else if (ids === 'P1-P2') { registrar('d', Math.round(md * 10) / 10); toast('Diligencia registrada: huellas d = ' + num(Math.round(md * 10) / 10, 1) + ' m.'); }
    else toast('Medición libre (' + num(md, 1) + ' m) · para el expediente sirve O→A (radio) o P₁→P₂ (huellas).');
  }

  /* ---------------- informe pericial ---------------- */
  function liberarInforme() {
    $('pep-candado').hidden = true; $('pep').hidden = false;
    $('p-masa').textContent = num(C.m, 0) + ' kg';
    $('p-mu').textContent = num(C.mu, 2);
    $('p-mu2').textContent = num(C.mu2, 2);
    $('p-R').textContent = num(med.R, 1) + ' m';
    $('p-th').textContent = num(med.th, 1) + '°';
    $('p-d').textContent = num(med.d, 1) + ' m';
  }
  function parseNum(s) {
    if (s == null) return NaN;
    s = String(s).trim().replace(',', '.');
    return parseFloat(s);
  }
  function esperados() {
    var tt = Math.tan(rad(med.th));
    function vmax(mu) { return Math.sqrt(G * med.R * (tt + mu) / (1 - mu * tt)); }
    var a = vmax(C.mu);
    var b = Math.sqrt(2 * C.mu * G * med.d);
    return { a: a, b: b, c1: b - a, c2: vmax(C.mu2) };
  }
  /* ---- ¿y si…?: roce μ en vivo (A8; contrafáctico, no entra en el informe) ---- */
  function actualizarCtf() {
    var sl = $('ctf-mu'); if (!sl || !C) return;
    var mu = parseFloat(sl.value) / 100, tt = Math.tan(rad(C.th));
    var vs = Math.sqrt(G * C.R * (tt + mu) / (1 - mu * tt));   // rapidez segura en la curva con ese roce
    var dd = C.v0 * C.v0 / (2 * mu * G), dD = dd - C.d;        // huellas con la misma rapidez de entrada
    $('ctf-mu-v').textContent = num(mu, 2);
    $('ctf-out').innerHTML = 'Rapidez segura en la curva = ' + num(vs, 1) + ' m/s (la de entrada es ' + num(C.v0, 1) + ' m/s) · <strong>huellas = ' + fmt(dd) + ' m</strong> · Δ vs real = ' +
      (dD >= 0 ? '+' : '') + num(dD, 1) + ' m (' + (dD >= 0 ? '+' : '') + num(100 * dD / C.d, 0) + ' %).';
  }

  function erroresDe(parte, E) {
    var tt = Math.tan(rad(med.th));
    if (parte === 'a') return [
      { v: Math.sqrt(C.mu * G * med.R), t: 'Usó la curva plana (v = √(μ·g·R)). Con peralte, la normal empuja hacia el centro: v = √( g·R·(tan θ + μ)/(1 − μ·tan θ) ).' },
      { v: Math.sqrt(G * med.R * tt), t: 'Olvidó el roce del pavimento mojado (eso sería una curva lisa: √(g·R·tan θ)). En el límite el roce apunta cuesta abajo y entra por f = μ·N.' },
      { v: Math.sqrt(G * med.R * (tt + C.mu) / (1 + C.mu * tt)), t: 'El denominador va RESTANDO: 1 − μ·tan θ (la proyección del roce deforma la normal). Lo escribió con +.' },
      { v: E.a * 3.6, t: 'Entregó la rapidez en km/h (velocímetro de la escena). El informe se redacta en m/s.' }
    ];
    if (parte === 'b') return [
      { v: Math.sqrt(C.mu * G * med.d), t: 'Olvidó el 2 de la energía cinética (½·m·v² = μ·m·g·d) → v = √(2·μ·g·d).' },
      { v: Math.sqrt(2 * G * med.d), t: 'Olvidó el roce: el trabajo que frena es μ·m·g·d, con μ del cartel.' },
      { v: 2 * C.mu * G * med.d, t: 'Le faltó la raíz: 2·μ·g·d = ' + num(2 * C.mu * G * med.d, 0) + ' es v², no v.' },
      { v: E.b * 3.6, t: 'Velocímetro en km/h: convierta a m/s (÷3,6).' },
      { v: E.b / 3.6, t: 'Convirtió al revés (÷3,6 sirve para km/h → m/s; aquí ya está en el SI).' }
    ];
    if (parte === 'c') return [
      { v: -E.c1, t: 'Invirtió la resta: el exceso es rapidez_real − rapidez_segura = ' + num(E.c1, 1) + ' m/s (positivo: venía rápido de más).' },
      { v: E.c1 * 3.6, t: 'Eso está en km/h. El informe va en m/s.' },
      { v: E.b * 3.6 - E.a, t: 'Mezcló unidades: primero toda la aritmética en m/s.' },
      { v: E.c2, t: 'Esa es la nueva rapidez segura (parte ii). La pregunta (i) pide el EXCESO de la parte (b) sobre la de la parte (a).' }
    ];
    return [];
  }
  function correcto(parte) {
    var E = esperados();
    var campos = parte === 'c' ? [['in-c1', 'c1'], ['in-c2', 'c2']] : [['in-' + parte, parte]];
    var ok = true;
    campos.forEach(function (cf) {
      var val = parseNum($(cf[0]).value);
      if (!isFinite(val) || Math.abs(val - E[cf[1]]) > 0.02 * Math.abs(E[cf[1]])) ok = false;
    });
    return ok;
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
        ? ' ✓ (i) exceso = ' + num(E.c1, 2) + ' m/s · (ii) v_seg(μ₂) = ' + num(E.c2, 2) + ' m/s'
        : ' ✓ ' + num(E[parte], 3) + ' m/s · correcto al intento ' + intentos[parte];
      fb.innerHTML = '<strong>Correcto.</strong>' + extra;
      fb.style.color = '#57e0c8';
      ['a', 'b', 'c'].forEach(function (k) { $('parte-' + k).querySelector('fieldset, legend'); });
      if (parte === 'a') { $('in-b').disabled = false; }
      if (parte === 'b') { $('in-c1').disabled = false; $('in-c2').disabled = false; }
      if (resuelto.a && resuelto.b && resuelto.c) $('btn-firmar').disabled = false;
      return;
    }
    // error típico
    var lista = erroresDe(parte, E);
    var val = parseNum($('in-' + (parte === 'c' ? 'c1' : parte)).value);
    var pillado = null;
    lista.forEach(function (er) {
      if (isFinite(val) && Math.abs(val - er.v) <= 0.025 * Math.max(Math.abs(er.v), 1e-6)) pillado = er;
    });
    if (pillado) {
      fb.innerHTML = '<strong>Casi… pero no.</strong> ' + pillado.t;
    } else if (intentos[parte] >= 2) {
      fb.innerHTML = '<strong>No cierra con la física.</strong> Vuelva al modelo: ' + pistasDe(parte, E).slice(-1)[0];
    } else {
      fb.innerHTML = '<strong>Ese número no se sostiene.</strong> Revise las pistas (botón «Pista») y los datos que usted midió.';
    }
    fb.style.color = '#ff9d9d';
  }
  function pistasDe(parte, E) {
    var thS = num(med.th, 1), RS = num(med.R, 1), dS = num(med.d, 1), muS = num(C.mu, 2);
    if (parte === 'a') return [
      'Modelo: en el límite el vehículo tiende a derrapar hacia AFUERA → el roce apunta cuesta abajo de la pendiente, con f = μ·N.',
      'Ecuaciones (x radial, y vertical): vertical N·cos θ − f·sen θ = m·g ; radial N·sen θ + f·cos θ = m·v²/R.',
      'Despeje: con f = μ·N y dividiendo las dos: v²/(g·R) = (tan θ + μ)/(1 − μ·tan θ).',
      'Con sus mediciones (R = ' + RS + ' m, θ = ' + thS + '°, μ = ' + muS + '): v = √(g·R·(tan ' + thS + '° + ' + muS + ')/(1 − ' + muS + '·tan ' + thS + '°)) = ' + num(E.a, 3) + ' m/s.'
    ];
    if (parte === 'b') return [
      'Modelo: ruedas bloqueadas → el roce cinético f = μ·m·g frena todo el tramo de las huellas (longitud d).',
      'Ecuación de energía: ½·m·v² = trabajo del roce = μ·m·g·d (la masa se simplifica).',
      'Despeje: v = √(2·μ·g·d).',
      'Con d = ' + dS + ' m y μ = ' + muS + ': v = √(2·' + muS + '·9,8·' + dS + ') = ' + num(E.b, 3) + ' m/s.'
    ];
    return [
      'Modelo: encadene lo ya resuelto — la rapidez real es la de (b) y la segura la de (a), las dos en m/s.',
      '(i) exceso = v_real − v_segura = ' + num(E.b, 2) + ' − ' + num(E.a, 2) + ' = ' + num(E.c1, 2) + ' m/s (positivo: entró más rápido de lo seguro).',
      '(ii) repita la fórmula de (a) con μ₂ = ' + num(C.mu2, 2) + ' en vez de μ.',
      'Con sus datos: v_seg(μ₂) = √(g·R·(tan θ + μ₂)/(1 − μ₂·tan θ)) = ' + num(E.c2, 3) + ' m/s.'
    ];
  }
  function pista(parte) {
    var cont = $('pistas-' + parte);
    var E = esperados();
    var ps = pistasDe(parte, E);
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
  function fmt(x) { var s = num(Number(x.toPrecision(4)), 4), p = s.split(','); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return p.join(','); }
  function desvioTexto(filas, claves) {
    var DONDE = {"R": "la cinta se tendió entre puestos O y A que no quedaron sobre el centro de la curva (un imán mal puesto desplaza la lectura del radio)", "th": "el transportador no se alineó con el peralte real de la calzada en el corte A–A", "d": "el inicio de las huellas se ubicó antes o después del punto de quiebre del derrape"};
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
    var vdd = { R: C.R, th: C.th, d: C.d };
    var filas = [['Radio R', med.R, vdd.R, ' m'], ['Peralte θ', med.th, vdd.th, '°'], ['Huellas d', med.d, vdd.d, ' m']];
    var todoBien = true, txt = '<p><strong>Cotejo con fotogrametría del Complejo.</strong> Sus diligencias frente a la medición oficial de la escena:</p><ul>';
    filas.forEach(function (f) {
      var desv = Math.abs(f[1] - f[2]) / f[2];
      var bien = desv <= 0.05;
      if (!bien) todoBien = false;
      txt += '<li>' + f[0] + ': usted ' + num(f[1], 1) + f[3] + ' · oficial ' + num(f[2], 1) + f[3] +
        ' — <strong>' + (bien ? 'coincide' : 'discrepa') + '</strong> (' + num(desv * 100, 1) + ' %)</li>';
    });
    txt += '</ul>';
    txt += desvioTexto(filas, ['R','th','d']);
    var tt = Math.tan(rad(C.th));
    txt += '<p><strong>Lo que pasó.</strong> El vehículo alcanzó la curva a ' + num(C.v0 * 3.6, 0) + ' km/h (' + num(C.v0, 1) + ' m/s). ' +
      'Para esa curva (R = ' + num(C.R, 0) + ' m, θ = ' + num(C.th, 1) + '°, μ = ' + num(C.mu, 2) + ') la rapidez segura era ' +
      num(C.vseg, 1) + ' m/s: la rapidez real la excedía en ' + num(C.v0 - C.vseg, 1) + ' m/s. ' +
      'Al entrar, el roce necesario para mantener la curva superó μ·N y el vehículo perdió adherencia justo en el instante crítico que marcó sus huellas. ' +
      'La frenada sobre ' + num(C.d, 0) + ' m de pavimento mojado disipó toda su energía cinética: ½·m·v² = μ·m·g·d. ' +
      'Con lluvia intensa (μ₂ = ' + num(C.mu2, 2) + ') la rapidez segura cae a ' + num(C.vseg2, 1) + ' m/s:</p>' +
      '<p><strong>Veredicto.</strong> ' + (C.v0 > C.vseg2
        ? 'El derrape <em>se habría reproducido igual</em> bajo lluvia intensa: la velocidad de entrada sigue por sobre la nueva rapidez segura.'
        : 'Bajo lluvia intensa el caso cambia: con μ₂ la curva admite hasta ' + num(C.vseg2, 1) + ' m/s, por lo que el derrape no se habría reproducido.') +
      '</p>';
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
    intentos = { a: 0, b: 0, c: 0 }; resuelto = { a: false, b: false, c: 0 && false };
    resuelto = { a: false, b: false, c: false };
    cinta = null; trans = null; dclActivo = false; herramienta = null;
    ['btn-cinta', 'btn-transportador', 'btn-sensor'].forEach(function (id) { $(id).setAttribute('aria-pressed', 'false'); });
    ['med-R', 'med-th', 'med-d'].forEach(function (id) { $(id).textContent = ' — '; $(id).style.color = ''; });
    $('med-mu').textContent = ' — ';
    $('ficha-masa').textContent = num(C.m, 0) + ' kg';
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
    if ($('ctf-mu')) $('ctf-mu').value = Math.round(C.mu * 100);
    actualizarCtf();
    pintarLecturas(); dibujar();
  }

  /* ---------------- eventos ---------------- */
  function elegirHerr(h) {
    herramienta = herramienta === h ? null : h;
    ['btn-cinta', 'btn-transportador', 'btn-sensor'].forEach(function (id) {
      var maq = { 'btn-cinta': 'cinta', 'btn-transportador': 'transportador', 'btn-sensor': 'sensor' }[id];
      $(id).setAttribute('aria-pressed', herramienta === maq ? 'true' : 'false');
    });
    if (herramienta === 'cinta') { cinta = null; $('her-ayuda').textContent = 'Cinta: toque un puesto topográfico (O, A, P₁, P₂) y arrastre hasta otro; al soltar se registra la diligencia.'; }
    else if (herramienta === 'transportador') { trans = { brazo: 0 }; $('her-ayuda').textContent = 'Transportador: en el corte A–A, arrastre el brazo amarillo hasta alinearlo con la pendiente. Al acercarse, se engancha y registra θ.'; dibujar(); }
    else if (herramienta === 'sensor') { $('her-ayuda').textContent = 'Sensor: haga clic sobre el carro para ver el DCL del instante elegido con el barril.'; }
    else $('her-ayuda').textContent = 'Elija un instrumento y arrástrelo sobre la planimetría. Los imanes lo enganchan a los puestos topográficos.';
    if (herramienta !== 'cinta') cinta = cinta;
  }

  function posEnCanvas(ev) {
    var r = cv.getBoundingClientRect();
    var cx = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
    var cy = (ev.touches ? ev.touches[0].clientY : ev.clientY) - r.top;
    return { sx: cx * (W / r.width), sy: cy * (H / r.height) };
  }

  function alBajar(ev) {
    var p = posEnCanvas(ev);
    if (herramienta === 'cinta') {
      ev.preventDefault();
      var w = mundoDe(p.sx, p.sy);
      var im = imanCercano(w.x, w.y, 8);
      cinta = { a: { x: im ? im.x : w.x, y: im ? im.y : w.y, mag: im }, b: { x: w.x, y: w.y, mag: null } };
      dibujar();
    } else if (herramienta === 'transportador') {
      ev.preventDefault();
      var g = geomCorte();
      trans.brazo = Math.max(0, Math.min(180, deg(Math.atan2(g.V.y - p.sy, p.sx - g.V.x))));
      dibujar();
    } else if (herramienta === 'sensor') {
      var st = state(C, t), pc = px({ x: st.x, y: st.y });
      if (Math.hypot(pc.x - p.sx, pc.y - p.sy) < 40) { dclActivo = !dclActivo; dibujar(); }
      else toast('El sensor debe apuntar al vehículo: haga clic sobre el carro.');
    }
  }
  function alMover(ev) {
    if (!herramienta) return;
    var p = posEnCanvas(ev);
    if (herramienta === 'cinta' && cinta) {
      ev.preventDefault();
      var w = mundoDe(p.sx, p.sy);
      var im = imanCercano(w.x, w.y, 8);
      cinta.b = { x: im ? im.x : w.x, y: im ? im.y : w.y, mag: im };
      dibujar();
    } else if (herramienta === 'transportador' && trans) {
      ev.preventDefault();
      var g = geomCorte();
      var ang = Math.max(0, Math.min(180, deg(Math.atan2(g.V.y - p.sy, p.sx - g.V.x))));
      if (Math.abs(ang - C.th) < 4) ang = C.th;            // imán: se engancha a la pendiente
      trans.brazo = ang;
      dibujar();
    }
  }
  function alSubir() {
    if (herramienta === 'cinta' && cinta) soltarCinta();
    else if (herramienta === 'transportador' && trans) {
      if (Math.abs(trans.brazo - C.th) < 0.05) {
        registrar('th', Math.round(C.th * 10) / 10);
        toast('Diligencia registrada: peralte θ = ' + num(Math.round(C.th * 10) / 10, 1) + '° (brazo enganchado a la pendiente).');
      } else {
        toast('Brazo a ' + num(trans.brazo, 1) + '° · alinee con la pendiente del corte: el imán lo engancha al acercarse.');
      }
    }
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
      W = cv.clientWidth; H = Math.max(330, Math.min(430, Math.round(W * 0.52)));
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.height = H + 'px';
      dibujar();
    }
    window.addEventListener('resize', medirLienzo);
    medirLienzo();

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
    ['in-a', 'in-b', 'in-c1', 'in-c2'].forEach(function (id) {
      $(id).addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { var p = id.replace('in-', '').replace('c1', 'c').replace('c2', 'c'); entregar(p.replace(/^c$/, 'c')); }
      });
    });
    $('btn-firmar').addEventListener('click', firmar);
    var slCtf = $('ctf-mu'); if (slCtf) slCtf.addEventListener('input', actualizarCtf);
    $('btn-reabrir').addEventListener('click', nuevoExpediente);

    C = generarCaso((Date.now() & 0xffffffff) >>> 0);
    if ($('ctf-mu')) $('ctf-mu').value = Math.round(C.mu * 100);
    actualizarCtf();
    $('ficha-masa').textContent = num(C.m, 0) + ' kg';
    pintarLecturas(); dibujar();
  }
  /* ---------------- hook mínimo de QA (solo lectura para el arnés) ---------------- */
  window.__caso01 = {
    med: function () { return { R: med.R, th: med.th, d: med.d }; },
    imanesPx: function () { return imanes().map(function (M) { var p = px(M); return { id: M.id, x: p.x, y: p.y }; }); },
    corte: function () { var g = geomCorte(); return { V: { x: g.V.x, y: g.V.y }, r: Math.min(46, g.L * 0.4), th: C.th }; },
    esperados: function () { return esperados(); },
    caso: function () { return { R: C.R, d: C.d, th: C.th, mu: C.mu, v0: C.v0, T: C.T, t1: C.t1 }; },
    firmado: function () { return !$('sec-veredicto').hidden; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
