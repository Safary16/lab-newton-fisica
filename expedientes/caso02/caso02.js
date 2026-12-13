/* =====================================================================
   EXPEDIENTES · Caso 02 «El lazo que falló» — MOTOR (caso02.js)
   Prototipo autocontenido · cero dependencias · español neutro · g = 9,8.
   Mismos IDs y forma del hook que caso01.js: el arnés qa_caso02.py es el
   mismo flujo de operador del piloto.

   FÍSICA (determinista: state(t) para cada instante):
   · Recorrido: rampa recta (ángulo θ) desde la plataforma a altura h →
     tramo llano → lazo vertical de radio R (centro a altura R).
   · Disipación declarada: los rieles mojados disipan energía mecánica en
     proporción al recorrido, del 0 % al 15 % al llegar al TOPE del lazo:
     E(s) = (1 − k(s))·E₀ con k(s) = 0,15·s/s_tope, s_tope = L_rampa + L_llano + π·R.
     Entonces v(s)² = 2·g·[(1 − k(s))·h − z(s)] y EN EL TOPE:
     v_tope² = 2·g·(0,85·h − 2·R)  ⇔  0,85·m·g·h = m·g·2R + ½·m·v_tope²  ✔
   · Contacto en el lazo: en un punto de ángulo φ (desde el fondo), con n hacia
     el centro: N − m·g·cos φ = m·v²/R  →  N(φ) = m·(v²/R + g·cos φ).
     En el tope (φ = π): N = m·(v²/R − g), y el criterio del curso para no
     desprenderse es N ≥ 0 ⇔ v_tope ≥ √(g·R). (Criterio del curso; en rigor el
     desprendimiento ocurre antes del tope — ver φ* abajo.)
   · Desprendimiento real: el riel deja de empujar cuando N(φ*) = 0:
       v(φ*)² = −g·R·cos φ*   y   v(φ*)² = 2g[(1 − k(s*))h − R(1 − cos φ*)]
       →  cos φ* = (2R − 2(1 − k(s*))·h) / (3R)   (se resuelve por barrido en φ).
     Con nuestros datos N_top < 0 SIEMPRE (h ≤ 2,875·R < 5R/1,7): el carrito se
     suelta siempre antes del tope, como en el siniestro real.
   · Tras el desprendimiento: tiro parabólico con velocidad tangencial
     v⃗* = v(φ*)·(cos φ*, sen φ*) hasta el pasto (y = 0).
   · Altura mínima del curso (referencia del informe):
     sin disipación: h_mín = 5R/2 = 2,5·R   ·   con disipación 15 %: 2,5·R/0,85.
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

  /* ================= generación del caso + tablas de estado ================= */
  function generarCaso(seed) {
    var r = rng(seed);
    var R = rango(r, 6, 14, 0.5);                    // radio del lazo (m)
    var fac = rango(r, 1.02, 1.15, 0.01);            // h = 2,5R·fac ⇒ cae con mojado, vuela con seco
    var h = 2.5 * R * fac;
    var th = rango(r, 24, 44, 2);                    // ángulo de la rampa (°)
    var m = rango(r, 300, 900, 50);                  // masa del carrito (kg) — se cancela
    var xg = -(2.4 * R + 4);                         // pie de la rampa (suelo)
    var Lin = h / Math.sin(rad(th));                 // largo de la rampa
    var xa = xg + Lin * Math.cos(rad(th));           // NO: la rampa sube al oeste ⇒ plataforma
    xa = xg - Lin * Math.cos(rad(th));               // plataforma hacia la izquierda (más alta)
    var Lf = -xg;                                    // llano hasta el ingreso del lazo (0,0)
    var sTop = Lin + Lf + Math.PI * R;
    var kTope = 0.15;

    function zyVel(s) {                              // z(s) y v(s)² sobre el recorrido rielado
      var k = kTope * (s / sTop);
      if (s <= Lin) return { z: h * (1 - s / Lin), v2: 2 * G * ((1 - k) * h - h * (1 - s / Lin)) };
      if (s <= Lin + Lf) return { z: 0, v2: 2 * G * ((1 - k) * h) };
      var phi = (s - Lin - Lf) / R, zz = R * (1 - Math.cos(phi));
      return { z: zz, v2: 2 * G * ((1 - k) * h - zz), phi: phi };
    }
    /* φ*: primer φ con N(φ) = m(v²/R + g·cos φ) = 0 */
    var phiStar = Math.PI;
    for (var i = 1; i <= 400; i++) {
      var p = Math.PI * i / 400;
      var s2 = Lin + Lf + R * p, k2 = kTope * (s2 / sTop);
      var vz = zyVel(s2).v2;
      var N = vz / R + G * Math.cos(p);              // N/m
      if (N <= 0) { phiStar = p; break; }
    }
    var sDes = Lin + Lf + R * phiStar;
    var vDes = Math.sqrt(Math.max(0.01, zyVel(sDes).v2));
    var posDes = { x: R * Math.sin(phiStar), y: R * (1 - Math.cos(phiStar)) };
    var velDes = { x: vDes * Math.cos(phiStar), y: vDes * Math.sin(phiStar) };
    var tauImp = (velDes.y + Math.sqrt(velDes.y * velDes.y + 2 * G * posDes.y)) / G;
    var posImp = { x: posDes.x + velDes.x * tauImp, y: 0 };

    /* tablas de tiempo (deterministas, acumuladas por integación numérica) */
    function tabla(serie) {                         // serie: [{s,x,y,v}] → [{t,s,x,y,v}]
      var out = [], tAc = 0;
      for (var i2 = 0; i2 < serie.length; i2++) {
        if (i2 > 0) {
          var a2 = serie[i2 - 1], b2 = serie[i2];
          var d2 = Math.hypot(b2.x - a2.x, b2.y - a2.y);
          var vv = Math.max(0.2, (a2.v + b2.v) / 2);
          tAc += d2 / vv;
        }
        out.push({ t: tAc, x: serie[i2].x, y: serie[i2].y, v: serie[i2].v, s: serie[i2].s });
      }
      return out;
    }
    var serie = [];
    var NP = 240;
    for (var j = 0; j <= NP; j++) {
      var ss = sDes * j / NP, datos = zyVel(ss);
      var px2, py2;
      if (ss <= Lin) { px2 = xa + ss * Math.cos(rad(th)); py2 = h - ss * Math.sin(rad(th)); }
      else if (ss <= Lin + Lf) { px2 = xg + (ss - Lin); py2 = 0; }
      else { px2 = R * Math.sin((ss - Lin - Lf) / R); py2 = R * (1 - Math.cos((ss - Lin - Lf) / R)); }
      serie.push({ s: ss, x: px2, y: py2, v: Math.sqrt(Math.max(0, datos.v2)) });
    }
    var tab = tabla(serie);
    var tDes = tab[tab.length - 1].t;
    var T = tDes + tauImp + 0.9;

    return {
      seed: seed, R: R, th: th, h: h, m: m, xg: xg, xa: xa, Lin: Lin, Lf: Lf, sTop: sTop,
      phiStar: phiStar, sDes: sDes, vDes: vDes, posDes: posDes, velDes: velDes,
      tauImp: tauImp, posImp: posImp, tab: tab, tDes: tDes, T: T,
      vTop: null,  // sin uso: el tope no se alcanza (queda documentado en el veredicto)
      base: { hMin: 2.5 * R, hMinMojado: 2.5 * R / 0.85 }
    };
  }

  /* ---------------- estado determinista state(t) ---------------- */
  function state(C, t) {
    if (t < 0) t = 0;
    if (t >= C.tDes + C.tauImp) {
      return { fase: 'impacto', x: C.posImp.x, y: 0, v: 0, phi: null };
    }
    if (t >= C.tDes) {
      var tau = t - C.tDes;
      return {
        fase: 'vuelo', phi: null,
        x: C.posDes.x + C.velDes.x * tau,
        y: C.posDes.y + C.velDes.y * tau - 0.5 * G * tau * tau,
        v: Math.hypot(C.velDes.x, C.velDes.y - G * tau)
      };
    }
    var tb = C.tab, lo = 0, hi = tb.length - 1;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (tb[mid].t <= t) lo = mid; else hi = mid; }
    var a = tb[lo], b = tb[hi];
    var f = (b.t - a.t) > 1e-9 ? (t - a.t) / (b.t - a.t) : 0;
    var s = a.s + (b.s - a.s) * f;
    var fase = s <= C.Lin ? 'rampa' : (s <= C.Lin + C.Lf ? 'llano' : 'lazo');
    return {
      fase: fase, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f,
      v: a.v + (b.v - a.v) * f,
      phi: fase === 'lazo' ? (s - C.Lin - C.Lf) / C.R : null
    };
  }

  /* ---------------- DOM / estado de juego ---------------- */
  var cv, ctx, W = 0, H = 0, dpr = 1;
  var C = null, gen = 1;
  var t = 0, jugando = false, velo = 1, raf = 0, ultimo = 0;
  var herramienta = null, cinta = null, trans = null, dclActivo = false;
  var med = { R: null, th: null, d: null };   // R=radio · th=ángulo rampa · d=altura de lanzamiento
  var intentos = { a: 0, b: 0, c: 0 }, resuelto = { a: false, b: false, c: false };

  function imanes() {
    return [
      { id: 'O', etiqueta: 'O · centro del lazo', x: 0, y: C.R },
      { id: 'A', etiqueta: 'A · borde del riel', x: 0, y: 0 },
      { id: 'P1', etiqueta: 'P₁ · plataforma', x: C.xa, y: C.h },
      { id: 'P2', etiqueta: 'P₂ · plomada', x: C.xa, y: 0 }
    ];
  }

  /* ============ mundo → píxeles ============ */
  var escala = 1, ox = 0, oy = 0;
  function medirMundo() {
    var x0 = Math.min(C.xa, C.posImp.x) - 6, x1 = Math.max(C.xa, C.posImp.x, 2 * C.R) + 8;
    var y1 = Math.max(C.h, 2 * C.R) + 8, y0 = -7;
    var hh = Math.max(240, H - 30), pad = 14;
    escala = Math.min((W - 2 * pad) / (x1 - x0), (hh - 2 * pad) / (y1 - y0));
    if (!(escala > 0) || !isFinite(escala)) escala = 1;
    ox = pad - x0 * escala + (W - 2 * pad - (x1 - x0) * escala) / 2;
    oy = pad + (hh - 2 * pad - (y1 - y0) * escala) / 2 + y1 * escala;
  }
  function px(p) { return { x: ox + p.x * escala, y: oy - p.y * escala }; }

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

    /* suelo */
    var g0 = px({ x: (C.xa + C.posImp.x) / 2, y: 0 }), anchoS = (Math.abs(C.posImp.x - C.xa) + 2 * C.R + 30) * escala;
    rect(g0.x - anchoS / 2, g0.y, anchoS, 2, '#22304d');

    /* rieles: rampa + llano + lazo */
    var pA = px({ x: C.xa, y: C.h }), pB = px({ x: C.xg, y: 0 }), pC2 = px({ x: 0, y: 0 });
    ctx.lineCap = 'round';
    linea(pA.x, pA.y, pB.x, pB.y, '#3a4b73', 4);                      // rampa
    linea(pB.x, pB.y, pC2.x, pC2.y, '#3a4b73', 4);                    // llano
    var cO = px({ x: 0, y: C.R });
    ctx.strokeStyle = '#3a4b73'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cO.x, cO.y, Math.max(0.5, C.R * escala), 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(125,203,255,.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cO.x, cO.y, Math.max(0.5, C.R * escala - 4), 0, 7); ctx.stroke();
    /* soportes del lazo */
    [[-0.7, 0.35], [0.7, 0.35]].forEach(function (dd) {
      linea(cO.x + dd[0] * C.R * escala, cO.y + dd[1] * C.R * escala, cO.x + dd[0] * C.R * escala, g0.y, 'rgba(58,75,115,.6)', 2);
    });

    /* plataforma de lanzamiento con totem */
    rect(pA.x - 3, pA.y, 42, 4, '#5d7099');
    linea(pA.x - 2, pA.y + 3, pA.x - 2, g0.y, '#232c44', 3);
    texto('«EL COMETA» · plataforma de suelta', pA.x - 4, pA.y - 12, 'rgba(230,236,255,.55)', 10);
    /* plomada (P₂) */
    ctx.setLineDash([3, 4]);
    linea(pA.x, pA.y, px({ x: C.xa, y: 0 }).x, px({ x: C.xa, y: 0 }).y, 'rgba(255,212,137,.35)', 1);
    ctx.setLineDash([]);

    /* cráter de impacto */
    var pI = px(C.posImp);
    ctx.strokeStyle = 'rgba(255,125,125,.7)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pI.x - 8, pI.y - 8); ctx.lineTo(pI.x + 8, pI.y + 2);
    ctx.moveTo(pI.x - 8, pI.y + 2); ctx.lineTo(pI.x + 8, pI.y - 8); ctx.stroke();
    texto('IMPACTO', pI.x, pI.y + 14, 'rgba(255,125,125,.7)', 9, 'center');

    /* trayectoria de vuelo punteada */
    if (st.fase === 'vuelo' || st.fase === 'impacto') {
      ctx.setLineDash([2, 5]);
      var pd = px(C.posDes), pi = px(C.posImp);
      ctx.strokeStyle = 'rgba(255,212,137,.45)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (var fq = 0; fq <= 1.001; fq += 0.05) {
        var tau2 = fq * C.tauImp;
        var q = px({ x: C.posDes.x + C.velDes.x * tau2, y: Math.max(0, C.posDes.y + C.velDes.y * tau2 - 0.5 * G * tau2 * tau2) });
        if (fq === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
      }
      ctx.stroke(); ctx.setLineDash([]);
    }

    /* instancia crítica: marca del desprendimiento */
    var pD = px(C.posDes);
    texto('t₁ · desprendimiento del riel', pD.x + 8, pD.y - 10, 'rgba(255,125,125,.8)', 10);

    dibujarCarro(st);
    dibujarImanes();
    dibujarPanel(st);
  }

  function dibujarCarro(st) {
    var p = px({ x: st.x, y: st.y });
    ctx.save(); ctx.translate(p.x, p.y);
    var g2 = ctx.createRadialGradient(0, 0, 1, 0, 0, 14);
    g2.addColorStop(0, 'rgba(255,196,92,.25)'); g2.addColorStop(1, 'rgba(255,196,92,0)');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.fill();
    rect(-11, -6, 22, 9, '#c46a6a'); rect(-6, -10, 12, 5, '#8d4747');
    ctx.strokeStyle = '#0a0f1e'; ctx.strokeRect(-11, -6, 22, 9);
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

  /* ---- panel de la rampa: transportador + DCL ---- */
  function panelCorte() {
    var w2 = Math.min(330, W * 0.46), h2 = 168;
    return { x: W - w2 - 12, y: H - h2 - 12, w: w2, h: h2 };
  }
  function geomCorte() {
    var P = panelCorte(), L = P.w - 52;
    var V = { x: P.x + 26, y: P.y + P.h - 34 };
    var H1 = { x: V.x + L, y: V.y };
    var H2 = { x: V.x - L * Math.cos(rad(C.th)), y: V.y - L * Math.sin(rad(C.th)) };
    return { P: P, V: V, H1: H1, H2: H2, L: L };
  }

  function dibujarPanel(st) {
    var g = geomCorte(), P = g.P;
    ctx.fillStyle = 'rgba(10,15,30,.92)'; ctx.fillRect(P.x, P.y, P.w, P.h);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(230,236,255,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(P.x, P.y, P.w, P.h); ctx.setLineDash([]);
    texto('ALZADO B–B · RAMPA (medición del ángulo θ)', P.x + 8, P.y + 12, 'rgba(230,236,255,.65)', 10);
    linea(g.V.x, g.V.y, g.H1.x, g.H1.y, '#8b93ad', 2);
    linea(g.H1.x, g.H1.y, g.V.x + 6, g.V.y, 'rgba(139,147,173,.3)', 6);
    linea(g.V.x, g.V.y, g.H2.x, g.H2.y, '#c9d3f2', 3);
    ctx.strokeStyle = '#ffd489'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(g.V.x, g.V.y, 30, Math.PI, Math.PI + rad(C.th), false); ctx.stroke();
    texto('θ = ' + num(C.th, 0) + '°', g.V.x - 44, g.V.y - 16, '#ffd489', 11);
    texto('llano', g.H1.x - 20, g.H1.y + 10, 'rgba(230,236,255,.5)', 9);
    texto('plataforma', g.H2.x + 6, g.H2.y + 2, 'rgba(230,236,255,.5)', 9);
    rect(P.x + P.w - 96, P.y + 24, 86, 30, '#141b30');
    ctx.strokeStyle = '#3a4666'; ctx.strokeRect(P.x + P.w - 96, P.y + 24, 86, 30);
    texto('rieles mojados', P.x + P.w - 88, P.y + 34, '#ffd489', 9);
    texto('disipan 15 %', P.x + P.w - 88, P.y + 46, 'rgba(230,236,255,.55)', 9);
    if (dclActivo || herramienta === 'sensor') dibujarDCL(st);
  }

  function dibujarDCL(st) {
    var p = px({ x: st.x, y: st.y });
    var mg = C.m * G;
    if (st.fase === 'vuelo') {
      flecha(p.x, p.y, p.x, p.y + 30, '#ff7d7d', 'P = ' + sig(mg) + ' N');
      texto('en vuelo: solo actúa el peso', p.x + 30, p.y + 6, '#ffd489', 9);
    } else if (st.fase === 'impacto') {
      texto('impacto · el registro termina', p.x + 10, p.y - 12, 'rgba(230,236,255,.6)', 9);
      flecha(p.x, p.y, p.x, p.y + 28, '#ff7d7d', 'P = ' + sig(mg) + ' N');
    } else if (st.fase === 'lazo') {
      var phi = st.phi;
      var v2 = st.v * st.v;
      var N = C.m * (v2 / C.R + G * Math.cos(phi));
      flecha(p.x, p.y, p.x, p.y + 30, '#ff7d7d', 'P = ' + sig(mg) + ' N');
      var cx = px({ x: 0, y: C.R });
      var dxN = cx.x - p.x, dyN = cx.y - p.y, Ln = Math.hypot(dxN, dyN) || 1;
      if (N > 0) {
        flecha(p.x, p.y, p.x + dxN / Ln * 26, p.y + dyN / Ln * 26, '#7ddcff', 'N = ' + sig(N) + ' N');
      } else {
        texto('N ≤ 0: el riel ya no empuja → se suelta', p.x + 24, p.y - 14, '#ff7d7d', 9);
      }
    } else {
      flecha(p.x, p.y, p.x, p.y + 30, '#ff7d7d', 'P = ' + sig(mg) + ' N');
      flecha(p.x, p.y, p.x, p.y - 28, '#7ddcff', 'N = ' + sig(mg) + ' N');
    }
  }

  /* ---------------- barril de tiempo ---------------- */
  function faseTexto(st) {
    return st.fase === 'rampa' ? 'descenso por la rampa'
      : st.fase === 'llano' ? 'acceso al lazo · adherido'
      : st.fase === 'lazo' ? 'dentro del lazo'
      : st.fase === 'vuelo' ? 'VUELO · carrito desprendido'
      : 'impacto en el pasto';
  }
  function pintarLecturas() {
    var st = state(C, t);
    $('lect-t').textContent = 't = ' + num(t, 2) + ' s';
    $('lect-v').textContent = 'v = ' + num(st.v * 3.6, 0) + ' km/h';
    $('lect-fase').textContent = faseTexto(st);
    var fr = Math.max(0, Math.min(1, t / C.T));
    $('tapo').style.left = (fr * 100) + '%';
    $('via-lleno').style.width = (fr * 100) + '%';
    $('marca-critica').style.left = (C.tDes / C.T * 100) + '%';
    var via = $('via');
    via.setAttribute('aria-valuemax', num(C.T, 1));
    via.setAttribute('aria-valuenow', num(t, 2));
    $('slowmo').hidden = !((jugando && Math.abs(t - C.tDes) < 0.5) || velo < 1);
  }
  function tic(ts) {
    if (!jugando) return;
    if (!ultimo) ultimo = ts;
    var dt = Math.min(0.05, (ts - ultimo) / 1000); ultimo = ts;
    var slow = Math.abs(t - C.tDes) < 0.5 ? 0.25 : 1;
    t = Math.min(C.T, t + dt * velo * slow);
    if (t >= C.T) { jugando = false; iconosPlay(); }
    pintarLecturas(); dibujar(); raf = requestAnimationFrame(tic);
  }
  function iconosPlay() { $('ico-play').hidden = jugando; $('ico-pausa').hidden = !jugando; }
  function setT(nuevo) { t = Math.max(0, Math.min(C.T, nuevo)); pintarLecturas(); dibujar(); }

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
    $('med-mu').textContent = '15 % de disipación';
    $('ficha-estado').textContent = 'Diligencia registrada (' + ['R', 'th', 'd'].filter(function (k) { return med[k] !== null; }).length + '/3). ' +
      (med.R !== null && med.th !== null && med.d !== null ? 'Informe pericial liberado.' : 'Faltan mediciones.');
    if (med.R !== null && med.th !== null && med.d !== null) liberarInforme();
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
    if (ids === 'A-O') { registrar('R', Math.round(md * 10) / 10); toast('Diligencia registrada: radio R = ' + num(Math.round(md * 10) / 10, 1) + ' m.'); }
    else if (ids === 'P1-P2') { registrar('d', Math.round(md * 10) / 10); toast('Diligencia registrada: altura de lanzamiento = ' + num(Math.round(md * 10) / 10, 1) + ' m.'); }
    else toast('Medición libre (' + num(md, 1) + ' m) · para el expediente sirve O→A (radio del lazo) o P₁→P₂ (altura de lanzamiento).');
  }

  /* ---------------- informe pericial ---------------- */
  function liberarInforme() {
    $('pep-candado').hidden = true; $('pep').hidden = false;
    $('p-masa').textContent = num(C.m, 0) + ' kg';
    $('p-mu').textContent = '15 % de la energía mecánica';
    $('p-R').textContent = num(med.R, 1) + ' m';
    $('p-th').textContent = num(med.th, 1) + '°';
    $('p-d').textContent = num(med.d, 1) + ' m';
  }
  function parseNum(s) {
    if (s == null) return NaN;
    return parseFloat(String(s).trim().replace(',', '.'));
  }
  function esperados() {
    var a = Math.sqrt(G * med.R);
    var b = 2.5 * med.R / 0.85;
    var c2 = 2.5 * med.R;
    return { a: a, b: b, c1: b - med.d, c2: c2 };
  }
  function erroresDe(parte, E) {
    if (parte === 'a') return [
      { v: G * med.R, t: 'Le faltó la raíz: g·R = ' + num(G * med.R, 0) + ' es v². En el tope: N + m·g = m·v²/R con N = 0 → v = √(g·R).' },
      { v: Math.sqrt(2 * G * med.R), t: 'Usó la energía de una caída (√(2g·R)). Aquí la condición es del equilibrio radial en el tope: N + m·g = m·v²/R → v = √(g·R).' },
      { v: Math.sqrt(G * 2 * med.R), t: 'Tomó el diámetro del lazo (2R) en vez del radio R en la condición del tope.' },
      { v: E.a * 3.6, t: 'Entregó la rapidez en km/h. El informe se redacta en m/s.' }
    ];
    if (parte === 'b') return [
      { v: 2.5 * med.R, t: 'Esa es sin la disipación de los rieles. Con mojado: 0,85·m·g·h = m·g·2R + ½·m·v² y v² = g·R → h = 2,5·R/0,85 (hay que DIVIDIR: se necesita más altura).' },
      { v: 2.5 * med.R * 0.85, t: 'Multiplicó por 0,85. Como los rieles disipan, la suelta necesita MÁS altura, no menos: h = 2,5·R/0,85.' },
      { v: 2 * med.R, t: 'Le falta la energía cinética mínima del tope (½·m·v² con v² = g·R). Con ella: h = 2,5·R.' },
      { v: E.b * 3.6, t: 'Eso es una rapidez en km/h; aquí se pide una altura en metros.' }
    ];
    return [
      { v: E.b + med.d, t: 'Sumó las alturas; el faltante es mínimo − medida: ' + num(E.c1, 2) + ' m.' },
      { v: med.d - E.b, t: 'Invirtió la resta (le dio negativo). El faltante es h_mín − h_medida = ' + num(E.c1, 2) + ' m.' },
      { v: 2.5 * med.R - med.d, t: 'Tomó la altura mínima de rieles SANOS (sin disipación) — esa es la pregunta (ii).' },
      { v: E.c2, t: 'Esa es la altura mínima sin disipación (parte ii). La (i) pide cuánto FALTÓ con los rieles mojados.' }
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
  function pistasDe(parte, E) {
    var RS = num(med.R, 1), hS = num(med.d, 1);
    if (parte === 'a') return [
      'Modelo: en el tope del lazo, peso y normal apuntan los DOS hacia el centro. El mínimo contacto es N = 0 (el riel deja de empujar justo en el límite).',
      'Ecuación radial: N + m·g = m·v²/R. Con N = 0 queda m·g = m·v²/R (la masa se cancela: el lazo no distingue carritos pesados).',
      'Despeje: v = √(g·R).',
      'Con su radio R = ' + RS + ' m: v = √(9,8·' + RS + ') = ' + num(E.a, 3) + ' m/s.'
    ];
    if (parte === 'b') return [
      'Modelo: energía desde la suelta hasta el tope (altura 2R), con la disipación declarada: 0,85·E inicial = E en el tope.',
      'Ecuaciones: 0,85·m·g·h = m·g·2R + ½·m·v_tope², con el v_tope mínimo de (a): v² = g·R.',
      'Despeje: 0,85·g·h = g·2R + ½·g·R = 2,5·g·R → h = 2,5·R/0,85.',
      'Con R = ' + RS + ' m: h = 2,5·' + RS + '/0,85 = ' + num(E.b, 3) + ' m.'
    ];
    return [
      'Modelo: encadene — h_mín mojada la de (b); h_mín seca = 2,5·R (sin el factor 0,85); la altura medida fue ' + hS + ' m.',
      '(i) faltante = h_mín − h_medida = ' + num(E.b, 2) + ' − ' + hS + ' = ' + num(E.c1, 2) + ' m.',
      '(ii) con rieles sanos: h = 2,5·R = ' + num(E.c2, 2) + ' m.',
      'Compare: con ' + hS + ' m la suelta alcanzaba con rieles sanos pero NO con los mojados — el mantenimiento era la diferencia.'
    ];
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
        ? ' ✓ (i) faltó ' + num(E.c1, 2) + ' m · (ii) sin disipación: ' + num(E.c2, 2) + ' m'
        : ' ✓ ' + num(E[parte], 3) + (parte === 'a' ? ' m/s' : ' m') + ' · correcto al intento ' + intentos[parte];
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
  /* ---- ¿y si…?: disipación k de los rieles en vivo (A8; contrafáctico, no entra en el informe) ---- */
  function actualizarCtf() {
    var sl = $('ctf-k'); if (!sl || !C) return;
    var k = parseFloat(sl.value) / 100, kR = 0.15;             // kR: disipación del caso (rieles mojados)
    var hMin = 2.5 * C.R / (1 - k), hMinR = 2.5 * C.R / (1 - kR), dH = hMin - hMinR;
    $('ctf-k-v').textContent = num(k * 100, 0) + ' %';
    $('ctf-out').innerHTML = 'Altura mínima para completar el lazo = ' + num(hMin, 2) + ' m (suelta del caso: ' + num(C.h, 2) + ' m) · <strong>' +
      (C.h >= hMin ? 'completa el lazo' : 'se desprende del riel en el tope') + '</strong> · Δ vs real = ' +
      (dH >= 0 ? '+' : '') + num(dH, 2) + ' m.';
  }

  function fmt(x) { var s = num(Number(x.toPrecision(4)), 4), p = s.split(','); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return p.join(','); }
  function desvioTexto(filas, claves) {
    var DONDE = {"R": "la cinta O→A no cubre el radio real del lazo: el puesto quedó desplazado sobre el alzado", "d": "el puesto de suelta se marcó a otra altura: el carro no se midió desde la plataforma", "th": "el transportador no se alineó con la rampa de subida"};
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
    var filas = [['Radio R', med.R, C.R, ' m'], ['Altura de lanzamiento', med.d, C.h, ' m'], ['Ángulo de la rampa', med.th, C.th, '°']];
    var todoBien = true, txt = '<p><strong>Cotejo con fotogrametría del Complejo.</strong> Sus diligencias frente a la medición oficial de la escena:</p><ul>';
    filas.forEach(function (f) {
      var desv = Math.abs(f[1] - f[2]) / f[2];
      var bien = desv <= 0.05;
      if (!bien) todoBien = false;
      txt += '<li>' + f[0] + ': usted ' + num(f[1], 1) + f[3] + ' · oficial ' + num(f[2], 1) + f[3] +
        ' — <strong>' + (bien ? 'coincide' : 'discrepa') + '</strong> (' + num(desv * 100, 1) + ' %)</li>';
    });
    txt += '</ul>';
    txt += desvioTexto(filas, ['R','d','th']);
    txt += '<p><strong>Lo que pasó.</strong> El carrito se soltó desde ' + num(C.h, 1) + ' m (' + num(C.xa, 0) + ' m al oeste del pie de la rampa). ' +
      'Con los rieles mojados, la altura mínima para completar el lazo era ' + num(C.base.hMinMojado, 1) + ' m: el carrito NO la alcanzó. ' +
      'Perdió contacto con el riel a ' + deg(C.phiStar).toFixed(0) + '° antes del tope (ese es el instante crítico t₁ del barril: N pasó a 0) y voló ' +
      num(Math.abs(C.posImp.x - C.posDes.x), 1) + ' m hasta el impacto. ' +
      'Con rieles SANOS la altura mínima habría sido ' + num(C.base.hMin, 1) + ' m y la suelta (' + num(C.h, 1) + ' m) sí alcanzaba:</p>' +
      '<p><strong>Veredicto.</strong> ' + (C.h > C.base.hMin
        ? 'El siniestro <em>se habría evitado con mantenimiento</em>: la altura de la suelta supera el mínimo de rieles sanos, pero la disipación del 15 % de los rieles mojados la dejó por debajo del mínimo real.'
        : 'Con la altura de la suelta, el lazo no se completaba ni con rieles sanos: el diseño de la atracción está comprometido.') +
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
    intentos = { a: 0, b: 0, c: 0 };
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
    if ($('ctf-k')) $('ctf-k').value = 15;
    actualizarCtf();
    pintarLecturas(); dibujar();
  }

  /* ---------------- eventos ---------------- */
  function elegirHerr(h2) {
    herramienta = herramienta === h2 ? null : h2;
    [['btn-cinta', 'cinta'], ['btn-transportador', 'transportador'], ['btn-sensor', 'sensor']].forEach(function (par) {
      $(par[0]).setAttribute('aria-pressed', herramienta === par[1] ? 'true' : 'false');
    });
    if (herramienta === 'cinta') { cinta = null; $('her-ayuda').textContent = 'Cinta: toque un puesto topográfico (O, A, P₁, P₂) y arrastre hasta otro; al soltar se registra la diligencia.'; }
    else if (herramienta === 'transportador') { trans = { brazo: 180 }; if (typeof dibujar === 'function') dibujar(); $('her-ayuda').textContent = 'Transportador: en el alzado B–B, arrastre el brazo amarillo hasta alinearse con la rampa. Al acercarse, se engancha y registra θ.'; }
    else if (herramienta === 'sensor') { $('her-ayuda').textContent = 'Sensor: haga clic sobre el carrito para ver el DCL del instante elegido con el barril.'; }
    else $('her-ayuda').textContent = 'Elija un instrumento y arrástrelo sobre el alzado. Los imanes lo enganchan a los puestos topográficos.';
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
      var w = { x: (p.sx - ox) / escala, y: (oy - p.sy) / escala };
      var im = imanCercano(w.x, w.y, 8);
      cinta = { a: { x: im ? im.x : w.x, y: im ? im.y : w.y, mag: im }, b: { x: w.x, y: w.y, mag: null } };
      dibujar();
    } else if (herramienta === 'transportador') {
      ev.preventDefault();
      var g = geomCorte();
      trans = trans || { brazo: 180 };
      trans.brazo = Math.max(0, Math.min(180, deg(Math.atan2(g.V.y - p.sy, p.sx - g.V.x))));
      dibujar();
    } else if (herramienta === 'sensor') {
      var st = state(C, t), pc = px({ x: st.x, y: st.y });
      if (Math.hypot(pc.x - p.sx, pc.y - p.sy) < 42) { dclActivo = !dclActivo; dibujar(); }
      else toast('El sensor debe apuntar al carrito: haga clic sobre él.');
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
      var objetivo = 180 - C.th;   // el brazo sube hacia la izquierda: la rampa cae hacia el lazo
      var ang = Math.max(0, Math.min(180, deg(Math.atan2(g.V.y - p.sy, p.sx - g.V.x))));
      if (Math.abs(ang - objetivo) < 4) ang = objetivo;
      trans.brazo = ang;
      dibujar();
    }
  }
  function alSubir() {
    if (herramienta === 'cinta' && cinta) soltarCinta();
    else if (herramienta === 'transportador' && trans) {
      if (Math.abs(trans.brazo - (180 - C.th)) < 0.05) {
        registrar('th', Math.round(C.th * 10) / 10);
        toast('Diligencia registrada: ángulo de la rampa θ = ' + num(Math.round(C.th * 10) / 10, 1) + '° (brazo enganchado).');
      } else {
        toast('Brazo a ' + num(180 - trans.brazo, 1) + '° sobre el llano · alinee con la rampa del alzado: el imán lo engancha al acercarse.');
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
    var slCtf = $('ctf-k'); if (slCtf) slCtf.addEventListener('input', actualizarCtf);
    $('btn-reabrir').addEventListener('click', nuevoExpediente);

    C = generarCaso((Date.now() & 0xffffffff) >>> 0);
    if ($('ctf-k')) $('ctf-k').value = 15;
    actualizarCtf();
    $('ficha-masa').textContent = num(C.m, 0) + ' kg';
    medirLienzo();
  }

  /* ---------------- hook mínimo de QA (solo lectura para el arnés) ----------------
     ojo: corte().th devuelve el ángulo del BRAZO (180 − θ_rampa), la convención que
     el arnés usa para posicionar el arrastre del transportador. */
  window.__caso02 = {
    med: function () { return { R: med.R, th: med.th, d: med.d }; },
    imanesPx: function () { return imanes().map(function (M2) { var p = px(M2); return { id: M2.id, x: p.x, y: p.y }; }); },
    corte: function () { var g = geomCorte(); return { V: { x: g.V.x, y: g.V.y }, r: Math.max(6, Math.min(46, g.L * 0.4)), th: 180 - C.th }; },
    esperados: function () { return esperados(); },
    caso: function () { return { R: C.R, d: C.h, th: C.th, mu: 0, v0: C.vDes, T: C.T, t1: C.tDes }; },
    firmado: function () { return !$('sec-veredicto').hidden; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
