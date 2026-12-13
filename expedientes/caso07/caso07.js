/* =====================================================================
   EXPEDIENTES · Caso 07 «El derrape de la cisterna del Portezuelo» — MOTOR (caso07.js)
   Prototipo autocontenido · cero dependencias · español neutro · g = 9,8.

   FÍSICA (determinista: state(t) para cada instante):
   · Frenada con ruedas bloqueadas sobre pendiente DESCENDENTE (θ respecto del
     horizontal, bajada hacia el este/derecha). Ejes sobre la pendiente:
       ΣF_paralela = m·a  →  −μ·N + m·g·sen θ = −m·a_des
       ΣF_normal = 0     →  N = m·g·cos θ
     El roce frena (μ·m·g·cos θ) PERO la componente de la gravedad empuja cuesta
     abajo (m·g·sen θ): la desaceleración efectiva del conjunto es
       a = μ·g·cos θ − g·sen θ            (requisito: μ·cos θ > sen θ, o no frena)
     IMPORTANTE: la masa se CANCELA — la distancia de frenada no depende de si la
     cisterna iba llena, media o vacía. La «ola» que sintió el operador cambia la
     estabilidad y el confort, no este cálculo de recta. (El matiz se explica en
     el veredicto para que no flote la ambigüedad.)
     Límite verificado: θ = 0 ⇒ a = μ·g (el clásico plano).
   · Cinemática del derrape desde el inicio de las huellas (rueda bloqueada,
     rapidez constante v hasta pisar los frenos justo en O):
       v² = 2·a·d   ⇒  v = √(2·a·d)     [la v recuperada de la huella d]
   · Contrafáctico del informe: misma v, terreno PLANO:
       d_plano = v² / (2·μ·g)
   · Verificación geométrica entre diligencias: la caída vertical medida entre
     inicio y fin de las huellas debe cumplir Δh = d·sen θ.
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
  function $(id) { return document.getElementById(id); }

  /* ---------------- generación del caso ---------------- */
  function generarCaso(seed) {
    var r = rng(seed);
    var mu = rango(r, 0.28, 0.42, 0.02);
    var th = rango(r, 4, 12, 1);
    while (mu * Math.cos(rad(th)) <= Math.sin(rad(th)) + 0.05) { th = Math.max(2, th - 1); }
    var vlim = rango(r, 40, 80, 5);                       // km/h (cartel del tramo)
    var v = (vlim / 3.6) * rango(r, 1.15, 1.5, 0.05);     // rapidez real al pisar frenos (m/s)
    var a = mu * G * Math.cos(rad(th)) - G * Math.sin(rad(th));
    var d = v * v / (2 * a);                              // largo de las huellas (m)
    var dh = d * Math.sin(rad(th));                       // caída vertical (m)
    var m = rango(r, 12000, 32000, 1000);                 // kg (trampa: se cancela)
    var t1 = rango(r, 1.5, 3, 0.25);                      // hasta pisar los frenos en O
    var t2 = v / a;                                       // duración del derrape
    var T = t1 + t2 + 1.1;
    return {
      seed: seed, mu: mu, th: th, vlim: vlim, v: v, a: a, d: d, dh: dh, m: m,
      t1: t1, t2: t2, T: T, dplano: v * v / (2 * mu * G)
    };
  }

  /* ---------------- estado determinista state(t) ---------------- */
  function state(C, t) {
    if (t < 0) t = 0;
    if (t <= C.t1) {                                     // descenso a rapidez constante
      return { fase: 'descenso', q: C.v * (t - C.t1), v: C.v };
    }
    var tau = t - C.t1;
    if (tau >= C.t2) return { fase: 'detenido', q: C.d, v: 0 };
    var qq = C.v * tau - 0.5 * C.a * tau * tau;
    var vv = Math.max(0, C.v - C.a * tau);
    return { fase: 'frenada', q: qq, v: vv };
  }

  /* ---------------- DOM / estado de juego ---------------- */
  var cv, ctx, W = 0, H = 0, dpr = 1;
  var C = null, gen = 1;
  var t = 0, jugando = false, velo = 1, raf = 0, ultimo = 0;
  var herramienta = null, cinta = null, trans = null, dclActivo = false;
  var med = { R: null, th: null, d: null };   // R = largo huellas · th = ángulo pendiente · d = caída vertical
  var intentos = { a: 0, b: 0, c: 0 }, resuelto = { a: false, b: false, c: false };

  function pendienteXY(u) {                              // u = recorrido sobre la pendiente
    return { x: u * Math.cos(rad(C.th)), y: -u * Math.sin(rad(C.th)) };
  }
  function imanes() {
    var A = pendienteXY(C.d);
    return [
      { id: 'O', etiqueta: 'O · inicio de las huellas', x: 0, y: 0 },
      { id: 'A', etiqueta: 'A · detención (badén)', x: A.x, y: A.y },
      { id: 'P1', etiqueta: 'P₁ · marca alta', x: -2.2, y: 0 },
      { id: 'P2', etiqueta: 'P₂ · marca baja', x: -2.2, y: A.y }
    ];
  }

  /* ============ mundo → píxeles ============ */
  var escala = 1, ox = 0, oy = 0;
  function medirMundo() {
    var A = pendienteXY(C.d);
    var x0 = -4, x1 = A.x + 6, y0 = A.y - 3, y1 = 3;
    var hh = Math.max(300, H - 26), pad = 12;
    escala = Math.min((W - 2 * pad) / (x1 - x0), (hh - 2 * pad) / (y1 - y0));
    if (!(escala > 0) || !isFinite(escala)) escala = 1;
    ox = pad - x0 * escala;
    oy = pad + (y1 * escala);
  }
  function px(p) { return { x: ox + p.x * escala, y: oy - p.y * escala }; }
  function mundoDe(sx, sy) { return { x: (sx - ox) / escala, y: (oy - sy) / escala }; }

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
    var A = pendienteXY(C.d), total = pendienteXY(C.d + 4);

    /* suelo / ladera + pendiente asfaltada */
    var gO = px({ x: -4, y: 0 }), gA = px(total);
    var gB = px({ x: total.x, y: total.y - 3 }), gC2 = px({ x: -4, y: -3 });
    ctx.fillStyle = '#141b30';
    ctx.beginPath(); ctx.moveTo(gO.x, gO.y); ctx.lineTo(gA.x, gA.y); ctx.lineTo(gB.x, gB.y); ctx.lineTo(gC2.x, gC2.y); ctx.closePath(); ctx.fill();
    linea(gO.x, gO.y, gA.x, gA.y, '#3a4b73', 5);

    /* badén de seguridad al final */
    var pA = px(A);
    rect(pA.x + 2, pA.y - 18, 7, 18, '#8d4747');
    texto('badén', pA.x + 12, pA.y - 24, 'rgba(255,125,125,.7)', 9);

    /* huellas de frenada (reversibles: solo hasta la posición actual) */
    if (st.q > 0.5) {
      var P2 = pendienteXY(Math.min(st.q, C.d));
      var p1 = px({ x: 0, y: -0.9 }), p2b = px({ x: P2.x, y: P2.y - 0.9 });
      var p3 = px({ x: 0, y: 0.9 }), p4 = px({ x: P2.x, y: P2.y + 0.9 });
      ctx.save();
      ctx.strokeStyle = 'rgba(30,28,26,.72)'; ctx.lineWidth = 0.6 * escala;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2b.x, p2b.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y); ctx.stroke();
      ctx.restore();
    }

    /* marcas P₁/P₂ (caída vertical) sobre el muro de contención */
    var mp1 = px(imanes()[2]), mp2 = px(imanes()[3]);
    ctx.setLineDash([3, 4]);
    linea(mp1.x, mp1.y, mp2.x, mp2.y, '#ffd489', 2);
    ctx.setLineDash([]);
    texto('Δh = d·sen θ (cotejo geométrico)', mp1.x + 8, (mp1.y + mp2.y) / 2, 'rgba(255,212,137,.55)', 9);

    /* cartelería de la carretera */
    var pCar = px({ x: (pendienteXY(C.d).x) * 0.55, y: 2.2 });
    rect(pCar.x - 4, pCar.y, 60, 22, '#141b30');
    ctx.strokeStyle = '#3a4666'; ctx.strokeRect(pCar.x - 4, pCar.y, 60, 22);
    texto('μ = ' + num(C.mu, 2) + '  ·  máx ' + num(C.vlim, 0) + ' km/h', pCar.x + 4, pCar.y + 11, '#ffd489', 8);

    /* instante crítico */
    var pT = px({ x: 0, y: 1.8 });
    texto('t₁ · pisan los frenos', pT.x, pT.y, 'rgba(255,125,125,.8)', 10, 'center');

    dibujarCisterna(st);
    dibujarImanes();
    dibujarPanel(st);
  }

  function dibujarCisterna(st) {
    var u = st.q;
    var P = pendienteXY(u);
    var p = px(P);
    ctx.save(); ctx.translate(p.x, p.y);
    var g2 = ctx.createRadialGradient(0, 0, 1, 0, 0, 18);
    g2.addColorStop(0, 'rgba(255,196,92,.22)'); g2.addColorStop(1, 'rgba(255,196,92,0)');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.fill();
    rect(-16, -13, 32, 11, '#9fb4d8');                 // cisterna
    rect(-16, -13, 32, 11, 'rgba(255,255,255,0)');
    rect(-8, -4, 10, 5, '#5d7099');                    // cabina
    ctx.strokeStyle = '#0a0f1e'; ctx.strokeRect(-16, -13, 32, 11);
    ctx.strokeRect(-8, -4, 10, 5);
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

  /* ---- panel del alzado: transportador + DCL ---- */
  function panelCorte() {
    var w2 = Math.min(330, W * 0.46), h2 = 168;
    return { x: W - w2 - 12, y: H - h2 - 12, w: w2, h: h2 };
  }
  function geomCorte() {
    var P = panelCorte(), L = P.w - 52;
    var V = { x: P.x + 26, y: P.y + 46 };               // vértice alto-izquierda: la bajada cae a la derecha
    var H1 = { x: V.x + L, y: V.y };                    // horizontal
    var H2 = { x: V.x + L * Math.cos(rad(C.th)), y: V.y + L * Math.sin(rad(C.th)) };  // pendiente descendente
    return { P: P, V: V, H1: H1, H2: H2, L: L };
  }

  function dibujarPanel(st) {
    var g = geomCorte(), P = g.P;
    ctx.fillStyle = 'rgba(10,15,30,.92)'; ctx.fillRect(P.x, P.y, P.w, P.h);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(230,236,255,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(P.x, P.y, P.w, P.h); ctx.setLineDash([]);
    texto('ALZADO D–D · PENDIENTE (medición del ángulo θ)', P.x + 8, P.y + 12, 'rgba(230,236,255,.65)', 10);
    linea(g.V.x, g.V.y, g.H1.x, g.H1.y, '#8b93ad', 2);
    linea(g.V.x, g.V.y, g.H2.x, g.H2.y, '#c9d3f2', 3);
    ctx.strokeStyle = '#ffd489'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(g.V.x, g.V.y, 30, 0, rad(C.th), false); ctx.stroke();
    texto('θ = ' + num(C.th, 0) + '°', g.V.x + 38, g.V.y + 16, '#ffd489', 11);
    texto('al vial', g.H1.x - 20, g.H1.y - 8, 'rgba(230,236,255,.5)', 9);
    texto('bajada', g.H2.x - 10, g.H2.y + 12, 'rgba(230,236,255,.5)', 9);
    if (dclActivo || herramienta === 'sensor') dibujarDCL(st);
  }

  function dibujarDCL(st) {
    var P = panelCorte();
    var x0 = P.x + 74, y0 = P.y + 100;
    var mg = C.m * G, cs = Math.cos(rad(C.th)), sn = Math.sin(rad(C.th));
    flecha(x0, y0, x0, y0 + 28, '#ff7d7d', 'P = ' + sig(mg / 1000) + ' kN');
    flecha(x0, y0, x0 + 24 * sn, y0 - 24 * cs, '#7ddcff', 'N = ' + sig(mg * cs / 1000) + ' kN');
    if (st.fase === 'frenada') {
      flecha(x0, y0, x0 - 30 * cs, y0 - 30 * sn, '#ffd489', 'f = μN = ' + sig(C.mu * mg * cs / 1000) + ' kN');
      texto('la gravedad empuja cuesta abajo: g·sen θ', x0 + 34, y0 + 42, 'rgba(255,210,137,.8)', 9);
    } else if (st.fase === 'descenso') {
      texto('descenso: solo sostiene g·sen θ', x0 + 34, y0 + 42, 'rgba(230,236,255,.55)', 9);
    }
  }

  /* ---------------- barril de tiempo ---------------- */
  function faseTexto(st) {
    return st.fase === 'descenso' ? 'descenso de la cisterna'
      : st.fase === 'frenada' ? 'frenada · ruedas bloqueadas · huellas marcándose'
      : 'detenido contra el badén';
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
    var u = { R: [num(valor1, 1) + ' m'], th: [num(valor1, 1) + '°'], d: [num(valor1, 1) + ' m'] }[kind][0];
    var pid = { R: 'med-R', th: 'med-th', d: 'med-d' }[kind];
    $(pid).innerHTML = ' ' + u + ' ';
    $(pid).style.color = '#57e0c8';
    $('med-mu').textContent = 'μ = ' + num(C.mu, 2) + ' · el expediente se cierra con las 3 diligencias';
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
    if (ids === 'A-O') { registrar('R', Math.round(md * 10) / 10); toast('Diligencia registrada: largo de las huellas d = ' + num(Math.round(md * 10) / 10, 1) + ' m.'); }
    else if (ids === 'P1-P2') { registrar('d', Math.round(md * 10) / 10); toast('Diligencia registrada: caída vertical Δh = ' + num(Math.round(md * 10) / 10, 1) + ' m.'); }
    else toast('Medición libre (' + num(md, 1) + ' m) · sirve O→A (huellas) o P₁→P₂ (caída vertical).');
  }

  /* ---------------- informe pericial ---------------- */
  function liberarInforme() {
    $('pep-candado').hidden = true; $('pep').hidden = false;
    $('p-masa').textContent = num(C.m, 0) + ' kg';
    $('p-mu').textContent = num(C.mu, 2);
    $('p-vlim').textContent = num(C.vlim, 0) + ' km/h';
    $('p-d').textContent = num(med.R, 1) + ' m';
    $('p-th').textContent = num(med.th, 1) + '°';
    $('p-dh').textContent = num(med.d, 1) + ' m';
  }
  function parseNum(s) {
    if (s == null) return NaN;
    return parseFloat(String(s).trim().replace(',', '.'));
  }
  function esperados() {
    var cs = Math.cos(rad(med.th)), sn = Math.sin(rad(med.th));
    var a = C.mu * G * cs - G * sn;
    var b = Math.sqrt(2 * a * med.R);
    return { a: a, b: b, c1: b - C.vlim / 3.6, c2: b * b / (2 * C.mu * G) };
  }
  function erroresDe(parte, E) {
    var cs = Math.cos(rad(med.th)), sn = Math.sin(rad(med.th));
    if (parte === 'a') return [
      { v: C.mu * G * cs + G * sn, txt: 'Sumaste la componente de la gravedad: en la BAJADA la gravedad EMpuja cuesta abajo y resta frenado. La desaceleración es μ·g·cos θ − g·sen θ = ' + sig(E.a) + ' m/s².' },
      { v: C.mu * G * cs, txt: 'Usaste el caso plano (μ·g·cos θ) y olvidaste la componente g·sen θ de la pendiente: resta frenado (θ = ' + num(med.th, 0) + '°).' },
      { v: C.mu * G * sn, txt: 'Intercambiaste seno y coseno: la normal —y por tanto el roce— va con cos θ; la componente que empuja cuesta abajo va con sen θ.' },
      { v: E.a * 3.6, txt: 'Eso convierte rapideces, no aceleraciones: va en m/s².' }
    ];
    if (parte === 'b') return [
      { v: Math.sqrt(2 * C.mu * G * med.R), txt: 'Usaste la fórmula del plano (v² = 2·μ·g·d) ignorando la pendiente: en la bajada la desaceleración es a = μ·g·cos θ − g·sen θ = ' + sig(E.a) + ' m/s².' },
      { v: Math.sqrt(E.a * med.R), txt: 'Te faltó el 2 de la cinemática (v² = 2·a·d).' },
      { v: E.b * 3.6, txt: 'Velocímetro en km/h: convierta a m/s (÷3,6).' },
      { v: E.b / 3.6, txt: 'Convertiste al revés: ya estás en el SI.' }
    ];
    return [
      { v: E.b, txt: 'Esa es la rapidez de inicio + pero aquí se pide el EXCESO sobre el límite del tramo (cartel en km/h: convertir), no la rapidez absoluta.' },
      { v: E.b - C.vlim, txt: 'Mejoraste la resta pero olvidaste convertir el límite del cartel (está en km/h): usa ' + num(C.vlim, 0) + ' ÷ 3,6 = ' + sig(C.vlim / 3.6) + ' m/s.' },
      { v: E.b * 3.6 - C.vlim, txt: 'Mezclaste unidades: v en m/s contra límite en km/h no se puede restar. Convierte el límite a m/s (÷3,6).' },
      { v: (E.b - C.vlim / 3.6) * 3.6, txt: 'Ese exceso quedó en km/h: el informe se redacta en m/s.' }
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
    var thS = num(med.th, 1), dS = num(med.R, 1), dhS = num(med.d, 1);
    if (parte === 'a') return [
      'Modelo: ruedas bloqueadas en pendiente descendente θ = ' + thS + '° respecto del horizontal. DCL sobre la pendiente: el roce frena hacia arriba; la componente del peso empuja hacia abajo.',
      'Ecuaciones: sobre la pendiente: −μ·N + m·g·sen θ = −m·a ; perpendicular: N = m·g·cos θ. La masa se cancela al dividir.',
      'Despeje: a = μ·g·cos θ − g·sen θ. θ = 0 devuelve el plano clásico: a = μ·g.',
      'Con μ = ' + num(C.mu, 2) + ' y θ = ' + thS + '°: a = ' + num(C.mu, 2) + '·9,8·cos ' + thS + '° − 9,8·sen ' + thS + '° = ' + sig(E.a) + ' m/s².'
    ];
    if (parte === 'b') return [
      'Modelo: el derrape parte con rapidez v desconocida (la que traía el conjunto al pisar los frenos en O) y termina en A.',
      'Ecuación: con rozamiento constante y llegando a 0, v² = 2·a·d (cinemática con a = −constante).',
      'Mida de nuevo la huella: d = ' + dS + ' m (la caída vertical es chequeo geométrico: Δh = d·sen θ = ' + dhS + ' m).',
      'Con a de (a) y d = ' + dS + ' m: v = √(2·' + sig(E.a) + '·' + dS + ') = ' + sig(E.b) + ' m/s.'
    ];
    return [
      'Modelo: el exceso se mide contra el cartel del tramo, y el contrafáctico es el mismo frenado en terreno plano (θ = 0).',
      'Cuidado con el cartel: está en km/h → ' + num(C.vlim, 0) + ' km/h = ' + sig(C.vlim / 3.6) + ' m/s.',
      '(i) exceso = v − v_límite = ' + sig(E.b) + ' − ' + sig(C.vlim / 3.6) + ' = ' + sig(E.c1) + ' m/s. (ii) plano: d_plano = v²/(2·μ·g) = ' + sig(E.c2) + ' m.',
      'Detalle: la masa del cisterna jamás apareció — llena o media carga, la distancia de frenada en recta es la misma; la ola que sintió el operador cambió estabilidad y confort, no este cálculo.'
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
        ? ' ' + OK_ICO + ' (i) exceso ' + num(E.c1, 3) + ' m/s · (ii) plano ' + num(E.c2, 3) + ' m'
        : ' ' + OK_ICO + ' ' + num(E[parte], 3) + (parte === 'a' ? ' m/s²' : ' m/s') + ' · correcto al intento ' + intentos[parte];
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
  function firmar() {
    var secV = $('sec-veredicto'); secV.hidden = false;
    var filas = [['Largo de huellas d', med.R, C.d, ' m', 'd entra en (b): v² = 2·a·d, y de ahí en (c). Un error en d cambia la rapidez al pisar los frenos.'], ['Ángulo de la pendiente θ', med.th, C.th, '°', 'θ entra en (a): a = μ·g·cos θ − g·sen θ. Por esa vía cambia también (b) y (c).'], ['Caída vertical Δh', med.d, C.dh, ' m', 'Δh no entra en (a)–(c): es verificación cruzada, Δh = d·sen θ. Si discrepa, revise d y θ.']];
    var todoBien = true, txt = '<p><strong>Cotejo con fotogrametría del Complejo.</strong> Sus diligencias frente a la medición oficial de la escena:</p><ul>';
    filas.forEach(function (f) {
      var desv = Math.abs(f[1] - f[2]) / f[2];
      var bien = desv <= 0.05;
      if (!bien) todoBien = false;
      txt += '<li>' + f[0] + ': usted ' + num(f[1], 1) + f[3] + ' · oficial ' + num(f[2], 1) + f[3] +
        ' — <strong>' + (bien ? 'coincide' : 'discrepa') + '</strong> (' + num(desv * 100, 1) + ' %)' + (bien ? '' : '. <em>Dónde se equivocó:</em> ' + f[4]) + '</li>';
    });
    txt += '</ul>';
    txt += '<p><strong>Lo que pasó.</strong> La cisterna venía a ' + num(C.v * 3.6, 0) + ' km/h por la bajada (' + num(C.v, 1) + ' m/s) cuando el operador pisó los frenos en O. ' +
      'Con el pavimento mojado (μ = ' + num(C.mu, 2) + ') la desaceleración en la pendiente de θ = ' + num(C.th, 0) + '° fue solo ' + num(C.a, 2) +
      ' m/s² — la gravedad empujaba cuesta abajo y mordió parte del frenado. Las huellas se extendieron ' + num(C.d, 1) + ' m (verificación: caída vertical ' +
      ' d·sen θ = ' + num(C.dh, 1) + ' m ' + OK_ICO + ') antes de detenerse contra el badén. El exceso sobre el límite del tramo era de ' + num(C.v - C.vlim / 3.6, 1) + ' m/s.</p>' +
      '<p><strong>Veredicto.</strong> La masa de la cisterna no entró en ningún paso: en recta, llena o media carga, ' +
      'la frenada habría recorrido los mismos ' + num(C.d, 1) + ' m. La «ola» que sintió el operador explicó su miedo —más la incomodidad de la carga móvil— más NO cambió la distancia de frenada. ' +
      'Sí habría cambiado todo en terreno plano: mismo pánico, mismos frenos, y el conjunto se habría detenido en apenas ' +
      num(C.dplano, 1) + ' m.</p>';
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
    var slT = $('ctf-th'); if (slT) slT.value = Math.round(C.th);
    actualizarCtf();
    med = { R: null, th: null, d: null };
    intentos = { a: 0, b: 0, c: 0 };
    resuelto = { a: false, b: false, c: false };
    cinta = null; trans = null; dclActivo = false; herramienta = null;
    ['btn-cinta', 'btn-transportador', 'btn-sensor'].forEach(function (id) { $(id).setAttribute('aria-pressed', 'false'); });
    ['med-R', 'med-th', 'med-d'].forEach(function (id) { $(id).textContent = ' — '; $(id).style.color = ''; });
    $('med-mu').textContent = ' — ';
    $('ficha-masa').textContent = num(C.m, 0) + ' kg';
    $('ficha-mu').textContent = num(C.mu, 2);
    $('ficha-fp').textContent = num(C.vlim, 0) + ' km/h';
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
  function elegirHerr(h2) {
    herramienta = herramienta === h2 ? null : h2;
    [['btn-cinta', 'cinta'], ['btn-transportador', 'transportador'], ['btn-sensor', 'sensor']].forEach(function (par) {
      $(par[0]).setAttribute('aria-pressed', herramienta === par[1] ? 'true' : 'false');
    });
    if (herramienta === 'cinta') { cinta = null; $('her-ayuda').textContent = 'Cinta: toque un puesto topográfico (O, A, P₁, P₂) y arrastre hasta otro; al soltar se registra la diligencia.'; }
    else if (herramienta === 'transportador') { trans = { brazo: 0 }; dibujar(); $('her-ayuda').textContent = 'Transportador: en el alzado D–D, arrastre el brazo amarillo hasta alinearse con la pendiente (bajando a la derecha). El imán lo engancha al acercarse.'; }
    else if (herramienta === 'sensor') { $('her-ayuda').textContent = 'Sensor: haga clic sobre la cisterna para ver el DCL del instante elegido con el barril.'; }
    else $('her-ayuda').textContent = 'Elige un instrumento y arrástralo sobre el alzado. Los imanes lo enganchan a los puestos topográficos.';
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
      trans = trans || { brazo: 0 };
      trans.brazo = Math.max(0, Math.min(180, degAngle(g, p)));
      dibujar();
    } else if (herramienta === 'sensor') {
      var st = state(C, t), P = pendienteXY(st.q), pcb = px(P);
      if (Math.hypot(pcb.x - p.sx, pcb.y - p.sy) < 46) { dclActivo = !dclActivo; dibujar(); }
      else toast('El sensor debe apuntar a la cisterna: haga clic sobre ella.');
    }
  }
  function degAngle(g, p) {
    return Math.atan2(p.sy - g.V.y, p.sx - g.V.x);   // convención abajo-horizontal (ángulo positivo en +y = ↓)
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
      var objetivo = rad(C.th);                     // el brazo cae a la derecha bajo la horizontal
      var ang = degAngle(g, p);
      if (Math.abs(ang - objetivo) < rad(4)) ang = objetivo;
      trans.brazo = ang;
      dibujar();
    }
  }
  function alSubir() {
    if (herramienta === 'cinta' && cinta) soltarCinta();
    else if (herramienta === 'transportador' && trans) {
      if (Math.abs(trans.brazo - rad(C.th)) < 0.008) {
        registrar('th', Math.round(C.th * 10) / 10);
        toast('Diligencia registrada: ángulo de la pendiente θ = ' + num(Math.round(C.th * 10) / 10, 1) + '° (brazo enganchado).');
      } else {
        toast('Brazo a ' + num(deg(trans.brazo), 1) + '° · alinee con la pendiente del alzado (bajando a la derecha): el imán lo engancha al acercarse.');
      }
    }
  }
  function deg(x) { return x * 180 / Math.PI; }
  function viaT(ev) {
    var r = $('via').getBoundingClientRect();
    var x = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width;
    jugando = false; iconosPlay();
    setT(Math.max(0, Math.min(1, x)) * C.T);
  }

  /* ---- ¿y si…?: pendiente en vivo (contrafáctico, no entra en el informe) ---- */
  function actualizarCtf() {
    var sl = $('ctf-th'); if (!sl || !C) return;
    var th = parseFloat(sl.value), a = C.mu * G * Math.cos(rad(th)) - G * Math.sin(rad(th));
    $('ctf-th-v').textContent = num(th, 0);
    if (a <= 0) { $('ctf-out').innerHTML = 'Con esa pendiente el vehículo <strong>no frena</strong> (a ≤ 0).'; return; }
    var dStop = C.v * C.v / (2 * a), dDelta = dStop - C.d;
    $('ctf-out').innerHTML = 'a = ' + num(a, 2) + ' m/s² · <strong>distancia de frenada = ' + num(dStop, 1) + ' m</strong>' +
      ' · Δ vs pendiente real (' + num(C.th, 0) + '°) = ' + (dDelta >= 0 ? '+' : '') + num(dDelta, 1) + ' m.';
  }

  function init() {
    cv = $('cv'); ctx = cv.getContext('2d');
    var slCtf = $('ctf-th'); if (slCtf) slCtf.addEventListener('input', actualizarCtf);
    function medirLienzo() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth; H = Math.max(340, Math.min(450, Math.round(W * 0.55)));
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
    $('btn-reabrir').addEventListener('click', nuevoExpediente);

    C = generarCaso((Date.now() & 0xffffffff) >>> 0);
    var slT0 = $('ctf-th'); if (slT0) slT0.value = Math.round(C.th);
    actualizarCtf();
    $('ficha-masa').textContent = num(C.m, 0) + ' kg';
    $('ficha-mu').textContent = num(C.mu, 2);
    $('ficha-fp').textContent = num(C.vlim, 0) + ' km/h';
    medirLienzo();
  }

  /* ---------------- hook mínimo de QA (solo lectura) ----------------
     corte().th = ángulo del brazo DEL AGENTE DEL ARNÉS: la convención exige
     diana = V + (cos(th°), −sin(th°))·30 ⇒ th NEGATIVO dibuja hacia abajo-derecha
     (pendiente descendente). Coincide con degAngle() local del transportador. */
  window.__caso07 = {
    med: function () { return { R: med.R, th: med.th, d: med.d }; },
    imanesPx: function () { return imanes().map(function (M2) { var p = px(M2); return { id: M2.id, x: p.x, y: p.y }; }); },
    corte: function () { var g = geomCorte(); return { V: { x: g.V.x, y: g.V.y }, r: Math.max(6, Math.min(46, g.L * 0.4)), th: -C.th }; },
    esperados: function () { return esperados(); },
    caso: function () { return { R: C.d, d: C.dh, th: C.th, mu: C.mu, v0: C.v, T: C.T, t1: C.t1 }; },
    firmado: function () { return !$('sec-veredicto').hidden; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
