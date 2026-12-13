/* =====================================================================
   EXPEDIENTES · Caso 06 «El vuelco del tráiler en la curva del paso bajo
   nivel» — MOTOR (caso06.js)
   Prototipo autocontenido · cero dependencias · español neutro · g=9,8.

   FÍSICA (derivación verificada — llévala tal cual al informe):
   · Marco NO inercial del vehículo (el que gira con la curva). Se toman
     TORCAS al borde exterior B de la balancina de afuera (el punto de vuelco
     marcado por la rasgadura) sobre calzada inclinada θ (peralte: el borde
     exterior es el lado alto). En el CM, a altura h sobre la calzada y a
     distancia horizontal e/2 del borde, actúan:
       – el peso m·g (vertical, hacia abajo), brazo horizontal e/2 + aporte
         del peralte (estabilizante: tiende a tumbar el tráiler hacia dentro),
       – la «centrífuga» m·v²/R (horizontal, hacia afuera), brazo h (volcante).
   · Condición límite de vuelco: toda la normal se concentra en el borde B
     (la balancina de adentro se despega del pavimento). Igualando torcas:
         m·v²/R · (h − (e/2)·tan θ) = m·g · (e/2 + h·tan θ)
     y despejando la rapidez límite:
         v_vuelco = √( g·R·(e/2 + h·tan θ) / (h − (e/2)·tan θ) )
   · Verificación de límites:
       – θ = 0 ⇒ √( g·R·(e/2)/h )  (curva plana: brazo e/2 contra brazo h;
         es el índice de estabilidad estática (e/2)/h bien conocido).
       – el peralte θ SUMA brazo estabilizante: sube el numerador
         (e/2 + h·tan θ) y baja el denominador (h − (e/2)·tan θ).
       – la masa m SE CANCELA (aparece multiplicando en ambos miembros):
         ¡la masa del tráiler del cartel es una trampa!.
       – h está en el denominador: con el CM más bajo la estabilidad sube.
         Nota: v ∝ 1/√h es exacto en la fórmula plana ⇒ con el CM a h/2 el
         límite se multiplica por ≈ √2 (y algo más si hay peralte).
   · La misma curva PLANA: v_plana = √( g·R·(e/2)/h ).
   · Registro del taquígrafo V_reg viene en km/h: convierta a m/s (÷3,6).
   ===================================================================== */
(function () {
  'use strict';
  var OK_ICO = '<svg class="ok-ico" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.6 2.5L10 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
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
  function suave(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  /* ---------------- generación del caso ---------------- */
  function generarCaso(seed) {
    var r = rng(seed);
    var R = rango(r, 25, 50, 5);         // m · radio de la curva (P₁→P₂)
    var e = rango(r, 1.8, 2.6, 0.2);     // m · ancho de vía del eje trasero (O→A)
    var th = rango(r, 4, 12, 0.5);       // ° · peralte del corte A–A
    var h = rango(r, 1.6, 2.6, 0.2);     // m · altura del CM (cartel de la ficha)
    var m = rango(r, 8000, 16000, 500);  // kg · masa del tráiler — ¡SE CANCELA!
    var tt = Math.tan(rad(th)), x = e / 2;
    function vvuel(hh) { return Math.sqrt(G * R * (x + hh * tt) / (hh - x * tt)); }
    var vuel = vvuel(h), vuelH2 = vvuel(h / 2);
    var vplana = Math.sqrt(G * R * x / h);
    var f0 = rango(r, 1.05, 1.20, 0.05);          // la carga venía 5–20 % sobre el límite
    var vreg = Math.round(vuel * 3.6 * f0);       // km/h · taquígrafo (lectura entera)
    var vregMs = vreg / 3.6;                      // m/s · tras la conversión obligatoria
    // barril de tiempo (s de reconstrucción)
    var tr = rango(r, 1.8, 2.2, 0.2);             // aparece la rasgadura de balancina
    var tp = tr + rango(r, 1.2, 1.6, 0.2);        // «se le sale el peso de la base»
    var t1 = tp + rango(r, 1.0, 1.4, 0.2);        // instante crítico: el vuelco
    var td = 0.9;                                 // duración de la caída al costado
    var T = t1 + td + 1.5;                        // horizonte del barril (con colchón)
    // planimetría: centro de curvatura P₁=(0,R); borde de la calzada P₂=(0,0)
    var rhoT = R - 1.2 - e / 2;                   // radio del eje central del tráiler
    var phiEnd = -88;                             // φ del tráiler al volcar (grados)
    var dPhi = Math.max(25, Math.min(55, deg(vregMs * t1 / Math.max(1, rhoT))));
    return {
      seed: seed, R: R, e: e, th: th, h: h, m: m, tt: tt, x: x,
      vuel: vuel, vuelH2: vuelH2, vplana: vplana,
      vreg: vreg, vregMs: vregMs, f0: f0,
      tr: tr, tp: tp, t1: t1, td: td, T: T,
      rhoT: rhoT, rhoO: R - 1.2,                  // rueda de afuera (rasgadura)
      phi0: phiEnd - dPhi, phiEnd: phiEnd,
      phiRoad0: phiEnd - dPhi - 14, phiRoad1: -28
    };
  }

  /* ---------------- estado determinista: state(t) ---------------- */
  function pez(rho, phiD) {                      // punto del arco (centro en (0,R))
    var a = rad(phiD);
    return { x: rho * Math.cos(a), y: C ? C.R + rho * Math.sin(a) : rho * Math.sin(a) };
  }
  function leanDeg(tau) {
    if (tau <= 0) return 0;
    var base = 90 * suave(tau / C.td);
    var sac = 6.5 * Math.exp(-2.4 * tau) * Math.sin(14 * tau);  // sacudida amortiguada
    return base + sac;
  }
  function state(t) {
    if (t < 0) t = 0;
    var frac = C.t1 > 0 ? Math.min(t, C.t1) / C.t1 : 1;
    var phi = C.phi0 + (C.phiEnd - C.phi0) * frac;
    var fase = t < C.tr ? 'man' : t < C.tp ? 'rasp' : t < C.t1 ? 'desp'
      : t < C.t1 + C.td ? 'vuelco' : 'volcado';
    var v = t < C.t1 ? C.vreg : C.vreg * Math.max(0, 1 - (t - C.t1) / 0.35);
    var tau = t - C.t1;
    return {
      fase: fase, phi: phi, v: v,
      lean: tau <= 0 ? 0 : leanDeg(tau),
      carga: suave((t - C.tp) / Math.max(0.2, C.t1 + 0.25 - C.tp)),
      tau: tau
    };
  }

  /* ---------------- DOM / estado de juego ---------------- */
  var cv, ctx, W = 0, H = 0, dpr = 1;
  var C = null, gen = 1;
  var t = 0, jugando = false, velo = 1, raf = 0, ultimo = 0;
  var herramienta = null;                   // 'cinta' | 'transportador' | 'sensor'
  var cinta = null;                         // { a:{x,y,mag}, b:{x,y,mag} }
  var trans = null;                         // { brazo: grados } (vértice fijo en V)
  var dclActivo = false;
  var med = { R: null, th: null, d: null }; // R=e (O→A) · th=θ · d=R de la curva (P₁→P₂)
  var intentos = { a: 0, b: 0, c: 0 };
  var resuelto = { a: false, b: false, c: false };

  /* imanes «puestos topográficos» (coords mundo metros) */
  function imanes() {
    var st = state(t);
    var psi = rad(st.phi + 90);                       // rumbo del tráiler (tangente)
    var u = { x: Math.cos(psi), y: Math.sin(psi) };
    var n = { x: Math.sin(psi), y: -Math.cos(psi) };  // lateral hacia AFUERA (rueda de afuera)
    var cte = pez(C.rhoT, st.phi);                    // centro del eje trasero
    return [
      { id: 'O', etiqueta: 'O · balancina de afuera', x: cte.x + n.x * C.e / 2, y: cte.y + n.y * C.e / 2 },
      { id: 'A', etiqueta: 'A · balancina de adentro', x: cte.x - n.x * C.e / 2, y: cte.y - n.y * C.e / 2 },
      { id: 'P1', etiqueta: 'P₁ · centro de curvatura', x: 0, y: C.R },
      { id: 'P2', etiqueta: 'P₂ · borde de la calzada', x: 0, y: 0 }
    ];
  }
  // u (rumbo) se conserva para orientar el dibujo del tráiler
  function rumboTrailer(st) { return rad(st.phi + 90); }

  /* ============ mundo → píxeles (plano) ============ */
  var escala = 1, ox = 0, oy = 0;
  function medirMundo() {
    var xs = [pez(C.R, C.phiRoad0).x - 8, pez(C.R, C.phiRoad1).x + 14, 4], ys = [-9, C.R + 8, 2];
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

  /* ============ dibujo base ============ */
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
    var st = state(t);

    // --- luminarias del amanecer (glow ámbar) ---
    [-12, 18, 46].forEach(function (dx) {
      var q = px(pez(C.R + 3.4, -12 + dx * 1.1));
      var g2 = ctx.createRadialGradient(q.x, q.y, 2, q.x, q.y, 24);
      g2.addColorStop(0, 'rgba(255,196,92,.3)'); g2.addColorStop(1, 'rgba(255,196,92,0)');
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(q.x, q.y, 24, 0, 7); ctx.fill();
    });

    // --- calzada peraltada en curva (banda entre ρ=R−7 y ρ=R) ---
    var wCalle = 7;
    var cO = px({ x: 0, y: C.R });
    ctx.fillStyle = '#1c2438';
    ctx.beginPath();
    ctx.arc(cO.x, cO.y, Math.max(0.5, C.R * escala), rad(C.phiRoad0), rad(C.phiRoad1), false);
    ctx.arc(cO.x, cO.y, Math.max(0.5, Math.max(0.5, (C.R - wCalle) * escala)), rad(C.phiRoad1), rad(C.phiRoad0), true);
    ctx.closePath(); ctx.fill();
    // borde exterior (radio R · pasa por P₂) e borde interior
    ctx.lineCap = 'round';
    [C.R, C.R - wCalle].forEach(function (rho, i) {
      ctx.strokeStyle = i === 0 ? 'rgba(201,211,242,.55)' : 'rgba(230,236,255,.22)';
      ctx.lineWidth = i === 0 ? 2 : 1.4;
      ctx.beginPath(); ctx.arc(cO.x, cO.y, Math.max(0.5, rho * escala), rad(C.phiRoad0), rad(C.phiRoad1), false); ctx.stroke();
    });
    // línea de eje punteada
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = 'rgba(230,236,255,.16)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cO.x, cO.y, Math.max(0.5, (C.R - wCalle / 2) * escala), rad(C.phiRoad0), rad(C.phiRoad1), false); ctx.stroke();
    ctx.setLineDash([]);

    // --- paso bajo nivel (puente ferroviario sobre la calzada) ---
    var pb0 = px(pez(C.R, -45)), pb1 = px(pez(C.R - wCalle, -45));
    linea(pb0.x, pb0.y, pb1.x, pb1.y, 'rgba(139,147,173,.9)', 9);
    linea(pb0.x, pb0.y, pb1.x, pb1.y, 'rgba(20,27,48,.9)', 5);
    var qpb = px(pez(C.R + 3.2, -45));
    texto('PASO BAJO NIVEL · puente ferroviario', qpb.x, qpb.y, 'rgba(230,236,255,.5)', 10, 'center');
    texto('CURVA PERALTADA · borde exterior = radio R', px(pez(C.R + 2.6, (C.phiRoad0 + C.phiRoad1) / 2)).x,
      px(pez(C.R + 2.6, (C.phiRoad0 + C.phiRoad1) / 2)).y, 'rgba(230,236,255,.45)', 10, 'center');

    // --- rasgadura de balancina (rueda de afuera · el punto de vuelco) ---
    if (st.fase !== 'man') {
      var fi = C.phi0 + (C.phiEnd - C.phi0) * (C.tr / Math.max(0.001, C.t1));
      ctx.strokeStyle = 'rgba(30,28,26,.8)'; ctx.lineWidth = 0.5 * escala;
      ctx.beginPath(); ctx.arc(cO.x, cO.y, Math.max(0.5, C.rhoO * escala), rad(fi), rad(st.phi), false); ctx.stroke();
      texto('RASGADURA DE BALANCINA · rueda de afuera', px(pez(C.rhoO, st.phi)).x - 6,
        px(pez(C.rhoO, st.phi)).y + 14, 'rgba(255,120,120,.8)', 9, 'center');
    }

    // --- cartela de escala ---
    var pE = px({ x: 0, y: C.R * 0.62 });
    texto('PLANO · escala gráfica →  |—————| = 5 m', pE.x - 6, pE.y, 'rgba(230,236,255,.35)', 10);
    linea(pE.x - 6, pE.y + 10, pE.x - 6 + 5 * escala, pE.y + 10, 'rgba(230,236,255,.5)', 2);

    dibujarTrailer(st);
    dibujarImanes();
    var pCr = px({ x: 2.5, y: -2.5 });
    texto('INSTANTE CRÍTICO t₁ · el vuelco (punto de vuelco = P₂)', pCr.x + 4, pCr.y, 'rgba(255,120,120,.8)', 10);

    dibujarCorte(st);
    if (dclActivo) dibujarFuerzas(st);
    dibujarCinta();
    dibujarTransportador();
  }

  function dibujarTrailer(st) {
    var cte = pez(C.rhoT, st.phi);
    var p = px(cte);
    var psi = rumboTrailer(st);
    var lr = 6 * escala, al = 1.5 * escala;   // semilargo / semiancho del tráiler (mundo: 12 × 3)
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-psi);
    // deriva de vuelco: se corre hacia afuera (+y local = afuera) y gira al caer
    var k = st.lean / 90;
    ctx.translate(0, k * 1.3 * escala);
    ctx.rotate(k * 0.32);
    // carga que «se le sale de la base»
    if (st.carga > 0 || st.fase === 'desp' || st.fase === 'vuelco' || st.fase === 'volcado') {
      ctx.save();
      ctx.translate(0, (1.7 + st.carga * 1.6) * escala);
      ctx.rotate(st.carga * 0.5);
      rect(-lr * 0.8, -al * 0.85, lr * 1.5, al * 1.7, '#b48a4a');
      ctx.strokeStyle = '#0a0f1e'; ctx.lineWidth = 1;
      ctx.strokeRect(-lr * 0.8, -al * 0.85, lr * 1.5, al * 1.7);
      ctx.restore();
    }
    // chasis + ruedas
    rect(-lr, -al, 2 * lr, 2 * al, '#26304c');
    [-lr * 0.62, lr * 0.5].forEach(function (wx) {
      rect(wx - 0.6 * escala, -al - 0.35 * escala, 1.2 * escala, 0.45 * escala, '#11151f');
      rect(wx - 0.6 * escala, al - 0.1 * escala, 1.2 * escala, 0.45 * escala, '#11151f');
    });
    // caja alta (la que mata)
    if (st.lean < 60) {
      rect(-lr * 0.9, -al * 0.92, lr * 1.65, al * 1.84, '#9fb4d8');
      rect(lr * 0.55, -al * 0.8, lr * 0.35, al * 1.6, '#5d7099');   // cabina
    } else {
      rect(-lr * 0.9, -al * 0.5, lr * 1.65, al * 1.0, '#9fb4d8'); // volcada: se ve el costado
    }
    ctx.strokeStyle = '#0a0f1e'; ctx.lineWidth = 1;
    ctx.strokeRect(-lr * 0.9, -al * 0.92, lr * 1.65, al * 1.84);
    if (st.lean >= 75) texto('VOLCADO · sobre el costado', 0, -al * 1.9, 'rgba(255,120,120,.9)', 9, 'center');
    // faros en maniobra
    if (st.fase === 'man' || st.fase === 'rasp') {
      var g2 = ctx.createRadialGradient(lr * 0.9, 0, 2, lr * 0.9, 0, lr);
      g2.addColorStop(0, 'rgba(255,240,200,.45)'); g2.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(lr * 0.9, 0, Math.max(0.5, lr), 0, 7); ctx.fill();
    }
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

  /* ---- corte A–A: peralte θ, transportador y torcas al punto de vuelco ---- */
  function panelCorte() {
    var w = Math.min(330, W * 0.46), h = 168;
    var x = W - w - 12, y = H - h - 12;
    return { x: x, y: y, w: w, h: h };
  }
  function geomCorte() {
    var P = panelCorte();
    var V = { x: P.x + 26, y: P.y + (P.h - 34) };          // vértice (borde interno, bajo)
    var L = P.w - 52;
    var H1 = { x: V.x + L, y: V.y };                       // horizontal
    var H2 = { x: V.x + L * Math.cos(rad(C.th)), y: V.y - L * Math.sin(rad(C.th)) }; // pendiente (borde exterior)
    return { P: P, V: V, H1: H1, H2: H2, L: L };
  }

  function dibujarCorte(st) {
    var g = geomCorte(), P = g.P;
    ctx.fillStyle = 'rgba(10,15,30,.92)'; ctx.fillRect(P.x, P.y, P.w, P.h);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(230,236,255,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(P.x, P.y, P.w, P.h); ctx.setLineDash([]);
    texto('CORTE A–A · PERALTE (medición del ángulo θ)', P.x + 8, P.y + 12, 'rgba(230,236,255,.65)', 10);
    // suelo y pendiente (el borde exterior es el lado ALTO)
    linea(g.V.x, g.V.y, g.H1.x, g.H1.y, '#8b93ad', 2);
    linea(g.V.x, g.V.y, g.H2.x, g.H2.y, '#c9d3f2', 3);
    ctx.fillStyle = 'rgba(80,110,160,.12)';
    ctx.beginPath(); ctx.moveTo(g.V.x, g.V.y); ctx.lineTo(g.H2.x, g.H2.y); ctx.lineTo(g.H2.x, g.H2.y + 10); ctx.lineTo(g.V.x, g.V.y + 10); ctx.closePath(); ctx.fill();
    texto('borde interior', g.V.x + 2, g.V.y + 12, 'rgba(230,236,255,.4)', 8);
    texto('borde exterior (alto)', g.H2.x - 2, g.H2.y - 10, 'rgba(230,236,255,.4)', 8, 'right');
    // arco del ángulo θ
    ctx.strokeStyle = '#ffd489'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(g.V.x, g.V.y, 30, -rad(C.th), 0, false); ctx.stroke();
    texto('θ = ' + num(C.th, 1) + '°', g.V.x + 40, g.V.y - 14, '#ffd489', 11);

    // --- mini tráiler sobre la pendiente (corte) ---
    var esp = g.L * 0.42;                                  // huella sobre la pendiente (~e)
    // punto de contacto de la balancina de afuera (BORDE exterior de la rueda de afuera)
    var B = { x: g.V.x + g.L * 0.78 * Math.cos(rad(C.th)), y: g.V.y - g.L * 0.78 * Math.sin(rad(C.th)) };
    var amag = -rad(C.th);
    var I = { x: B.x + Math.cos(Math.PI + amag) * esp, y: B.y + Math.sin(Math.PI + amag) * esp }; // rueda de adentro
    var M = { x: (B.x + I.x) / 2, y: (B.y + I.y) / 2 };
    var alt = 30;                                          // altura del CM dibujado
    var leanR = rad(st.lean);
    ctx.save();
    // pivotea en B (la balancina de afuera) hacia el lado exterior (horario en pantalla)
    ctx.translate(B.x, B.y);
    ctx.rotate(leanR);
    ctx.translate(-B.x, -B.y);
    // ruedas
    ctx.fillStyle = '#11151f';
    ctx.beginPath(); ctx.arc(B.x, B.y, 3.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(I.x, I.y, 3.4, 0, 7); ctx.fill();
    // chasis + caja alta sobre la línea de ruedas
    var nrm = { x: Math.sin(rad(C.th)), y: Math.cos(rad(C.th)) };   // normal a la pendiente
    function enPendiente(fx, fy) {
      // fx = fracción de I→B ; fy = altura sobre la pendiente (px)
      return { x: I.x + (B.x - I.x) * fx + nrm.x * fy, y: I.y + (B.y - I.y) * fy * 0 + (B.y - I.y) * fx - nrm.y * fy };
    }
    var a1 = enPendiente(-0.12, 6), a2 = enPendiente(1.12, 6), a3 = enPendiente(1.12, 13), a4 = enPendiente(-0.12, 13);
    ctx.fillStyle = '#26304c';
    ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.lineTo(a3.x, a3.y); ctx.lineTo(a4.x, a4.y); ctx.closePath(); ctx.fill();
    var b1 = enPendiente(0.05, 13), b2 = enPendiente(1.05, 13), b3 = enPendiente(1.05, alt), b4 = enPendiente(0.05, alt);
    ctx.fillStyle = st.lean > 55 ? '#5d7099' : '#9fb4d8';
    ctx.beginPath(); ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y); ctx.lineTo(b3.x, b3.y); ctx.lineTo(b4.x, b4.y); ctx.closePath(); ctx.fill();
    // rasgadura en la balancina de afuera (punto de vuelco)
    if (st.fase !== 'man') {
      ctx.strokeStyle = 'rgba(255,120,120,.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(B.x - 8, B.y + 2); ctx.lineTo(B.x + 6, B.y - 2); ctx.stroke();
      texto('punto de vuelco', B.x - 4, B.y + 12, 'rgba(255,120,120,.85)', 8, 'center');
    }
    ctx.restore();

    // cartel de la escena (datos del expediente)
    rect(P.x + P.w - 118, P.y + 22, 108, 46, '#141b30');
    ctx.strokeStyle = '#3a4666'; ctx.strokeRect(P.x + P.w - 118, P.y + 22, 108, 46);
    texto('V_reg = ' + num(C.vreg, 0) + ' km/h', P.x + P.w - 110, P.y + 32, '#ffd489', 10);
    texto('h del CM = ' + num(C.h, 1) + ' m', P.x + P.w - 110, P.y + 45, '#ffd489', 10);
    texto('m = ' + num(C.m, 0) + ' kg (¡se cancela!)', P.x + P.w - 110, P.y + 58, 'rgba(230,236,255,.55)', 8);

    if (dclActivo || herramienta === 'sensor') dibujarTorcas(st, B, M, nrm, alt);
  }

  function dibujarTorcas(st, B, M, nrm, alt) {
    var P = panelCorte();
    // CM reconstruido en el panel (sobre la cabina dibujada)
    var cm = { x: M.x + nrm.x * (alt - 4), y: M.y - nrm.y * (alt - 4) };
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
    flecha(cm.x, cm.y, cm.x, cm.y + 26, '#ff7d7d', 'P = m·g = ' + sig(C.m * G) + ' N');
    var vMs = st.v / 3.6;
    var fcf = C.m * vMs * vMs / C.R;
    flecha(cm.x, cm.y, cm.x + 30, cm.y, '#ffd489', '"centrífuga" = m·v²/R = ' + sig(fcf) + ' N');
    // comparación de torcas al borde B (la condición límite verificada)
    var tVol = fcf * (C.h - C.x * C.tt);       // m·v²/R · (h − (e/2)·tan θ)
    var tEst = C.m * G * (C.x + C.h * C.tt);   // m·g · (e/2 + h·tan θ)
    ctx.strokeStyle = '#57e0c8'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(B.x, B.y, 5, 0, 7); ctx.stroke();
    texto('τ vuelco (en B) = ' + sig(tVol) + ' N·m', P.x + 8, P.y + P.h - 26, '#ffd489', 9);
    texto('τ estabilizante = ' + sig(tEst) + ' N·m', P.x + 8, P.y + P.h - 15, '#57e0c8', 9);
    texto(tVol > tEst ? 'τ vuelco supera el estabilizante → VOLCA'
      : 'τ estabilizante domina → se sostiene', P.x + 8, P.y + 28, tVol > tEst ? '#ff7d7d' : '#57e0c8', 9);
  }

  /* ---- DCL de fuerzas del tráiler (marco inercial, plano del corte) ----
     Equilibrio a la rapidez v del barril (ruedas sin deslizar, tráiler rígido):
       N = m·g·cos θ + m·v²/R·sen θ    (normal de las ruedas)
       f = m·g·sen θ − m·v²/R·cos θ    (roce lateral; f > 0 sube la pendiente)
     En el límite del vuelco toda N se concentra en la balancina exterior B. */
  function panelFuerzas() {
    var P = panelCorte();
    return { x: Math.max(8, P.x - P.w - 12), y: P.y, w: P.w, h: P.h };
  }
  function dibujarFuerzas(st) {
    var F = panelFuerzas();
    var a = rad(C.th), vMs = st.v / 3.6;
    var mg = C.m * G, fc = C.m * vMs * vMs / C.R;
    var N = mg * Math.cos(a) + fc * Math.sin(a);
    var f = mg * Math.sin(a) - fc * Math.cos(a);
    ctx.fillStyle = 'rgba(10,15,30,.92)'; ctx.fillRect(F.x, F.y, F.w, F.h);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(230,236,255,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(F.x, F.y, F.w, F.h); ctx.setLineDash([]);
    texto('DCL DE FUERZAS', F.x + 8, F.y + 12, 'rgba(230,236,255,.65)', 10);
    var enEq = st.fase === 'man' || st.fase === 'rasp' || st.fase === 'desp';   // antes de t1: curva estable
    texto(enEq ? 'equilibrio: la curva sostiene el tráiler (marco inercial)' : 'fuera de equilibrio: el tráiler ya vuelca (v cae)',
      F.x + 8, F.y + F.h - 50, enEq ? '#57e0c8' : '#ff7d7d', 9);
    var O = { x: F.x + F.w * 0.5, y: F.y + F.h * 0.36 };      // centro de masas
    var k = 40 / Math.max(mg, N, Math.abs(f), 1);             // px por newton (escala común)
    var ux = Math.cos(a), uy = Math.sin(a);
    // calzada: recta por O con pendiente θ (cartesiano y hacia arriba → pantalla y hacia abajo)
    linea(O.x - 80 * ux, O.y + 80 * uy, O.x + 80 * ux, O.y - 80 * uy, '#c9d3f2', 2);
    ctx.fillStyle = '#c9d3f2'; ctx.beginPath(); ctx.arc(O.x, O.y, 3, 0, 7); ctx.fill();
    function flechaF(x2, y2, c, et, lx, ly) {
      linea(O.x, O.y, x2, y2, c, 2);
      var an = Math.atan2(y2 - O.y, x2 - O.x);
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - 7 * Math.cos(an - 0.4), y2 - 7 * Math.sin(an - 0.4));
      ctx.lineTo(x2 - 7 * Math.cos(an + 0.4), y2 - 7 * Math.sin(an + 0.4));
      ctx.closePath(); ctx.fill();
      texto(et, lx, ly, c, 9);
    }
    // P = m·g hacia abajo; N normal a la calzada; f a lo largo de la calzada
    flechaF(O.x, O.y + k * mg, '#ff7d7d', 'P = m·g', O.x + 6, O.y + k * mg + 8);
    flechaF(O.x - k * N * Math.sin(a), O.y - k * N * Math.cos(a), '#7ddcff', 'N (ruedas)', O.x - k * N * Math.sin(a) - 4, O.y - k * N * Math.cos(a) - 6);
    flechaF(O.x + k * f * Math.cos(a), O.y - k * f * Math.sin(a), '#ffd489', 'f (roce)', O.x + k * f * Math.cos(a) + 6, O.y - k * f * Math.sin(a) + (f >= 0 ? -4 : 10));
    texto('v = ' + num(st.v, 0) + ' km/h · m·v²/R = ' + sig(fc) + ' N (hacia el centro)', F.x + 8, F.y + F.h - 38, 'rgba(230,236,255,.8)', 9);
    texto('N = m·g·cos θ + m·v²/R·sen θ = ' + sig(N) + ' N', F.x + 8, F.y + F.h - 26, '#7ddcff', 9);
    texto('f = m·g·sen θ − m·v²/R·cos θ = ' + sig(f) + ' N' + (f >= 0 ? ' (sube la pendiente)' : ' (baja la pendiente)'), F.x + 8, F.y + F.h - 14, '#ffd489', 9);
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
    var bh = -rad(trans.brazo);
    linea(g.V.x, g.V.y, g.V.x + Math.cos(bh) * (r + 6), g.V.y + Math.sin(bh) * (r + 6), '#ffd489', 2);
    ctx.beginPath(); ctx.arc(g.V.x + Math.cos(bh) * (r + 6), g.V.y + Math.sin(bh) * (r + 6), 4, 0, 7); ctx.fillStyle = '#ffd489'; ctx.fill();
    ctx.restore();
  }

  /* ---------------- barril de tiempo ---------------- */
  function faseTexto(st) {
    return st.fase === 'man' ? 'maniobra en la curva · sobre sus ruedas'
      : st.fase === 'rasp' ? 'raspadura de balancina en la rueda de afuera'
      : st.fase === 'desp' ? 'la carga se corre de la base'
      : st.fase === 'vuelco' ? 'vuelco al costado'
      : 'volcado · inmóvil en la calzada';
  }
  function pintarLecturas() {
    var st = state(t);
    $('lect-t').textContent = 't = ' + num(t, 2) + ' s';
    $('lect-v').textContent = 'v = ' + num(st.v, 0) + ' km/h';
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
    var slow = Math.abs(t - C.t1) < 0.45 ? 0.25 : 1;      // cámara lenta en t₁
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
    $('med-mu').textContent = 'V_reg = ' + num(C.vreg, 0) + ' km/h (taquígrafo)';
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
    return dm <= (tol || 8) ? mejor : null;
  }
  function soltarCinta() {
    if (!cinta || !cinta.a.mag || !cinta.b.mag) { toast('La cinta necesita dos puestos topográficos (imanes).'); return; }
    var ids = [cinta.a.mag.id, cinta.b.mag.id].sort().join('-');
    var md = Math.hypot(cinta.b.x - cinta.a.x, cinta.b.y - cinta.a.y);
    if (ids === 'A-O') { registrar('R', Math.round(md * 10) / 10); toast('Diligencia registrada: ancho de vía e = ' + num(Math.round(md * 10) / 10, 1) + ' m.'); }
    else if (ids === 'P1-P2') { registrar('d', Math.round(md * 10) / 10); toast('Diligencia registrada: radio de la curva R = ' + num(Math.round(md * 10) / 10, 1) + ' m.'); }
    else toast('Medición libre (' + num(md, 1) + ' m) · para el expediente sirve O→A (ancho de vía) o P₁→P₂ (radio de la curva).');
  }

  /* ---------------- informe pericial ---------------- */
  function liberarInforme() {
    $('pep-candado').hidden = true; $('pep').hidden = false;
    $('p-masa').textContent = num(C.m, 0) + ' kg';
    $('p-h').textContent = num(C.h, 1) + ' m';
    $('p-vreg').textContent = num(C.vreg, 0) + ' km/h';
    $('p-e').textContent = num(med.R, 1) + ' m';
    $('p-th').textContent = num(med.th, 1) + '°';
    $('p-R').textContent = num(med.d, 1) + ' m';
  }
  function parseNum(s) {
    if (s == null) return NaN;
    s = String(s).trim().replace(',', '.');
    return parseFloat(s);
  }
  function esperados() {
    // ¡con LO QUE USTED MIDIO!: e = med.R (O→A), θ = med.th, R = med.d (P₁→P₂)
    var e = med.R, Rr = med.d, tt = Math.tan(rad(med.th)), x = e / 2;
    function vv(hh) { return Math.sqrt(G * Rr * (x + hh * tt) / (hh - x * tt)); }
    var a = vv(C.h);
    var b = Math.sqrt(G * Rr * x / C.h);
    var c1 = C.vregMs - a;
    var c2 = vv(C.h / 2);
    return { a: a, b: b, c1: c1, c2: c2 };
  }
  function erroresDe(parte, E) {
    var e = med.R, Rr = med.d, tt = Math.tan(rad(med.th)), x = e / 2, h = C.h;
    if (parte === 'a') return [
      { v: Math.sqrt(G * Rr * (e + h * tt) / (h - e * tt)), t: 'Usaste el ancho de vía e completo como brazo horizontal del peso: el CM está al medio, la distancia al borde de afuera es <strong>e/2</strong>.' },
      { v: E.b, t: 'Olvidaste el peralte (usaste la fórmula plana). Con calzada inclinada θ el peralte suma brazo estabilizante: v = √( g·R·(e/2 + h·tan θ)/(h − (e/2)·tan θ) ).' },
      { v: Math.sqrt(G * Rr * (x + h * Math.sin(rad(med.th))) / (h - x * Math.sin(rad(med.th)))), t: 'Confundiste <strong>tan θ</strong> con <strong>sen θ</strong>: el brazo del peralte entra por la tangente, no por el seno.' },
      { v: Math.sqrt(C.m * G * Rr * (x + h * tt) / (h - x * tt)), t: 'Metiste la masa del tráiler: <strong>la masa se cancela</strong> (multiplica a ambos miembros de la igualdad de torcas). Mida de nuevo sin la m.' },
      { v: E.a * 3.6, t: 'Diste la rapidez en km/h (taquígrafo de la escena). El informe se redacta en m/s.' }
    ];
    if (parte === 'b') return [
      { v: Math.sqrt(G * Rr * e / h), t: 'Usaste el ancho de vía e completo: el brazo del peso es <strong>e/2</strong> (del centro del tráiler al borde de afuera).' },
      { v: Math.sqrt(C.m * G * Rr * x / h), t: 'Metiste la masa del tráiler: <strong>la masa se cancela</strong>.' },
      { v: E.a, t: 'Esa es la rapidez de la parte (a), con peralte. La parte (b) pide la misma curva <strong>plana</strong> (θ = 0): v_plana = √(g·R·(e/2)/h).' },
      { v: E.b * 3.6, t: 'Velocímetro en km/h: convierta a m/s (÷3,6).' }
    ];
    return [
      { v: C.vreg - E.a, t: '<strong>km/h → m/s olvidado.</strong> El taquígrafo está en km/h: primero convierta V_reg ÷3,6 y después reste en m/s.' },
      { v: (C.vregMs - E.a) * 3.6, t: 'Ese exceso quedó en km/h. La consigna lo pide en m/s: (V_reg ÷3,6) − v_vuelco.' },
      { v: E.a - C.vregMs, t: 'Invertiste el orden de la resta: el exceso es lo registrado <strong>menos</strong> lo que la curva aguantaba (positivo: venía de más).' },
      { v: E.a, t: 'Esa es la rapidez de la parte (a): olvidaste el cambio a h/2. Recuerda que <strong>v ∝ 1/√h ⇒ con el CM a h/2 el límite se multiplica por ≈ √2</strong> (¡la caja alta mata!).' },
      { v: E.a / Math.SQRT2, t: 'Con el CM más <strong>BAJO</strong> la estabilidad SUBE: al pasar de h a h/2 la rapidez límite se multiplica por √2, no se divide.' },
      { v: E.c2 * 3.6, t: 'Diste la nueva rapidez en km/h. El informe va en m/s.' }
    ];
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
        ? ' ' + OK_ICO + ' (i) exceso = ' + num(E.c1, 2) + ' m/s · (ii) v límite con h/2 = ' + num(E.c2, 2) + ' m/s'
        : ' ' + OK_ICO + ' ' + num(E[parte], 3) + ' m/s · correcto al intento ' + intentos[parte];
      fb.innerHTML = '<strong>Correcto.</strong>' + extra;
      fb.style.color = '#57e0c8';
      if (parte === 'a') { $('in-b').disabled = false; }
      if (parte === 'b') { $('in-c1').disabled = false; $('in-c2').disabled = false; }
      if (resuelto.a && resuelto.b && resuelto.c) $('btn-firmar').disabled = false;
      return;
    }
    // error típico: se cotejan los dos campos de la parte (c)
    var lista = erroresDe(parte, E);
    var vals = parte === 'c'
      ? [parseNum($('in-c1').value), parseNum($('in-c2').value)]
      : [parseNum($('in-' + parte).value)];
    var pillado = null;
    lista.forEach(function (er) {
      vals.forEach(function (val) {
        if (isFinite(val) && Math.abs(val - er.v) <= 0.025 * Math.max(Math.abs(er.v), 1e-6)) pillado = er;
      });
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
    var eS = num(med.R, 1), thS = num(med.th, 1), RS = num(med.d, 1), hS = num(C.h, 1);
    if (parte === 'a') return [
      'Modelo: marco no inercial del tráiler. En el límite del vuelco toda la normal se concentra en el borde exterior B de la balancina de afuera; tome <strong>torcas respecto de B</strong> (el peso m·g da brazo estabilizante e/2 + peralte; la «centrífuga» m·v²/R da brazo volcante h).',
      'Ecuación de torcas en el límite: m·v²/R · (h − (e/2)·tan θ) = m·g · (e/2 + h·tan θ). Notará que <strong>la masa se cancela</strong>.',
      'Despeje: v_vuelco = √( g·R·(e/2 + h·tan θ) / (h − (e/2)·tan θ) ).',
      'Con sus mediciones (e = ' + eS + ' m, θ = ' + thS + '°, R = ' + RS + ' m) y h = ' + hS + ' m: v_vuelco = √(9,8·' + RS + '·(' + eS + '/2 + ' + hS + '·tan ' + thS + '°)/(' + hS + ' − (' + eS + '/2)·tan ' + thS + '°)) = ' + num(E.a, 3) + ' m/s.'
    ];
    if (parte === 'b') return [
      'Modelo: la misma curva, pero <strong>plana</strong> (θ = 0). El peralte deja de aportar brazo y la fórmula se simplifica mucho.',
      'Ecuación de torcas con θ = 0: m·v²/R · h = m·g · (e/2) (la masa, de nuevo, se cancela).',
      'Despeje: v_plana = √( g·R·(e/2)/h ).',
      'Con e = ' + eS + ' m, R = ' + RS + ' m, h = ' + hS + ' m: v_plana = √(9,8·' + RS + '·(' + eS + '/2)/' + hS + ') = ' + num(E.b, 3) + ' m/s.'
    ];
    return [
      'Modelo: encadene lo ya resuelto — el registro del taquígrafo V_reg viene en <strong>km/h</strong> y el informe va en m/s.',
      'Conversión obligatoria: V_reg = ' + num(C.vreg, 0) + ' km/h → ' + num(C.vregMs, 3) + ' m/s (÷3,6).',
      '(i) exceso = V_reg [m/s] − v_vuelco = ' + num(C.vregMs, 2) + ' − ' + num(E.a, 2) + ' = ' + num(E.c1, 2) + ' m/s. (ii) rehaga las torcas con el CM a h/2 = ' + num(C.h / 2, 2) + ' m: observe que <strong>v ∝ 1/√h ⇒ h/2 ⇒ v × √2</strong> (aprox.).',
      'Con sus datos: v límite con h/2 = √(g·R·(e/2 + (h/2)·tan θ)/((h/2) − (e/2)·tan θ)) = ' + num(E.c2, 3) + ' m/s.'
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
  function firmar() {
    var secV = $('sec-veredicto'); secV.hidden = false;
    var filas = [
      ['Ancho de vía e', med.R, C.e, ' m', 'e entra en (a), (b) y (c): es el brazo del peso (e/2). Un error en e cambia la rapidez límite en las tres partes.'],
      ['Peralte θ', med.th, C.th, '°', 'θ solo entra en (a) y en (c), por el aporte del peralte. En (b) la curva es plana y θ no interviene.'],
      ['Radio R', med.d, C.R, ' m', 'R entra en todas las rapideces como factor √R: un error en R escala v por la misma proporción en (a), (b) y (c).']
    ];
    var todoBien = true;
    var txt = '<p><strong>Cotejo con fotogrametría del Complejo.</strong> Sus diligencias frente a la medición oficial de la escena:</p><ul>';
    filas.forEach(function (f) {
      var desv = Math.abs(f[1] - f[2]) / f[2];
      var bien = desv <= 0.05;
      if (!bien) todoBien = false;
      txt += '<li>' + f[0] + ': usted ' + num(f[1], 1) + f[3] + ' · oficial ' + num(f[2], 1) + f[3] +
        ' — <strong>' + (bien ? 'coincide' : 'discrepa') + '</strong> (' + num(desv * 100, 1) + ' %)' + (bien ? '' : '. <em>Dónde se equivocó:</em> ' + f[4]) + '</li>';
    });
    txt += '</ul>';
    var excesoKmh = C.vreg - C.vuel * 3.6;
    txt += '<p><strong>Lo que pasó.</strong> El tráiler venía a ' + num(C.vreg, 0) + ' km/h (taquígrafo) y su máxima estable para esa curva era ≈ ' +
      num(C.vuel, 1) + ' m/s (' + num(C.vuel * 3.6, 0) + ' km/h): <strong>la rebasó en ' + num(excesoKmh, 1) + ' km/h</strong>. ' +
      'La carga se corrió de la base, la balancina de afuera raspó el pavimento —esa rasgadura es el punto de vuelco— y el momento volcante m·v²/R · (h − (e/2)·tan θ) superó al estabilizante m·g · (e/2 + h·tan θ): ' +
      'toda la normal acabó concentrada en el borde exterior y el tráiler se fue al costado en el instante crítico t₁. ' +
      'La masa del tráiler no hizo falta: se cancela en el balance de torcas.</p>';
    txt += '<p><strong>Con el centro de masa a la mitad de la altura (h/2 = ' + num(C.h / 2, 1) + ' m)</strong>, la misma curva habría aguantado hasta ≈ ' +
      num(C.vuelH2, 1) + ' m/s (' + num(C.vuelH2 * 3.6, 0) + ' km/h), muy por sobre los ' + num(C.vreg, 0) + ' km/h reales del registro: con esa caja alta el vuelco era cuestión de rapidez, no de suerte. <strong>La caja alta mata.</strong></p>';
    txt += '<p><strong>Veredicto.</strong> El tráiler venía a ' + num(C.vreg, 0) + ' km/h y su máxima estable era ≈ ' + num(C.vuel, 1) + ' m/s: la rebasó en ' +
      num(excesoKmh, 1) + ' km/h. Sin el aporte del peralte (curva plana) el límite habría caído a ' + num(C.vplana, 1) + ' m/s —el peralte todavía frenó la tragedia—; con el CM a h/2, la curva habría aguantado muy por sobre la velocidad real.</p>';
    $('veredicto-texto').innerHTML = txt;
    $('sello-final').hidden = !todoBien;
    $('sello-reabierto').hidden = todoBien;
    $('ficha-estado').textContent = todoBien ? 'Informe firmado · informe aprobado.' : 'Informe firmado · caso reabierto por discrepancia en las mediciones.';
    $('btn-firmar').disabled = true;
    secV.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function pintarFicha() {
    $('ficha-masa').textContent = num(C.m, 0) + ' kg';
    $('ficha-fp').textContent = 'h = ' + num(C.h, 1) + ' m';
    $('med-mu').textContent = 'V_reg = ' + num(C.vreg, 0) + ' km/h (taquígrafo)';
  }

  function nuevoExpediente() {
    gen++; t = 0; jugando = false; iconosPlay();
    C = generarCaso((Date.now() ^ (gen * 2654435761)) >>> 0);
    var slH = $('ctf-h'); if (slH) slH.value = Math.round(C.h * 10);
    actualizarCtf();
    med = { R: null, th: null, d: null };
    intentos = { a: 0, b: 0, c: 0 };
    resuelto = { a: false, b: false, c: false };
    cinta = null; trans = null; dclActivo = false; herramienta = null;
    ['btn-cinta', 'btn-transportador', 'btn-sensor'].forEach(function (id) { $(id).setAttribute('aria-pressed', 'false'); });
    ['med-R', 'med-th', 'med-d'].forEach(function (id) { $(id).textContent = ' — '; $(id).style.color = ''; });
    pintarFicha();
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
    pintarLecturas(); dibujar();
  }

  /* ---------------- eventos ---------------- */
  function elegirHerr(h) {
    herramienta = herramienta === h ? null : h;
    ['btn-cinta', 'btn-transportador', 'btn-sensor'].forEach(function (id) {
      var maq = { 'btn-cinta': 'cinta', 'btn-transportador': 'transportador', 'btn-sensor': 'sensor' }[id];
      $(id).setAttribute('aria-pressed', herramienta === maq ? 'true' : 'false');
    });
    if (herramienta === 'cinta') { cinta = null; $('her-ayuda').textContent = 'Cinta: toque un puesto topográfico (O, A, P₁, P₂) y arrastre hasta otro; al soltar se registra la diligencia (O→A = ancho de vía · P₁→P₂ = radio de la curva).'; }
    else if (herramienta === 'transportador') { trans = { brazo: 0 }; $('her-ayuda').textContent = 'Transportador: en el corte A–A, arrastre el brazo amarillo hasta alinearlo con la pendiente. Al acercarse, se engancha y registra θ.'; dibujar(); }
    else if (herramienta === 'sensor') { $('her-ayuda').textContent = 'Sensor: el DCL de fuerzas (peso, normal, roce) y las torcas en el punto de vuelco siguen al instante del barril. Clic sobre el tráiler los oculta o los muestra.'; }
    else $('her-ayuda').textContent = 'Elige un instrumento y arrástralo sobre la planimetría. Los imanes lo enganchan a los puestos topográficos.';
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
      var st = state(t), cte = pez(C.rhoT, st.phi), pc = px(cte);
      if (Math.hypot(pc.x - p.sx, pc.y - p.sy) < 48) { dclActivo = !dclActivo; dibujar(); }
      else toast('El sensor debe apuntar al tráiler: haga clic sobre el vehículo.');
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

  function semilla() {
    var m2 = /[?&]seed=(\d+)/.exec(window.location.search || '');
    return m2 ? (parseInt(m2[1], 10) >>> 0) : ((Date.now() & 0xffffffff) >>> 0);
  }

  /* ---- ¿y si…?: altura del CM en vivo (contrafáctico, no entra en el informe) ---- */
  function actualizarCtf() {
    var sl = $('ctf-h'); if (!sl || !C) return;
    var hh = parseFloat(sl.value) / 10, x = C.e / 2, tt = Math.tan(rad(C.th));
    var v = Math.sqrt(G * C.R * (x + hh * tt) / (hh - x * tt));   // m/s, mismas torcas que esperados()
    var kmh = v * 3.6, dKmh = kmh - C.vuel * 3.6;
    $('ctf-h-v').textContent = num(hh, 1);
    $('ctf-out').innerHTML = 'Límite de vuelco con el CM a ' + num(hh, 1) + ' m: <strong>' + num(v, 2) + ' m/s (' + num(kmh, 0) + ' km/h)</strong>' +
      ' · frente a V_reg = ' + num(C.vreg, 0) + ' km/h: ' + (kmh >= C.vreg ? 'alcanzaría para aguantar' : 'no alcanzaría') +
      ' (Δ vs caja real = ' + (dKmh >= 0 ? '+' : '') + num(dKmh, 1) + ' km/h).';
  }

  function init() {
    cv = $('cv'); ctx = cv.getContext('2d');
    var slCtf = $('ctf-h'); if (slCtf) slCtf.addEventListener('input', actualizarCtf);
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
        if (ev.key === 'Enter') { ev.preventDefault(); entregar(id === 'in-a' ? 'a' : id === 'in-b' ? 'b' : 'c'); }
      });
    });
    $('btn-firmar').addEventListener('click', firmar);
    $('btn-reabrir').addEventListener('click', nuevoExpediente);

    C = generarCaso(semilla());
    var slH0 = $('ctf-h'); if (slH0) slH0.value = Math.round(C.h * 10);
    actualizarCtf();
    pintarFicha();
    pintarLecturas(); dibujar();
  }

  /* ---------------- hook mínimo de QA (solo lectura para el arnés) ---------------- */
  window.__caso06 = {
    med: function () { return { R: med.R, th: med.th, d: med.d }; },
    imanesPx: function () { return imanes().map(function (M) { var p = px(M); return { id: M.id, x: p.x, y: p.y }; }); },
    corte: function () { var g = geomCorte(); return { V: { x: g.V.x, y: g.V.y }, r: Math.min(46, g.L * 0.4), th: C.th }; },
    esperados: function () { return esperados(); },
    caso: function () {
      return {
        R: C.R, e: C.e, th: C.th, h: C.h, m: C.m,
        vreg: C.vreg, vregMs: C.vregMs,
        vuel: C.vuel, vuelH2: C.vuelH2, vplana: C.vplana,
        T: C.T, t1: C.t1, tr: C.tr, tp: C.tp
      };
    },
    firmado: function () { return !$('sec-veredicto').hidden; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
