/* =====================================================================
   EXPEDIENTES · Caso 04 «El ascensor que subió solo» — MOTOR (caso04.js)
   Prototipo autocontenido · cero dependencias · español neutro · g = 9,8.
   Mismos IDs y forma del hook que la serie: el arnés qa_caso04.py es el
   mismo flujo de operador.

   FÍSICA (determinista: state(t) para cada instante):
   · Sistema: cabina + carga (m₁) contra contrapeso (m₂), unidos por cuerda
     ligera inextensible sobre polea ideal, por guías inclinadas un ángulo θ
     MEDIDO DESDE LA VERTICAL. Solo empuja la componente de cada peso paralela
     a la guía: g·cos θ (la otra componente la soporta la guía: N = m·g·sen θ
     por cuerpo — es el DCL vivo de la escena).
   · Arranque ascendente de la CABINA ⇒ el contrapeso es el pesado (m₂ > m₁):
       m₂·g·cos θ − T = m₂·a
       T − m₁·g·cos θ = m₁·a
     Sumando (la T se cancela):
       a = (m₂ − m₁)·g·cos θ / (m₁ + m₂)         [arranca desde el reposo]
   · Carrera hasta el amortiguador (medida s, la cinta O→A, sobre la guía):
       v² = 2·a·s     (cinemática de MRUA desde el reposo)
   · Parada en el amortiguador, compresión medida Δ (P₁→P₂ entre marcas de
     pintura). Mientras frena, el contrapeso SIGUE trabajando a favor del
     movimiento (su componente g·cos θ). Trabajo–energía sobre el golpe, con
     D = (m₂ − m₁)·g·cos θ (trabajo motor del peso por metro de compresión):
       F_media·Δ = ½·(m₁ + m₂)·v² + D·Δ
       F_media = (m₁ + m₂)·a·s / Δ + D = D·(s + Δ)/Δ      (porque (m₁+m₂)·a = D)
     Omitir D subestima F en un factor (1 + Δ/s): error P0 corregido 13-12.
   · Contrafáctico del informe — contrapeso 20 % MAYOR (m₂' = 1,2·m₂):
       a' = (m₂' − m₁)·g·cos θ / (m₁ + m₂')  y  F' = (m₁ + m₂')·a'·s / Δ + D'.
     F'/F = D'/D = (1,2r − 1)/(r − 1) con r = m₂/m₁ ∈ [1,15; 1,45]: va de
     ≈2,5 a ≈1,6. Como el diseño del amortiguador es ≤ 1,35·F, F' siempre
     lo supera: por eso el veredicto cae como martillo.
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
    var m1 = rango(r, 350, 1050, 50);                 // cabina + carga (kg)
    var razon = rango(r, 1.15, 1.45, 0.05);           // mal balanceado: contrapeso pesado
    var m2 = Math.round(m1 * razon / 10) * 10;        // contrapeso (kg) — m2 > m1
    var th = rango(r, 3, 15, 2);                      // guía inclinada θ respecto de la vertical
    var s = rango(r, 4.5, 13.5, 0.5);                 // carrera hasta el amortiguador (m)
    var Delta = rango(r, 0.25, 0.55, 0.05);           // compresión del amortiguador (m)
    function ace(mC, mP) { return (mP - mC) * G * Math.cos(rad(th)) / (mC + mP); }
    var a = ace(m1, m2);
    var t1 = Math.sqrt(2 * s / a);                    // impacto
    var vImp = a * t1;
    var t2 = 2 * Delta / vImp;                        // parada sobre Δ (deceleración media)
    var Dm = (m2 - m1) * G * Math.cos(rad(th));       // trabajo motor del peso por metro de compresión (N)
    var F = (m1 + m2) * a * s / Delta + Dm;           // fuerza media absorbida (N): trabajo–energía con el peso
    var m2p = m2 * 1.2;                               // contrafáctico: +20 % de contrapeso
    var ap = ace(m1, m2p);
    var Dp = (m2p - m1) * G * Math.cos(rad(th));
    var Fp = (m1 + m2p) * ap * s / Delta + Dp;
    var Fdis = Math.round(F * rango(r, 1.15, 1.35, 0.05) / 50) * 50;   // diseño del amortiguador
    var T = t1 + t2 + 1.0;
    return {
      seed: seed, m1: m1, m2: m2, th: th, s: s, Delta: Delta,
      a: a, t1: t1, vImp: vImp, t2: t2, F: F, m2p: m2p, ap: ap, Fp: Fp,
      Fdis: Fdis, T: T
    };
  }

  /* ---------------- estado determinista state(t) ---------------- */
  function state(C, t) {
    if (t < 0) t = 0;
    if (t <= C.t1) {                                  // ascenso MRUA desde el reposo
      return { fase: 'ascenso', q: 0.5 * C.a * t * t, v: C.a * t };
    }
    var tau = t - C.t1;
    if (tau >= C.t2) return { fase: 'reposo', q: C.s + C.Delta, v: 0 };
    var aStop = C.vImp * C.vImp / (2 * C.Delta);      // deceleración media del golpe
    var q = C.s + C.vImp * tau - 0.5 * aStop * tau * tau;
    var v = Math.max(0, C.vImp - aStop * tau);
    return { fase: 'choque', q: q, v: v };
  }

  /* ---------------- DOM / estado de juego ---------------- */
  var cv, ctx, W = 0, H = 0, dpr = 1;
  var C = null, gen = 1;
  var t = 0, jugando = false, velo = 1, raf = 0, ultimo = 0;
  var herramienta = null, cinta = null, trans = null, dclActivo = false;
  var med = { R: null, th: null, d: null };   // R=carrera s · th=ángulo guía θ · d=compresión Δ
  var intentos = { a: 0, b: 0, c: 0 }, resuelto = { a: false, b: false, c: false };

  function imanes() {
    return [
      { id: 'O', etiqueta: 'O · cota de falla', x: 0, y: 0 },
      { id: 'A', etiqueta: 'A · tope del amortiguador', x: C.s * Math.sin(rad(C.th)), y: C.s * Math.cos(rad(C.th)) },
      { id: 'P1', etiqueta: 'P₁ · marca alta', x: (C.s + C.Delta) * Math.sin(rad(C.th)) - 0.9 * Math.cos(rad(C.th)), y: (C.s + C.Delta) * Math.cos(rad(C.th)) + 0.9 * Math.sin(rad(C.th)) },
      { id: 'P2', etiqueta: 'P₂ · marca baja', x: C.s * Math.sin(rad(C.th)) - 0.9 * Math.cos(rad(C.th)), y: C.s * Math.cos(rad(C.th)) + 0.9 * Math.sin(rad(C.th)) }
    ];
  }

  /* ============ mundo → píxeles ============ */
  var escala = 1, ox = 0, oy = 0;
  function medirMundo() {
    var alto = (C.s + C.Delta) * Math.cos(rad(C.th)) + 3;
    var ancho = 2 * ((C.s + C.Delta) * Math.sin(rad(C.th)) + 4);
    var hh = Math.max(300, H - 26), pad = 12;
    escala = Math.min((W - 2 * pad) / (ancho + 6), (hh - 2 * pad) / (alto + 3));
    if (!(escala > 0) || !isFinite(escala)) escala = 1;
    ox = W / 2;
    oy = pad + hh - 2 * pad - 2;
    oy = hh - pad - 1.5 * escala;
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

    /* pared y piso del hueco */
    var pIso = px({ x: 0, y: 0 });
    rect(pIso.x + 3, pIso.y - (C.s + C.Delta + 3) * escala, 3, (C.s + C.Delta + 3) * escala, '#1a2338');
    rect(pIso.x - (C.s + C.Delta + 3) * escala * 0.3, pIso.y, (C.s + C.Delta + 3) * escala * 1.2, 2, '#22304d');

    /* guía inclinada */
    var g0 = px({ x: 0, y: 0 }), g1 = px({ x: (C.s + C.Delta + 1.2) * Math.sin(rad(C.th)), y: (C.s + C.Delta + 1.2) * Math.cos(rad(C.th)) });
    linea(g0.x, g0.y, g1.x, g1.y, '#3a4b73', 3);

    /* polea + cuerda + contrapeso (espejo a la derecha) */
    var pPolea = px({ x: 0.6, y: (C.s + C.Delta + 1.6) });
    ctx.strokeStyle = '#5d7099'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(pPolea.x, pPolea.y, 6, 0, 7); ctx.stroke();
    var q = st.q, q2 = q;                                 // ambas masas viajan lo mismo
    var pCab = px({ x: q * Math.sin(rad(C.th)), y: q * Math.cos(rad(C.th)) });
    var pCon2 = px({ x: 3.0, y: (C.s + C.Delta + 1.6) - q2 });
    linea(pPolea.x - 4, pPolea.y + 4, pCab.x, pCab.y - 10, '#8b93ad', 1);
    linea(pPolea.x + 4, pPolea.y + 4, pCon2.x, pCon2.y - 12, '#8b93ad', 1);
    /* contrapeso */
    rect(pCon2.x - 6, pCon2.y - 12, 12, 24, '#6b6f82');
    rect(pCon2.x - 6, pCon2.y - 12, 12, 24, 'rgba(0,0,0,0)');
    ctx.strokeStyle = '#0a0f1e'; ctx.strokeRect(pCon2.x - 6, pCon2.y - 12, 12, 24);
    texto('contrapeso ' + num(C.m2, 0) + ' kg', pCon2.x + 10, pCon2.y, 'rgba(230,236,255,.55)', 9);

    /* amortiguador con marcas P₁/P₂ */
    var pTope = px({ x: (C.s + C.Delta) * Math.sin(rad(C.th)) + 1.0 * Math.cos(rad(C.th)), y: (C.s + C.Delta) * Math.cos(rad(C.th)) + 1.0 * Math.sin(rad(C.th)) });
    rect(pTope.x - 4, pTope.y - 26, 8, 26, '#8d4747');
    var im = imanes();
    linea(px(im[2]).x, px(im[2]).y, px(im[3]).x, px(im[3]).y, '#ffd489', 2);

    /* cota de falla */
    var pCota = px({ x: -1.4, y: 0 });
    texto('COTA DE FALLA', pCota.x - 4, pCota.y - 8, 'rgba(230,236,255,.45)', 9);
    linea(g0.x - 10, g0.y, g0.x + 10, g0.y, 'rgba(255,125,125,.6)', 2);

    /* instante crítico */
    var pT = px({ x: (C.s + C.Delta) * Math.sin(rad(C.th)), y: (C.s + C.Delta) * Math.cos(rad(C.th)) + 2.4 });
    texto('t₁ · choque contra el amortiguador', pT.x - 4, pT.y, 'rgba(255,125,125,.8)', 10, 'center');

    dibujarCabina(pCab, st);
    dibujarImanes();
    dibujarPanel(st);
  }

  function dibujarCabina(p, st) {
    ctx.save(); ctx.translate(p.x, p.y);
    var g2 = ctx.createRadialGradient(0, 0, 1, 0, 0, 16);
    g2.addColorStop(0, 'rgba(255,196,92,.25)'); g2.addColorStop(1, 'rgba(255,196,92,0)');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.fill();
    rect(-10, -14, 20, 20, '#9fb4d8'); rect(-6, -11, 12, 9, '#5d7099');
    ctx.strokeStyle = '#0a0f1e'; ctx.strokeRect(-10, -14, 20, 20);
    ctx.restore();
    texto('cabina + carga ' + num(C.m1, 0) + ' kg', p.x + 14, p.y, 'rgba(230,236,255,.6)', 9);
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

  /* ---- panel del alzado: transportador + DCL ---- */
  function panelCorte() {
    var w2 = Math.min(330, W * 0.46), h2 = 168;
    return { x: W - w2 - 12, y: H - h2 - 12, w: w2, h: h2 };
  }
  function geomCorte() {
    var P = panelCorte(), L = P.w - 52;
    var V = { x: P.x + 26, y: P.y + P.h - 34 };
    var H1 = { x: V.x + L, y: V.y };
    var H2 = { x: V.x - L * Math.sin(rad(C.th)), y: V.y - L * Math.cos(rad(C.th)) };
    return { P: P, V: V, H1: H1, H2: H2, L: L };
  }

  function dibujarPanel(st) {
    var g = geomCorte(), P = g.P;
    ctx.fillStyle = 'rgba(10,15,30,.92)'; ctx.fillRect(P.x, P.y, P.w, P.h);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(230,236,255,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(P.x, P.y, P.w, P.h); ctx.setLineDash([]);
    texto('ALZADO D–D · GUÍA (medición del ángulo θ)', P.x + 8, P.y + 12, 'rgba(230,236,255,.65)', 10);
    linea(g.V.x, g.V.y, g.H1.x, g.H1.y, '#8b93ad', 2);
    ctx.setLineDash([3, 4]);
    linea(g.V.x, g.V.y, g.V.x - g.L * 0.7, g.V.y, 'rgba(139,147,173,.5)', 1);
    ctx.setLineDash([]);
    linea(g.V.x, g.V.y, g.H2.x, g.H2.y, '#c9d3f2', 3);
    ctx.strokeStyle = '#ffd489'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(g.V.x, g.V.y, 30, Math.atan2(g.H2.y - g.V.y, g.H2.x - g.V.x), Math.PI, true); ctx.stroke();
    texto('θ = ' + num(C.th, 0) + '°', g.V.x - 42, g.V.y - 18, '#ffd489', 11);
    texto('vertical', g.H1.x - 22, g.H1.y + 10, 'rgba(230,236,255,.5)', 9);
    texto('guía', g.H2.x + 4, g.H2.y + 4, 'rgba(230,236,255,.5)', 9);
    rect(P.x + P.w - 104, P.y + 24, 94, 30, '#141b30');
    ctx.strokeStyle = '#3a4666'; ctx.strokeRect(P.x + P.w - 104, P.y + 24, 94, 30);
    texto('amortiguador', P.x + P.w - 96, P.y + 34, '#ffd489', 9);
    texto('diseño ≤ ' + num(C.Fdis, 0) + ' N', P.x + P.w - 96, P.y + 46, 'rgba(230,236,255,.55)', 9);
    if (dclActivo || herramienta === 'sensor') dibujarDCL(st);
  }

  function dibujarDCL(st) {
    var mg = C.m1 * G, cs = Math.cos(rad(C.th)), sn = Math.sin(rad(C.th));
    var P = panelCorte();
    var x0 = P.x + 74, y0 = P.y + 92;
    flecha(x0, y0, x0, y0 + 30, '#ff7d7d', 'P = ' + sig(mg) + ' N');
    flecha(x0, y0, x0 + 26 * sn, y0 - 26 * cs, '#7ddcff', 'T = ' + sig(C.m2 * (G - (st.fase === 'ascenso' ? C.a : 0))) + ' N');
    flecha(x0, y0, x0 + 26 * sn, y0 + 26 * cs, '#8b93ad', 'N = ' + sig(mg * sn) + ' N');
    if (st.fase === 'choque') {
      flecha(x0, y0, x0 - 30, y0, '#ffd489', 'F = ' + sig(C.F) + ' N');
      texto('EL AMORTIGUADOR ABSORBE EL GOLPE', x0 + 34, y0 + 40, '#ffd489', 9);
    } else if (st.fase === 'ascenso') {
      texto('la guía sostiene N = m·g·sen θ · empuja g·cos θ', x0 + 34, y0 + 40, 'rgba(230,236,255,.55)', 9);
    }
  }

  /* ---------------- barril de tiempo ---------------- */
  function faseTexto(st) {
    return st.fase === 'ascenso' ? 'ascenso desbocado por la guía'
      : st.fase === 'choque' ? 'GOLPE · amortiguador absorbiendo'
      : 'detenido contra el tope';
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
    $('slowmo').hidden = !((jugando && Math.abs(t - C.t1) < 0.5) || velo < 1);
  }
  function tic(ts) {
    if (!jugando) return;
    if (!ultimo) ultimo = ts;
    var dt = Math.min(0.05, (ts - ultimo) / 1000); ultimo = ts;
    var slow = Math.abs(t - C.t1) < 0.5 ? 0.25 : 1;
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
    $('med-mu').textContent = 'diseño ≤ ' + num(C.Fdis, 0) + ' N';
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
  function mundoDe(sx, sy) { return { x: (sx - ox) / escala, y: (oy - sy) / escala }; }
  function soltarCinta() {
    if (!cinta || !cinta.a.mag || !cinta.b.mag) { toast('La cinta necesita dos puestos topográficos (imanes).'); return; }
    var ids = [cinta.a.mag.id, cinta.b.mag.id].sort().join('-');
    var md = Math.hypot(cinta.b.x - cinta.a.x, cinta.b.y - cinta.a.y);
    if (ids === 'A-O') { registrar('R', Math.round(md * 10) / 10); toast('Diligencia registrada: carrera s = ' + num(Math.round(md * 10) / 10, 1) + ' m.'); }
    else if (ids === 'P1-P2') { registrar('d', Math.round(md * 10) / 10); toast('Diligencia registrada: compresión Δ = ' + num(Math.round(md * 10) / 10, 1) + ' m.'); }
    else toast('Medición libre (' + num(md, 1) + ' m) · para el expediente sirve O→A (carrera) o P₁→P₂ (compresión).');
  }

  /* ---------------- informe pericial ---------------- */
  function liberarInforme() {
    $('pep-candado').hidden = true; $('pep').hidden = false;
    $('p-masa').textContent = num(C.m1, 0) + ' kg';
    $('p-cp').textContent = num(C.m2, 0) + ' kg';
    $('p-am').textContent = 'Amortiguador · fuerza de diseño: ' + num(C.Fdis, 0) + ' N';
    $('p-R').textContent = num(med.R, 1) + ' m';
    $('p-th').textContent = num(med.th, 1) + '°';
    $('p-d').textContent = num(med.d, 1) + ' m';
  }
  function parseNum(s) {
    if (s == null) return NaN;
    return parseFloat(String(s).trim().replace(',', '.'));
  }
  function esperados() {
    var cs = Math.cos(rad(med.th));
    var a = (C.m2 - C.m1) * G * cs / (C.m1 + C.m2);
    var b = Math.sqrt(2 * a * med.R);
    var c1 = (C.m1 + C.m2) * a * med.R / med.d + (C.m2 - C.m1) * G * cs;
    var ap = (C.m2p - C.m1) * G * cs / (C.m1 + C.m2p);
    var c2 = (C.m1 + C.m2p) * ap * med.R / med.d + (C.m2p - C.m1) * G * cs;
    return { a: a, b: b, c1: c1, c2: c2 };
  }
  /* ---- ¿y si…?: masa del contrapeso en vivo (A8; contrafáctico, no entra en el informe) ---- */
  function actualizarCtf() {
    var sl = $('ctf-m2'); if (!sl || !C) return;
    var mP = C.m2 * parseFloat(sl.value) / 100, cs = Math.cos(rad(C.th));
    var ap = (mP - C.m1) * G * cs / (C.m1 + mP);
    var Fp = (C.m1 + mP) * ap * C.s / C.Delta + (mP - C.m1) * G * cs;
    var dF = Fp - C.F, sup = Fp > C.Fdis;
    $('ctf-m2-v').textContent = num(mP, 0);
    $('ctf-out').innerHTML = 'a = ' + num(ap, 2) + ' m/s² · <strong>F = ' + fmt(Fp) + ' N</strong> (diseño ≤ ' + fmt(C.Fdis) + ' N) · Δ vs real = ' +
      (dF >= 0 ? '+' : '') + fmt(dF) + ' N (' + (dF >= 0 ? '+' : '') + num(100 * dF / C.F, 1) + ' %). ' +
      (sup ? '<strong>Supera el diseño.</strong>' : 'Dentro del diseño.');
  }

  function erroresDe(parte, E) {
    var cs = Math.cos(rad(med.th)), sn = Math.sin(rad(med.th));
    if (parte === 'a') return [
      { v: G * cs, txt: 'Arrancó con g·cos θ sin el balance de masas. El contrapeso tira en contra: a = (m₂ − m₁)·g·cos θ/(m₁ + m₂) = ' + sig(E.a) + ' m/s².' },
      { v: (C.m2 - C.m1) * G * cs / C.m1, txt: 'Dividió solo entre la masa de la cabina: acelera TODO el sistema (cabina, carga Y contrapeso): a = (m₂ − m₁)·g·cos θ/(m₁ + m₂).' },
      { v: (C.m2 - C.m1) * G / (C.m1 + C.m2), txt: 'Olvidó el cos θ de la guía inclinada: solo la componente paralela a la guía empuja. La otra la soporta la guía (N = m·g·sen θ).' },
      { v: E.a * 3.6, txt: 'Eso convierte rapideces, no aceleraciones: la respuesta va en m/s².' }
    ];
    if (parte === 'b') return [
      { v: Math.sqrt(2 * G * med.R), txt: 'Usó caída libre (v² = 2·g·s): aquí no cae nada, el contrapeso MODERA el ascenso. Con la aceleración de (a): v² = 2·a·s.' },
      { v: Math.sqrt(E.a * med.R), txt: 'Le faltó el 2 de la cinemática: v² = 2·a·s.' },
      { v: E.b * 3.6, txt: 'Velocímetro en km/h: convierta a m/s (÷3,6).' },
      { v: E.b / 3.6, txt: 'Convirtió al revés: ya está en el SI.' }
    ];
    return [
      { v: (C.m1 + C.m2) * G, txt: 'Ese es el peso estático (m·g). El amortiguador frena un GOLPE: con trabajo–energía sobre Δ, F_media = ½·(m₁+m₂)·v²/Δ + (m₂−m₁)·g·cos θ = ' + sig(E.c1) + ' N.' },
      { v: (C.m1 + C.m2) * E.a * med.R / med.d, txt: 'Olvidó el trabajo del contrapeso durante la compresión: mientras el amortiguador frena, el peso sigue empujando a favor (g·cos θ). F_media = (m₁+m₂)·a·s/Δ + (m₂−m₁)·g·cos θ.' },
      { v: 0.5 * (C.m1 + C.m2) * E.b * E.b, txt: 'Confundió energía cinética con fuerza: esa es ½·m·v² (julios). Divida sobre la compresión Δ para obtener la fuerza media.' },
      { v: 0.5 * (C.m1 + C.m2) * E.b * E.b * med.d, txt: 'Multiplicó por Δ en vez de dividir: la fuerza media F_media·Δ = ½·m·v².' },
      { v: E.c1, txt: 'Esa es la fuerza del HECHO REAL (parte i). La (ii) pide lo que habría pasado con el contrapeso 20 % mayor (m₂·1,2).' }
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
    var sS = num(med.R, 1), thS = num(med.th, 1), dS = num(med.d, 1);
    if (parte === 'a') return [
      'Modelo: cuerda ligera inextensible por polea ideal; guías sin roce; θ desde la vertical. Solo empuja g·cos θ por cuerpo.',
      'Ecuaciones: contrapeso bajando: m₂·g·cos θ − T = m₂·a ; cabina subiendo: T − m₁·g·cos θ = m₁·a.',
      'Despeje: sumando se cancela T → a = (m₂ − m₁)·g·cos θ/(m₁ + m₂). Masas ' + num(C.m2, 0) + ' y ' + num(C.m1, 0) + ' kg, θ = ' + thS + '°.',
      'Con sus datos: a = (' + num(C.m2, 0) + ' − ' + num(C.m1, 0) + ')·9,8·cos ' + thS + '° / (' + num(C.m2, 0) + ' + ' + num(C.m1, 0) + ') = ' + sig(E.a) + ' m/s².'
    ];
    if (parte === 'b') return [
      'Modelo: MRUA desde el reposo sobre la carrera hasta el amortiguador (la medida s de la cinta O→A).',
      'Ecuación: v² = 2·a·s (desde v₀ = 0).',
      'Con a de la parte (a) y s = ' + sS + ' m: v² = 2·' + sig(E.a) + '·' + sS + '.',
      'Resultado: v = ' + sig(E.b) + ' m/s.'
    ];
    return [
      'Modelo: el amortiguador detiene el conjunto sobre la compresión Δ (marcas P₁→P₂). Mientras frena, el contrapeso SIGUE trabajando a favor (g·cos θ): trabajo–energía sobre el golpe.',
      'Ecuaciones: F_media·Δ = ½·(m₁ + m₂)·v² + (m₂ − m₁)·g·cos θ·Δ. Para el contrafáctico: repita todo con m₂′ = 1,2·m₂ = ' + num(C.m2p, 0) + ' kg (la aceleración también cambia).',
      '(i) F_media = ½·' + num(C.m1 + C.m2, 0) + '·' + sig(E.b) + '² / ' + dS + ' + ' + num(C.m2 - C.m1, 0) + '·9,8·cos ' + thS + '° = ' + sig(E.c1) + ' N. (ii) F′ = ' + sig(E.c2) + ' N.',
      'Compare con el diseño del amortiguador (' + num(C.Fdis, 0) + ' N): el golpe real quedó dentro de ese diseño, pero F′ lo supera con creces — con +20 % de contrapeso el tope habría fallado.'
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
        ? ' ✓ (i) ' + num(E.c1, 3) + ' N · (ii) ' + num(E.c2, 3) + ' N'
        : ' ✓ ' + num(E[parte], 3) + (parte === 'a' ? ' m/s²' : ' m/s') + ' · correcto al intento ' + intentos[parte];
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
  function fmt(x) { var s = num(Number(x.toPrecision(4)), 4), p = s.split(','); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return p.join(','); }
  function desvioTexto(filas, claves) {
    var DONDE = {"R": "la cinta O→A quedó con el puesto de partida o el tope mal imantado", "th": "el transportador no se alineó con la guía inclinada", "d": "las marcas de pintura P₁/P₂ se ubicaron mal sobre el amortiguador"};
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
    var filas = [['Carrera del ascensor s', med.R, C.s, ' m'], ['Ángulo de la guía θ', med.th, C.th, '°'], ['Compresión del amortiguador Δ', med.d, C.Delta, ' m']];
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
    txt += '<p><strong>Lo que pasó.</strong> Con el freno cedido, la diferencia de pesos (' + num(C.m2, 0) + ' kg de contrapeso contra ' +
      num(C.m1, 0) + ' kg de cabina cargada) aceleró el ascenso a ' + num(C.a, 2) + ' m/s² sobre la guía inclinada θ = ' + num(C.th, 0) +
      '° (solo g·cos θ empuja). Tras ' + num(C.s, 1) + ' m de carrera la cabina llegó al tope a ' + num(C.vImp * 3.6, 0) +
      ' km/h y el amortiguador absorbió el golpe con una fuerza media de ≈ ' + num(C.F, 0) + ' N — por debajo de su diseño (' +
      num(C.Fdis, 0) + ' N): hizo su pega, aunque quedó abollado. El contrapeso mal balanceado es el causante.</p>' +
      '<p><strong>Veredicto.</strong> Con un contrapeso un 20 % MAYOR el mismo golpe habría pedido ≈ ' + num(C.Fp, 0) +
      ' N — MUY por sobre el diseño del amortiguador (' + num(C.Fdis, 0) + ' N): <em>el tope habría fallado</em> y la cabina habría seguido' +
      ' contra la estructura superior. Cuanto más pesado el contrapeso, más violento el ascenso.</p>';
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
    $('ficha-masa').textContent = num(C.m1, 0) + ' kg';
    $('ficha-cp').textContent = num(C.m2, 0) + ' kg';
    $('ficha-dis').textContent = 'diseño ≤ ' + num(C.Fdis, 0) + ' N';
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
    if ($('ctf-m2')) $('ctf-m2').value = 100;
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
    else if (herramienta === 'transportador') { trans = { brazo: 180 }; dibujar(); $('her-ayuda').textContent = 'Transportador: en el alzado D–D, arrastre el brazo amarillo hasta alinearse con la guía. Al acercarse, se engancha y registra θ.'; }
    else if (herramienta === 'sensor') { $('her-ayuda').textContent = 'Sensor: haga clic sobre la cabina para ver el DCL del instante elegido con el barril.'; }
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
      var w = mundoDe(p.sx, p.sy);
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
      var st = state(C, t), pcb = px({ x: st.q * Math.sin(rad(C.th)), y: st.q * Math.cos(rad(C.th)) });
      if (Math.hypot(pcb.x - p.sx, pcb.y - p.sy) < 44) { dclActivo = !dclActivo; dibujar(); }
      else toast('El sensor debe apuntar a la cabina: haga clic sobre ella.');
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
      var objetivo = 90 + C.th;   // brazo del transportador: la guía se aparta θ de la vertical
      var ang = Math.max(0, Math.min(180, deg(Math.atan2(g.V.y - p.sy, p.sx - g.V.x))));
      if (Math.abs(ang - objetivo) < 4) ang = objetivo;
      trans.brazo = ang;
      dibujar();
    }
  }
  function alSubir() {
    if (herramienta === 'cinta' && cinta) soltarCinta();
    else if (herramienta === 'transportador' && trans) {
      if (Math.abs(trans.brazo - (90 + C.th)) < 0.05) {
        registrar('th', Math.round(C.th * 10) / 10);
        toast('Diligencia registrada: ángulo de la guía θ = ' + num(Math.round(C.th * 10) / 10, 1) + '° (brazo enganchado).');
      } else {
        toast('Brazo a ' + num(trans.brazo, 1) + '° · alinee con la guía del alzado (θ desde la vertical): el imán lo engancha al acercarse.');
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
      W = cv.clientWidth; H = Math.max(360, Math.min(460, Math.round(W * 0.56)));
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
    var slCtf = $('ctf-m2'); if (slCtf) slCtf.addEventListener('input', actualizarCtf);
    $('btn-reabrir').addEventListener('click', nuevoExpediente);

    C = generarCaso((Date.now() & 0xffffffff) >>> 0);
    $('ficha-masa').textContent = num(C.m1, 0) + ' kg';
    $('ficha-cp').textContent = num(C.m2, 0) + ' kg';
    $('ficha-dis').textContent = 'diseño ≤ ' + num(C.Fdis, 0) + ' N';
    actualizarCtf();
    medirLienzo();
  }

  /* ---------------- hook mínimo de QA (solo lectura para el arnés) ----------------
     ojo: corte().th = ángulo del BRAZO del transportador (90 + θ_guía) — la convención
     que el arnés usa para posicionar el arrastre. */
  window.__caso04 = {
    med: function () { return { R: med.R, th: med.th, d: med.d }; },
    imanesPx: function () { return imanes().map(function (M2) { var p = px(M2); return { id: M2.id, x: p.x, y: p.y }; }); },
    corte: function () { var g = geomCorte(); return { V: { x: g.V.x, y: g.V.y }, r: Math.max(6, Math.min(46, g.L * 0.4)), th: 90 + C.th }; },
    esperados: function () { return esperados(); },
    caso: function () { return { R: C.s, d: C.Delta, th: C.th, mu: 0, v0: C.vImp, T: C.T, t1: C.t1 }; },
    firmado: function () { return !$('sec-veredicto').hidden; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
