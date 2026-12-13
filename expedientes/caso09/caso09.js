/* =====================================================================
   EXPEDIENTES · Caso 09 «El disparo del polígono» — MOTOR (caso09.js)
   Prototipo autocontenido · sin dependencias · español neutro · g = 9,8.
   Carga después de caso09_modelo.js (física pura: calc, generarCaso,
   esperados, erroresA/B/C). Este archivo sólo presenta y pide cuentas.

   FÍSICA DE LA ESCENA (determinista; state(t) para cada instante):
   · t < T_IMP: la bala vuela hacia el bloque (vista visual, sin física
     de trayectoria: sólo importa la componente v_b·cos φ en el plano).
   · t = T_IMP: impacto perfectamente inelástico. Se conserva L respecto de
     O (m_b·v_b·cos φ·L = I_f·ω₀); la energía NO se conserva (ΔEc < 0).
   · t > T_IMP: θ(τ) = θ_máx·sen(2π·τ/T_pf), τ = t − T_IMP. Es un visual
     de pequeñas oscilaciones con la amplitud física θ_máx (sin amortiguar):
     sube a θ_máx en T_pf/4 (cima, ω = 0) y vuelve hacia la vertical.
   · Planta: traza del plano del péndulo, componentes de v_b: en el plano
     (v_b·cos φ, gira) y fuera del plano (v_b·sen φ, no gira).
   · Alzado: varilla de largo L con bloque en la punta; marcas pintadas de la
     subida y transportador de θ (la marca aparece al resolver (b)).
   ===================================================================== */
(function () {
  'use strict';
  var MOD = window.CASO09_MODELO;
  var G = MOD.G;
  var T_IMP = 1.5;          // s · instante del impacto en el barril (vuelo visual)

  /* ---------------- utilidades de formato y entrada ---------------- */
  function num(x, d) {
    if (typeof x !== 'number' || !isFinite(x)) return String(x);
    if (d === undefined) d = 2;
    var s = x.toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    if (s === '-0') s = '0';
    return s.replace('.', ',');
  }
  function sig(x) { return num(Number(x.toPrecision(3)), 3); }
  function rad(d) { return d * Math.PI / 180; }
  function deg(x) { return x * 180 / Math.PI; }
  function round1(x) { return Math.round(x * 10) / 10; }
  function $(id) { return document.getElementById(id); }
  function parseNum(s) {
    if (s == null) return NaN;
    return parseFloat(String(s).trim().replace(',', '.'));
  }
  function semilla() {
    var m2 = /[?&]seed=(\d+)/.exec(window.location.search || '');
    return m2 ? (parseInt(m2[1], 10) >>> 0) : ((Date.now() & 0xffffffff) >>> 0);
  }

  /* ---------------- estado de la partida ---------------- */
  var C = null, gen = 1;
  var t = 0, jugando = false, velo = 1, raf = 0, ultimo = 0;
  var herramienta = null, cinta = null, trans = null, dclActivo = false, lastDCL = null;
  var med = { mb: null, L: null, phi: null, th: null };
  var intentos = { a: 0, b: 0, c: 0 }, resuelto = { a: false, b: false, c: false };
  var cv, ctx, W = 0, H = 0, dpr = 1;
  var cartOff = null;

  function nuevoCaso(seed) {
    var c = MOD.generarCaso(seed);
    c.Timp = T_IMP;
    c.Tv = T_IMP + c.Tpf / 2 + 0.3;     // barril: vuelo, impacto y subida hasta la cima y vuelta
    return c;
  }

  /* ---------------- estado visual state(t) ---------------- */
  function state(tt) {
    var tau = tt - T_IMP;
    if (tau < 0) {
      return { fase: 'vuelo', th: 0, om: 0, s: Math.max(0, Math.min(1, tt / T_IMP)) };
    }
    var w = 2 * Math.PI / C.Tpf;
    var th = C.th * Math.sin(w * tau);
    var om = C.th * w * Math.cos(w * tau);           // °/s
    var fase;
    if (tau < 0.3) fase = 'impacto';
    else if (Math.abs(th) >= 0.97 * C.th) fase = 'cima';
    else fase = om > 0 ? 'subida' : 'bajada';
    return { fase: fase, th: th, om: om, s: 1 };
  }

  /* ---------------- geometría (píxeles) ---------------- */
  function paneles() {
    if (W >= 720) return { pl: { x: 0, y: 0, w: W / 2, h: H }, al: { x: W / 2, y: 0, w: W / 2, h: H } };
    return { pl: { x: 0, y: 0, w: W, h: H / 2 }, al: { x: 0, y: H / 2, w: W, h: H / 2 } };
  }
  function geo() {
    var P = paneles(), pl = P.pl, al = P.al;
    var ph = rad(C.phi);
    var ux = Math.cos(ph), uy = -Math.sin(ph);       // dirección de la bala (pantalla: y hacia abajo)
    var B = { x: pl.x + pl.w * 0.5, y: pl.y + pl.h * 0.62 };
    var ep = Math.min(pl.w * 0.34, pl.h * 0.5);
    var S = { x: B.x - 0.9 * ep * ux, y: B.y - 0.9 * ep * uy };
    var L = C.L;
    var esc = Math.min((al.h - 84) / (1.15 * L), al.w * 0.42 / (1.2 * L));
    var Lp = L * esc;
    var O = { x: al.x + al.w * 0.5, y: al.y + 34 };
    var A = { x: O.x, y: O.y + Lp };                  // centro del bloque en reposo
    var rr = Math.max(7, 0.13 * Lp);
    return { P: P, pl: pl, al: al, B: B, ep: ep, S: S, ux: ux, uy: uy, ph: ph, O: O, A: A, L: L, esc: esc, Lp: Lp, rr: rr };
  }
  function lecPl(g, p) { return deg(Math.atan2(-(p.sy - g.B.y), p.sx - g.B.x)); }
  function lecAl(g, p) { return deg(Math.atan2(p.sx - g.O.x, p.sy - g.O.y)); }
  function enPanel(p, r) { return p.sx >= r.x && p.sx < r.x + r.w && p.sy >= r.y && p.sy < r.y + r.h; }

  /* ---------------- dibujo primitivo ---------------- */
  function linea(x1, y1, x2, y2, c, w2) {
    ctx.strokeStyle = c; ctx.lineWidth = w2 || 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function texto(s, x, y, c, px2, al) {
    ctx.fillStyle = c; ctx.font = (px2 || 11) + 'px system-ui,sans-serif';
    ctx.textAlign = al || 'left'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
  }
  /* texto alineado a la izquierda, recortado para quedar dentro de su panel */
  function txt(s, x, y, c, px2, P) {
    ctx.font = (px2 || 11) + 'px system-ui,sans-serif';
    var w = ctx.measureText(s).width;
    if (x + w > P.x + P.w - 4) x = P.x + P.w - 4 - w;
    if (x < P.x + 4) x = P.x + 4;
    texto(s, x, y, c, px2, 'left');
  }
  function flecha(x1, y1, x2, y2, c, w2) {
    linea(x1, y1, x2, y2, c, w2 || 2);
    var a = Math.atan2(y2 - y1, x2 - x1);
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 7 * Math.cos(a - 0.4), y2 - 7 * Math.sin(a - 0.4));
    ctx.lineTo(x2 - 7 * Math.cos(a + 0.4), y2 - 7 * Math.sin(a + 0.4));
    ctx.closePath(); ctx.fill();
  }
  function punto(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }

  /* ---------------- escena: planta ---------------- */
  function dibujarPlanta(g, st) {
    var pl = g.pl, B = g.B;
    texto('PLANTA · vista desde arriba del disparo', pl.x + 10, pl.y + 12, 'rgba(230,236,255,.7)', 10);
    ctx.setLineDash([5, 4]);
    linea(pl.x + 12, B.y, pl.x + pl.w - 12, B.y, 'rgba(201,211,242,.55)', 1.5);
    ctx.setLineDash([]);
    txt('traza del plano del péndulo', pl.x + 14, B.y - 10, 'rgba(201,211,242,.6)', 9, pl);

    /* trayectoria de la bala (no a escala: sólo muestra la dirección) */
    ctx.setLineDash([3, 4]);
    linea(g.S.x, g.S.y, B.x, B.y, 'rgba(255,212,137,.45)', 1.5);
    ctx.setLineDash([]);
    if (st.fase === 'vuelo') {
      var bx = g.S.x + (B.x - g.S.x) * st.s, by = g.S.y + (B.y - g.S.y) * st.s;
      punto(bx, by, 4, '#ffd489');
      texto('bala', bx - 8, by + 12, '#ffd489', 9, 'right');
    } else {
      punto(B.x, B.y, 3, '#2a1f10');                  // bala incrustada
    }

    /* bloque visto desde arriba */
    punto(B.x, B.y, g.rr * 1.1, '#9fb4d8');
    texto('bloque', B.x, B.y + g.rr * 1.1 + 10, 'rgba(230,236,255,.6)', 9, 'center');

    /* velocidad de la bala y su descomposición */
    var Q = { x: B.x + 0.6 * g.ep * g.ux, y: B.y + 0.6 * g.ep * g.uy };
    flecha(B.x, B.y, Q.x, Q.y, '#e6ecff', 2);
    texto('v_b', Q.x + 6, Q.y - 6, '#e6ecff', 10);
    ctx.setLineDash([3, 3]);
    linea(Q.x, Q.y, Q.x, B.y, 'rgba(255,125,125,.85)', 1.5);
    ctx.setLineDash([]);
    flecha(B.x, B.y, Q.x, B.y, '#57e0c8', 2.5);
    txt('v_b·cos φ · en el plano: gira', B.x + 0.3 * g.ep * g.ux, B.y + 14, '#57e0c8', 9, pl);
    txt('v_b·sen φ · fuera del plano: no gira', pl.x + 14, B.y + 44, 'rgba(255,125,125,.95)', 9, pl);

    /* ángulo de desalineación φ */
    ctx.strokeStyle = 'rgba(255,212,137,.8)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(B.x, B.y, 0.28 * g.ep, -g.ph, 0, false); ctx.stroke();
    texto('φ', B.x + 0.34 * g.ep, B.y - 0.09 * g.ep, '#ffd489', 12);
  }

  /* transportador en planta: mide φ (sobre la trayectoria) */
  function dibujarTransPl(g) {
    var R = 0.42 * g.ep, B = g.B;
    ctx.strokeStyle = 'rgba(255,212,137,.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(B.x, B.y, R, -Math.PI, 0, false); ctx.stroke();
    for (var d = 0; d <= 90; d += 15) {
      var a = -rad(d);
      linea(B.x + 0.9 * R * Math.cos(a), B.y + 0.9 * R * Math.sin(a), B.x + R * Math.cos(a), B.y + R * Math.sin(a), 'rgba(255,212,137,.6)', 1);
    }
    if (trans && trans.panel === 'pl') {
      var b = -rad(trans.ang);
      linea(B.x, B.y, B.x + (R + 8) * Math.cos(b), B.y + (R + 8) * Math.sin(b), '#ffd489', 2);
    }
    texto('transportador · alinee con la trayectoria', B.x - R, B.y + 22, 'rgba(255,212,137,.75)', 9);
  }

  /* ---------------- escena: alzado ---------------- */
  /* DCL del péndulo en el instante del barril. Ley: Σ F = M·a_cm ; Σ τ_O = I_O·α. Valores del caso (oficiales). */
  function dibujarDCL(g, st) {
    var lec = $('dcl-lectura');
    lec.hidden = false;
    if (st.fase === 'vuelo') {
      lastDCL = null;
      lec.textContent = 'DCL: todavía no hay péndulo. Antes del impacto la bala vuela libre; avance el barril hasta después del choque.';
      return;
    }
    var an = rad(st.th), sn = Math.sin(an), cs = Math.cos(an);
    var ur = { x: sn, y: cs }, ut = { x: cs, y: -sn };
    var M = C.Mt, h = C.hcm, I = C.If, gg = G;
    var w = rad(st.om), alpha = -M * gg * h * sn / I;
    var acm = { x: h * (-w * w * ur.x + alpha * ut.x), y: h * (-w * w * ur.y + alpha * ut.y) };
    var W = { x: 0, y: M * gg };
    var RO = { x: M * acm.x - W.x, y: M * acm.y - W.y };
    var Rr = RO.x * ur.x + RO.y * ur.y;      // < 0: tracción en la varilla
    var Rt = RO.x * ut.x + RO.y * ut.y;
    var Wt = W.x * ut.x + W.y * ut.y;        // < 0: componente tangencial del peso (restauradora)
    lastDCL = { fase: st.fase, th: st.th, om: st.om, W: M * gg, Rr: Rr, Rt: Rt, Wt: Wt, alpha: alpha, omega: w };
    var P = g.al, kF = 0.28 * g.Lp / (M * gg);
    var Pc = { x: g.O.x + h * g.esc * ur.x, y: g.O.y + h * g.esc * ur.y };
    flecha(Pc.x, Pc.y, Pc.x, Pc.y + W.y * kF, '#ffd489', 2);
    // La reacción en O se dibuja desde el pivote; si su punta se saldría del alzado, se reduce la escala sólo para este vector.
    var nR = Math.hypot(RO.x, RO.y) || 1e-9, lenR = nR * kF, dyR = Math.abs(RO.y) / nR;
    var disp = RO.y < 0 ? (g.O.y - (P.y + 16)) : ((P.y + P.h - 16) - g.O.y);
    var sR = Math.min(1, disp / Math.max(lenR * dyR, 1e-9)), kR = kF * sR;
    flecha(g.O.x, g.O.y, g.O.x + RO.x * kR, g.O.y + RO.y * kR, '#57e0c8', 2);
    flecha(Pc.x, Pc.y, Pc.x + ut.x * Wt * kF, Pc.y + ut.y * Wt * kF, '#ff9d9d', 2);
    txt('W', Pc.x + 8, Pc.y + 0.28 * g.Lp * 0.6, '#ffd489', 12, P);
    txt('R_O' + (sR < 1 ? ' (escala reducida)' : ''), g.O.x + RO.x * kR + 6, g.O.y + RO.y * kR, '#57e0c8', 12, P);
    txt('peso tang.', Pc.x + ut.x * Wt * kF + 6, Pc.y + ut.y * Wt * kF, '#ff9d9d', 12, P);
    lec.textContent = 'DCL en t = ' + num(t, 2) + ' s · fase: ' + st.fase + '. ' +
      'Peso W = M·g = ' + num(M * gg, 2) + ' N (hacia abajo). ' +
      'Reacción en O, radial R_r = ' + num(Rr, 2) + ' N' + (Rr < 0 ? ' (tracción: la varilla tira del bloque hacia O)' : ' (compresión)') + '. ' +
      'Reacción en O, tangencial R_t = ' + num(Rt, 2) + ' N. ' +
      'Peso, componente tangencial M·g·sen θ = ' + num(-Wt, 2) + ' N (restauradora: vuelve a la vertical). ' +
      'α = −M·g·h·sen θ / I_O = ' + num(alpha, 2) + ' rad/s² · ω = ' + num(w, 2) + ' rad/s. ' +
      'Sólo actúan el peso y la reacción del pivote O: ninguna otra fuerza empuja el bloque.';
  }
  function dibujarAlzado(g, st) {
    var al = g.al, O = g.O, L = g.Lp, rr = g.rr, A = g.A;
    texto('ALZADO · péndulo balístico (eje O)', al.x + 10, al.y + 12, 'rgba(230,236,255,.7)', 10);
    var sueloY = O.y + L * 1.2 + rr + 10;
    linea(al.x + 8, sueloY, al.x + al.w - 8, sueloY, 'rgba(120,130,160,.5)', 2);

    /* soporte y pivote */
    linea(O.x - 40, O.y - 8, O.x + 40, O.y - 8, '#6e5c3a', 4);
    punto(O.x, O.y, 5, '#8d8f99');
    texto('O', O.x + 9, O.y - 6, '#e6ecff', 11);

    /* péndulo en el instante */
    var a = rad(st.th);
    var Bc = { x: O.x + L * Math.sin(a), y: O.y + L * Math.cos(a) };
    linea(O.x, O.y, Bc.x, Bc.y, '#c9d3f2', 3);
    var mid = { x: (O.x + Bc.x) / 2, y: (O.y + Bc.y) / 2 };
    texto('varilla M_v · L', mid.x + 10, mid.y, 'rgba(201,211,242,.75)', 9);
    punto(Bc.x, Bc.y, rr, '#9fb4d8');
    texto('bloque M_b', Bc.x, Bc.y + rr + 10, 'rgba(230,236,255,.6)', 9, 'center');
    if (st.fase !== 'vuelo') punto(Bc.x, Bc.y, 3, '#2a1f10');   // bala incrustada
    if (dclActivo) dibujarDCL(g, st);

    /* bala en vuelo y componentes (visual) */
    if (st.fase === 'vuelo') {
      var xs = Math.max(al.x + 44, O.x - 1.2 * L), xc = A.x - rr;
      var bx = xs + st.s * (xc - xs);
      ctx.setLineDash([3, 4]); linea(xs, A.y, bx, A.y, 'rgba(255,212,137,.45)', 1.5); ctx.setLineDash([]);
      punto(bx, A.y, 4, '#ffd489');
      flecha(bx - 34, A.y - 16, bx - 6, A.y - 16, '#57e0c8', 2);
      txt('v_b·cos φ', bx - 34, A.y - 27, '#57e0c8', 9, al);
      txt('v_b·sen φ · no gira', al.x + 14, A.y + 22, 'rgba(255,125,125,.95)', 9, al);
    }

    /* marca pintada de la subida (sólo tras resolver (b)) */
    if (resuelto.b) {
      var Rm = L * 1.12, am = rad(C.th);
      ctx.setLineDash([3, 3]);
      linea(O.x, O.y, O.x + Rm * Math.sin(am), O.y + Rm * Math.cos(am), '#ffd489', 1.5);
      ctx.setLineDash([]);
      texto('marca pintada θ_máx', O.x + (Rm + 6) * Math.sin(am), O.y + (Rm + 6) * Math.cos(am), '#ffd489', 9, Math.sin(am) > 0.1 ? 'left' : 'right');
    }
    if (st.fase === 'cima') texto('cima · ω = 0', Bc.x + 12, Bc.y - 14, '#57e0c8', 10);

    /* cinta: puestos topográficos O y A */
    if (herramienta === 'cinta') {
      punto(O.x, O.y, 12, 'rgba(87,224,200,.15)');
      punto(A.x, A.y, 12, 'rgba(87,224,200,.15)');
      texto('A · centro del bloque (reposo)', A.x + 16, A.y, '#57e0c8', 9);
      if (cinta) {
        var md = Math.hypot(cinta.b.x - cinta.a.x, cinta.b.y - cinta.a.y);
        linea(cinta.a.x, cinta.a.y, cinta.b.x, cinta.b.y, '#57e0c8', 2);
        texto(num(md / g.esc, 2) + ' m', (cinta.a.x + cinta.b.x) / 2 + 8, (cinta.a.y + cinta.b.y) / 2 - 8, '#57e0c8', 10);
      }
    }
  }

  /* transportador en alzado: θ desde la vertical (marca de la subida) */
  function dibujarTransAl(g) {
    var R = 0.5 * g.Lp, O = g.O;
    ctx.strokeStyle = 'rgba(255,212,137,.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(O.x, O.y, R, Math.PI / 2 - rad(80), Math.PI / 2 + rad(80), false); ctx.stroke();
    for (var d = -75; d <= 75; d += 15) {
      var al = Math.PI / 2 - rad(d);
      linea(O.x + 0.9 * R * Math.cos(al), O.y + 0.9 * R * Math.sin(al), O.x + R * Math.cos(al), O.y + R * Math.sin(al), 'rgba(255,212,137,.6)', 1);
    }
    if (trans && trans.panel === 'al') {
      var b = Math.PI / 2 - rad(trans.ang);
      linea(O.x, O.y, O.x + (R + 8) * Math.cos(b), O.y + (R + 8) * Math.sin(b), '#ffd489', 2);
    }
    texto(resuelto.b ? 'transportador · alinee con la marca pintada' : 'transportador · la marca aparece tras resolver (b)',
      O.x - R, O.y + R + 16, 'rgba(255,212,137,.75)', 9);
  }

  function dibujar() {
    if (!dclActivo) $('dcl-lectura').hidden = true;
    if (!C || !ctx) return;
    var g = geo(), st = state(t);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0a0f1e'; ctx.fillRect(0, 0, W, H);
    dibujarPlanta(g, st);
    dibujarAlzado(g, st);
    if (W >= 720) linea(W / 2, 0, W / 2, H, 'rgba(230,236,255,.25)', 1);
    else linea(0, H / 2, W, H / 2, 'rgba(230,236,255,.25)', 1);
    if (herramienta === 'transportador') { dibujarTransPl(g); dibujarTransAl(g); }
    ctx.setLineDash([]);
  }

  /* ---------------- barril de tiempo ---------------- */
  function faseTexto(st) {
    if (st.fase === 'vuelo') return 'la bala vuela hacia el bloque · rapidez v_b';
    if (st.fase === 'impacto') return 'impacto: la bala se incrusta · L se conserva, la energía no';
    if (st.fase === 'subida') return 'subida: energía de rotación → altura del centro de masas';
    if (st.fase === 'cima') return 'cima: ω = 0 · θ = θ_máx';
    return 'bajada: el péndulo vuelve hacia la vertical';
  }
  function pintarLecturas() {
    if (!C) return;
    var st = state(t);
    $('lect-t').textContent = 't = ' + num(t, 2) + ' s';
    $('lect-th').textContent = 'θ = ' + num(st.th, 1) + '°';
    $('lect-fase').textContent = faseTexto(st);
    var fr = Math.max(0, Math.min(1, t / C.Tv));
    $('tapo').style.left = (fr * 100) + '%';
    $('via-lleno').style.width = (fr * 100) + '%';
    $('marca-critica').style.left = ((T_IMP / C.Tv) * 100) + '%';
    var via = $('via');
    via.setAttribute('aria-valuemax', num(C.Tv, 1));
    via.setAttribute('aria-valuenow', num(t, 2));
    $('slowmo').hidden = !(jugando && Math.abs(t - T_IMP) < 0.35);
  }
  function iconosPlay() { $('ico-play').hidden = jugando; $('ico-pausa').hidden = !jugando; }
  function tic(ts) {
    if (!jugando) return;
    if (!ultimo) ultimo = ts;
    var dt = Math.min(0.05, (ts - ultimo) / 1000); ultimo = ts;
    var cerca = Math.abs(t - T_IMP) < 0.35;           // cámara lenta en el impacto
    t = Math.min(C.Tv, t + dt * velo * (cerca ? 0.25 : 1));
    if (t >= C.Tv) { jugando = false; iconosPlay(); }
    pintarLecturas(); dibujar();
    if (jugando) raf = requestAnimationFrame(tic);
  }
  function setT(nuevo) { t = Math.max(0, Math.min(C.Tv, nuevo)); pintarLecturas(); dibujar(); }
  function viaT(ev) {
    var r = $('via').getBoundingClientRect();
    var x = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width;
    jugando = false; iconosPlay();
    setT(Math.max(0, Math.min(1, x)) * C.Tv);
  }

  /* ---------------- utilidades de interfaz ---------------- */
  var toastTimer = 0;
  function toast(msg) {
    var el = $('toast'); el.textContent = msg; el.classList.add('ver');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('ver'); }, 4200);
  }

  var IDS = { mb: 'med-mb', L: 'med-L', phi: 'med-phi', th: 'med-thm' };
  function fmtMed(k, v) {
    if (k === 'mb') return num(v, 0) + ' g';
    if (k === 'L') return num(v, 1) + ' m';
    if (k === 'phi') return num(v, 0) + '°';
    return num(v, 1) + '°';
  }
  function registrar(k, v) {
    if (k === 'phi') v = Math.round(v);
    if (k === 'th') v = round1(v);
    med[k] = v;
    var el = $(IDS[k]); el.textContent = fmtMed(k, v); el.style.color = '#57e0c8';
    if (k !== 'th') {
      var n = (med.mb !== null) + (med.L !== null) + (med.phi !== null);
      $('ficha-estado').textContent = n < 3
        ? 'Diligencia registrada (' + n + '/3). Faltan mediciones.'
        : 'Diligencias completas (3/3). Informe pericial liberado.';
      if (n === 3) liberarInforme();
    }
    actualizarFirmar();
  }

  /* ---------------- balanza (arrastrar la munición al platillo) ---------------- */
  function pesar() {
    var cart = $('cartucho'), plato = $('platillo');
    cart.style.left = (plato.offsetLeft + (plato.offsetWidth - cart.offsetWidth) / 2) + 'px';
    cart.style.top = (plato.offsetTop - cart.offsetHeight + 6) + 'px';
    cart.classList.add('sobre-platillo');
    plato.classList.add('lleno');
    $('bal-lectura').textContent = C.mb_g + ' g';
    if (med.mb === null) { registrar('mb', C.mb_g); toast('Diligencia registrada: masa de la bala m_b = ' + C.mb_g + ' g.'); }
  }
  function devolverCartucho() {
    var cart = $('cartucho');
    cart.style.left = ''; cart.style.top = ''; cart.classList.remove('sobre-platillo');
  }
  function initBalanza() {
    var cart = $('cartucho'), plato = $('platillo'), mesa = cart.parentNode;
    cart.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      var r = cart.getBoundingClientRect();
      cartOff = { x: ev.clientX - r.left, y: ev.clientY - r.top };
      cart.setPointerCapture(ev.pointerId);
      cart.classList.add('arrastrando');
    });
    cart.addEventListener('pointermove', function (ev) {
      if (!cartOff) return;
      var m = mesa.getBoundingClientRect();
      cart.style.left = (ev.clientX - m.left - cartOff.x) + 'px';
      cart.style.top = (ev.clientY - m.top - cartOff.y) + 'px';
    });
    cart.addEventListener('pointerup', function () {
      if (!cartOff) return;
      cartOff = null; cart.classList.remove('arrastrando');
      var c = cart.getBoundingClientRect(), p = plato.getBoundingClientRect();
      var cx = c.left + c.width / 2, cy = c.top + c.height / 2;
      if (cx >= p.left - 12 && cx <= p.right + 12 && cy >= p.top - 40 && cy <= p.bottom + 12) pesar();
      else { devolverCartucho(); toast('Suelte la munición sobre el platillo de la balanza para pesarla.'); }
    });
    cart.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pesar(); }
    });
  }

  /* ---------------- cinta métrica (O → A en el alzado) ---------------- */
  function imanCerca(g, p) {
    var cand = [{ id: 'O', x: g.O.x, y: g.O.y }, { id: 'A', x: g.A.x, y: g.A.y }], best = null, dm = 1e9;
    cand.forEach(function (m) {
      var d = Math.hypot(m.x - p.sx, m.y - p.sy);
      if (d < dm) { dm = d; best = m; }
    });
    return dm <= 16 ? best : null;
  }
  function soltarCinta(g) {
    if (!cinta || !cinta.a.id || !cinta.b.id) {
      var md0 = cinta ? Math.hypot(cinta.b.x - cinta.a.x, cinta.b.y - cinta.a.y) / g.esc : 0;
      toast('Medición libre (' + num(md0, 2) + ' m): para el largo, una punta en O y la otra en A.');
      return;
    }
    if (cinta.a.id === cinta.b.id) { toast('La cinta necesita dos puestos distintos: O y A.'); return; }
    var md = Math.hypot(g.A.x - g.O.x, g.A.y - g.O.y) / g.esc;
    registrar('L', round1(md));
    toast('Diligencia registrada: largo L del péndulo = ' + num(round1(md), 1) + ' m.');
  }

  /* ---------------- transportador (φ en planta · marca en alzado) ---------------- */
  function transTarget() { return trans && trans.panel === 'pl' ? C.phi : C.th; }

  /* ---------------- informe pericial ---------------- */
  function liberarInforme() {
    $('pep-candado').hidden = true; $('pep').hidden = false;
    $('p-Mv').textContent = num(C.Mv, 1) + ' kg';
    $('p-Mb').textContent = num(C.Mb, 1) + ' kg';
    $('p-vkmh').textContent = num(C.vkmh, 0) + ' km/h';
    $('p-mb').textContent = num(med.mb, 0) + ' g';
    $('p-mb2').textContent = num(med.mb, 0) + ' g';
    $('p-phi').textContent = num(med.phi, 0) + '°';
    $('p-phi2').textContent = num(med.phi, 0) + '°';
    $('p-L').textContent = num(med.L, 1) + ' m';
  }
  /* Mediciones del estudiante: todo cálculo del informe sale de ellas (un error de medición se propaga). */
  function Xm() {
    if (med.mb === null || med.L === null || med.phi === null) return C;
    return MOD.calc({ Mv: C.Mv, L: med.L, Mb: C.Mb, mb: med.mb / 1000, v: C.v, phi: med.phi });
  }
  function erroresDe(parte) {
    var X = Xm();
    if (parte === 'a') return MOD.erroresA(X);
    if (parte === 'b') return MOD.erroresB(X);
    return MOD.erroresC(X);
  }
  var NIV = ['DCL y ley aplicada', 'Ecuaciones', 'Despeje', 'Resultado numérico'];
  function pistasDe(parte) {
    var X = Xm(), E = MOD.esperados(X);
    var Mv = num(X.Mv, 1), Mb = num(X.Mb, 1), L = num(X.L, 1), phi = num(X.phi, 0);
    var mbk = num(X.mb, 4), mbg = Math.round(X.mb * 1000);
    if (parte === 'a') return [
      'Sistema: varilla, bloque y bala incrustada, con pivote en O. Durante el impacto (breve) no hay torque externo respecto de O: se conserva el MOMENTO ANGULAR respecto de O. Sólo produce torque la componente de v_b perpendicular a la varilla, en el plano del péndulo: v_b·cos φ. No se conserva la energía (la bala se incrusta) ni la cantidad de movimiento lineal (el pivote impulsa el sistema).',
      'L_antes = L_después: m_b·v_b·cos φ·L = I_f·ω₀, con I_f = (1/3)·M_v·L² + (M_b + m_b)·L². El cuerpo que gira incluye la bala, que entró con su brazo L.',
      'Despeje: ω₀ = m_b·v_b·cos φ·L / I_f.',
      'Sustitución con sus mediciones: v_b = ' + num(X.v, 2) + ' m/s (' + num(C.vkmh, 0) + ' km/h ÷ 3,6); cos ' + phi + '° = ' + num(X.c, 4) + '; m_b = ' + mbg + ' g ÷ 1000 = ' + mbk + ' kg; L = ' + L + ' m. I_f = (1/3)·' + Mv + '·' + L + '² + (' + Mb + ' + ' + mbk + ')·' + L + '² = ' + sig(X.If) + ' kg·m². Numerador = ' + sig(X.mb * X.v * X.c * X.L) + ' kg·m²/s. ω₀ = ' + sig(X.mb * X.v * X.c * X.L) + ' ÷ ' + sig(X.If) + ' = ' + num(E.a, 3) + ' rad/s.'
    ];
    if (parte === 'b') return [
      'Sistema: desde justo después del choque hasta la cima (ω = 0). El pivote no hace trabajo y no hay disipación en la subida: se conserva la energía MECÁNICA. Lo que sube es el centro de masas del conjunto, no el extremo de la varilla.',
      '½·I_f·ω₀² = M_tot·g·h_cm·(1 − cos θ_máx), con h_cm = (M_v·L/2 + (M_b + m_b)·L) / M_tot.',
      'Despeje: cos θ_máx = 1 − (½·I_f·ω₀²) / (M_tot·g·h_cm), y θ_máx = arccos(cos θ_máx).',
      'Sustitución con sus mediciones: h_cm = (' + Mv + '·' + L + '/2 + (' + Mb + ' + ' + mbk + ')·' + L + ') / ' + num(X.Mt, 3) + ' = ' + sig(X.hcm) + ' m · M_tot·g·h_cm = ' + sig(X.Ub) + ' J · ½·I_f·ω₀² = ' + sig(X.Erot) + ' J · cos θ_máx = 1 − ' + sig(X.Erot) + ' ÷ ' + sig(X.Ub) + ' = ' + num(X.cosT, 3) + ' · θ_máx = ' + num(E.b, 2) + '°.'
    ];
    return [
      'Sistema: ΔEc = Ec_final − Ec_inicial. Ec_inicial es la energía de la BALA antes de incrustarse, con su rapidez completa v_b (no sólo la componente perpendicular). Ec_final es la rotación del cuerpo justo después del choque. El choque es inelástico: ΔEc debe ser negativo.',
      'ΔEc = ½·I_f·ω₀² − ½·m_b·v_b².',
      'Despeje: ½·I_f·ω₀² ya se calculó en la parte (a) y la parte (b); ΔEc = E_rot − E_bal, con E_bal = ½·m_b·v_b².',
      'Sustitución con sus mediciones: E_bal = ½·' + mbk + '·' + num(X.v, 2) + '² = ' + sig(X.Ebal) + ' J · E_rot = ' + sig(X.Erot) + ' J · ΔEc = ' + sig(X.Erot) + ' − ' + sig(X.Ebal) + ' = ' + num(E.c, 1) + ' J.'
    ];
  }
  function actualizarFirmar() {
    var todas = resuelto.a && resuelto.b && resuelto.c;
    var listo = todas && med.th !== null && $('sec-veredicto').hidden;
    $('btn-firmar').disabled = !listo;
    var ayuda;
    if (!$('sec-veredicto').hidden) ayuda = 'Informe firmado.';
    else if (!todas) ayuda = 'Se firma con las tres partes encadenadas en orden y con el cotejo de la marca de la subida.';
    else if (med.th === null) ayuda = 'Falta el cotejo: mida con el transportador la marca pintada de la subida en el alzado.';
    else ayuda = 'Lista para firmar: tres partes resueltas y cotejo de la marca hecho.';
    $('firmar-ayuda').textContent = ayuda;
  }
  function correcto(parte, E) {
    var val = parseNum($('in-' + parte).value);
    return isFinite(val) && Math.abs(val - E[parte]) <= 0.005 * Math.abs(E[parte]);   // sólo redondeo: los errores típicos quedan fuera
  }
  function revelar(parte, hasta) {
    var cont = $('pistas-' + parte), ps = pistasDe(parte);
    var usadas = parseInt(cont.getAttribute('data-n') || '0', 10);
    cont.hidden = false;
    while (usadas < hasta && usadas < ps.length) {
      usadas++;
      var p = document.createElement('p');
      p.className = 'pista';
      p.innerHTML = '<strong>Nivel ' + usadas + ' de 4 · ' + NIV[usadas - 1] + '.</strong> ' + ps[usadas - 1];
      cont.appendChild(p);
    }
    cont.setAttribute('data-n', usadas);
    return usadas;
  }
  function pista(parte) {
    var ya = parseInt($('pistas-' + parte).getAttribute('data-n') || '0', 10);
    if (ya >= 4) { toast('Ya se muestran las cuatro etapas de esta parte.'); return; }
    revelar(parte, ya + 1);
  }
  function entregar(parte) {
    var fb = $('fb-' + parte);
    var orden = { a: [], b: ['a'], c: ['a', 'b'] }[parte];
    for (var i = 0; i < orden.length; i++) {
      if (!resuelto[orden[i]]) {
        fb.innerHTML = '<em>Encadenado: resuelva primero la parte (' + orden[i] + ').</em>';
        fb.style.color = '#ffd489';
        return;
      }
    }
    if (resuelto[parte]) { fb.innerHTML = '<em>Esta parte ya quedó resuelta.</em>'; fb.style.color = '#57e0c8'; return; }
    intentos[parte]++;
    var E = MOD.esperados(Xm());
    if (correcto(parte, E)) {
      resuelto[parte] = true;
      var extra = parte === 'a' ? num(E.a, 3) + ' rad/s'
        : parte === 'b' ? num(E.b, 2) + '°'
        : num(E.c, 1) + ' J';
      fb.innerHTML = '<strong>Correcto.</strong> ' + extra + ' · al intento ' + intentos[parte] + '.';
      fb.style.color = '#57e0c8';
      if (parte === 'a') $('in-b').disabled = false;
      if (parte === 'b') { $('in-c').disabled = false; dibujar(); }
      actualizarFirmar();
      return;
    }
    var val = parseNum($('in-' + parte).value);
    var pillado = null;
    erroresDe(parte).forEach(function (er) {
      if (isFinite(val) && Math.abs(val - er.v) <= 0.025 * Math.max(Math.abs(er.v), 1e-6)) pillado = er;
    });
    var ya = parseInt($('pistas-' + parte).getAttribute('data-n') || '0', 10);
    var hasta = intentos[parte] >= 2 ? 4 : Math.min(ya + 1, 4);
    var mostrado = revelar(parte, hasta);
    var nivel = hasta === 4 && intentos[parte] >= 2
      ? 'Se muestran las cuatro etapas completas: compare su número con cada una.'
      : 'Se muestra el nivel ' + mostrado + ' de 4 · ' + NIV[mostrado - 1] + '.';
    if (pillado) fb.innerHTML = '<strong>Casi… pero no.</strong> ' + pillado.txt + ' ' + nivel;
    else if (intentos[parte] >= 2) fb.innerHTML = '<strong>No cierra con la física.</strong> ' + nivel;
    else fb.innerHTML = '<strong>Ese número no se sostiene.</strong> ' + nivel;
    fb.style.color = '#ff9d9d';
  }

  /* ---------------- contrafáctico en vivo (no entra en la nota) ---------------- */
  function contrafactico(phic) {
    var r = MOD.calc({ Mv: C.Mv, L: C.L, Mb: C.Mb, mb: C.mb, v: C.v, phi: phic });
    var txtTh;
    if (r.cosT < -1) txtTh = 'la varilla da la vuelta completa (θ > 180°)';
    else txtTh = 'θ_máx = ' + num(r.th, 1) + '°';
    return { c: r.c, w0: r.w0, th: r.th, cosT: r.cosT, txtTh: txtTh, dE: r.dE, vpl: C.v * r.c };
  }
  function cfActualizar() {
    var phic = parseFloat($('cf-phi').value);
    $('cf-phi-val').textContent = num(phic, 0) + '°';
    var r = contrafactico(phic);
    $('cf-out').innerHTML =
      '<div class="cf-fila"><span>v_b·cos φ<sub>c</sub> = ' + num(r.vpl, 1) + ' m/s (en el plano)</span>' +
      '<span>ω₀ = ' + num(r.w0, 2) + ' rad/s</span><span>' + r.txtTh + '</span></div>' +
      '<div>Disparo real (φ = ' + num(C.phi, 0) + '°): ω₀ = ' + num(C.w0, 2) + ' rad/s · θ_máx = ' + num(C.th, 1) + '°.</div>';
  }

  /* ---------------- firma y veredicto ---------------- */
  function coincide(k, u, o) {
    return (k === 'phi' || k === 'th') ? Math.abs(u - o) <= 0.5 : Math.abs(u - o) <= 0.01 * Math.abs(o);
  }
  function explicarDesvio(k, u, o) {
    var r;
    if (k === 'mb') {
      r = MOD.calc({ Mv: C.Mv, L: C.L, Mb: C.Mb, mb: u / 1000, v: C.v, phi: C.phi });
      return 'Dónde: la masa de la bala. Usted leyó ' + num(u, 0) + ' g; el peritaje, ' + num(o, 0) + ' g. Por qué: el momento angular del choque es proporcional a m_b (ω₀ ∝ m_b), y la energía de rotación crece con su cuadrado. Con su masa, θ_máx habría sido ' + num(r.th, 1) + '°. Causa típica: pesar con el cartucho mal ubicado sobre el platillo, o leer la balanza antes de que se estabilice.';
    }
    if (k === 'L') {
      r = MOD.calc({ Mv: C.Mv, L: u, Mb: C.Mb, mb: C.mb, v: C.v, phi: C.phi });
      return 'Dónde: el largo L (cinta). Usted midió ' + num(u, 1) + ' m; el peritaje, ' + num(o, 1) + ' m. Por qué: L entra dos veces, en I_f (con L²) y en el brazo del torque (con L); por eso un error pequeño de L se traslada a ω₀ y a la altura del centro de masas. Con su largo, θ_máx habría sido ' + num(r.th, 1) + '°. Causa típica: una punta de la cinta fuera del imán (O o A).';
    }
    if (k === 'phi') {
      r = MOD.calc({ Mv: C.Mv, L: C.L, Mb: C.Mb, mb: C.mb, v: C.v, phi: u });
      return 'Dónde: la desalineación φ (planta). Usted leyó ' + num(u, 0) + '°; el peritaje, ' + num(o, 0) + '°. Por qué: sólo cos φ hace torque, así que ω₀ ∝ cos φ. Con su lectura, cos ' + num(u, 0) + '° = ' + num(Math.cos(rad(u)), 4) + ', no cos ' + num(o, 0) + '° = ' + num(Math.cos(rad(o)), 4) + '; θ_máx habría sido ' + num(r.th, 1) + '° y no ' + num(C.th, 1) + '°. Causa típica: medir desde un punto que no es el centro de giro B, o no alinear el brazo con la línea de la munición.';
    }
    var pred = MOD.calc({ Mv: C.Mv, L: med.L, Mb: C.Mb, mb: med.mb / 1000, v: C.v, phi: med.phi }).th;
    var conPred = Math.abs(u - pred) <= 0.05 * pred;
    return 'Dónde: la marca de la subida θ_máx (alzado). Usted leyó ' + num(u, 1) + '°; el peritaje, ' + num(o, 1) + '°. Por qué: la física con sus propias mediciones predice ' + num(pred, 1) + '°. ' +
      (conPred
        ? 'Su lectura sí coincide con esa predicción: el desvío viene de una medición anterior (vea las filas de arriba).'
        : 'Su lectura no coincide con lo que su propio cálculo predice: el error está en la lectura. Mida desde el pivote O, con el brazo sobre la marca de la cima.');
  }
  function firmar() {
    var secV = $('sec-veredicto');
    secV.hidden = false;
    var X = Xm();
    var filas = [
      ['mb', 'Masa de la bala m_b (balanza)', med.mb, C.mb_g, ' g'],
      ['L', 'Largo L del péndulo (cinta)', med.L, C.L, ' m'],
      ['phi', 'Desalineación φ (transportador, planta)', med.phi, C.phi, '°'],
      ['th', 'Marca de la subida θ_máx (transportador, alzado)', med.th, C.th, '°']
    ];
    var todoBien = true, txt = '<p><strong>Cotejo con las marcas del banco.</strong></p><ul>', dev = '';
    filas.forEach(function (f) {
      var bien = coincide(f[0], f[2], f[3]);
      if (!bien) todoBien = false;
      txt += '<li>' + f[1] + ': usted ' + num(f[2], 1) + f[4] + ' · oficial ' + num(f[3], 1) + f[4] +
        ' — <strong>' + (bien ? 'coincide' : 'discrepa') + '</strong></li>';
      if (!bien) dev += '<li>' + explicarDesvio(f[0], f[2], f[3]) + '</li>';
    });
    txt += '</ul>';
    if (dev) {
      txt += '<p><strong>Dónde se desvió y por qué.</strong></p><ul>' + dev + '</ul>';
      txt += '<p><strong>Consecuencia.</strong> Con sus mediciones, ω₀ = ' + num(X.w0, 3) + ' rad/s y θ_máx = ' + num(X.th, 1) +
        '°; el peritaje oficial da ω₀ = ' + num(C.w0, 3) + ' rad/s y θ_máx = ' + num(C.th, 1) + '°. Sus respuestas son coherentes con sus datos, pero el informe no describe el disparo real.</p>';
    } else {
      txt += '<p><strong>Dónde se desvió y por qué.</strong> Sus cuatro mediciones coinciden con las marcas del banco: no hay desvío que explicar.</p>';
    }
    var c0 = MOD.calc({ Mv: C.Mv, L: C.L, Mb: C.Mb, mb: C.mb, v: C.v, phi: 0 });
    var cf0 = c0.cosT < -1 ? 'una vuelta completa de la varilla' : num(c0.th, 1) + '°';
    txt += '<p><strong>Lo que pasó.</strong> La bala llegó a ' + num(C.vkmh, 0) + ' km/h, pero torcida: φ = ' + num(C.phi, 0) +
      '° respecto del plano del péndulo. Sólo v_b·cos φ = ' + num(C.v * C.c, 1) + ' m/s hizo girar la varilla; la componente fuera del plano (' +
      num(C.v * Math.sin(rad(C.phi)), 1) + ' m/s) cayó sobre el eje y no produjo torque. El bloque subió hasta θ_máx = ' + num(C.th, 1) + '°.</p>';
    txt += '<p><strong>Dictamen del choque.</strong> El momento angular respecto de O se conservó (ω₀ = ' + num(C.w0, 3) +
      ' rad/s), pero la energía no: ΔEc = ' + num(C.dE, 0) + ' J. La bala se incrustó y esa energía se disipó en deformación y calor. ' +
      'Tampoco se conservó la cantidad de movimiento lineal: el pivote impulsa el sistema.</p>';
    txt += '<p><strong>Contrafáctico.</strong> Con la misma bala a la misma rapidez, un disparo perfectamente alineado (φ = 0) habría dado ' +
      cf0 + ' de subida: el ángulo depende de cuánto de la rapidez se proyecta en el plano.</p>';
    $('veredicto-texto').innerHTML = txt;
    var todoOk = todoBien;
    $('sello-final').hidden = !todoOk;
    $('sello-reabierto').hidden = todoOk;
    $('ficha-estado').textContent = todoOk ? 'Informe firmado · informe aprobado.' : 'Informe firmado · caso reabierto por discrepancia en las mediciones.';
    actualizarFirmar();
    secV.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------------- llenado de la ficha ---------------- */
  function llenarFicha() {
    $('ficha-Mv').textContent = num(C.Mv, 1) + ' kg';
    $('ficha-Mb').textContent = num(C.Mb, 1) + ' kg';
    $('ficha-v').textContent = num(C.vkmh, 0) + ' km/h';
    $('med-mu').textContent = 'M_v = ' + num(C.Mv, 1) + ' kg · M_b = ' + num(C.Mb, 1) + ' kg · el cronógrafo marca km/h y la balanza, gramos.';
    $('gen-exp').textContent = 'generación ' + gen;
  }

  /* ---------------- nuevo expediente ---------------- */
  function nuevoExpediente() {
    gen++; t = 0; jugando = false; iconosPlay();
    C = nuevoCaso((Date.now() ^ (gen * 2654435761)) >>> 0);
    med = { mb: null, L: null, phi: null, th: null };
    intentos = { a: 0, b: 0, c: 0 };
    resuelto = { a: false, b: false, c: false };
    cinta = null; trans = null; herramienta = null; dclActivo = false;
    ['btn-cinta', 'btn-transportador'].forEach(function (id) { $(id).setAttribute('aria-pressed', 'false'); });
    $('her-ayuda').textContent = 'Elija un instrumento y arrástrelo sobre la escena. La balanza está a la derecha: arrastre la munición sobre el platillo.';
    ['med-mb', 'med-L', 'med-phi', 'med-thm'].forEach(function (id) { $(id).textContent = '—'; $(id).style.color = ''; });
    $('bal-lectura').textContent = '— g';
    $('platillo').classList.remove('lleno');
    devolverCartucho();
    $('ficha-estado').textContent = 'Expediente en instrucción · esperando diligencias de medición.';
    $('pep').hidden = true; $('pep-candado').hidden = false;
    ['a', 'b', 'c'].forEach(function (k) {
      var cont = $('pistas-' + k);
      cont.hidden = true; cont.innerHTML = ''; cont.setAttribute('data-n', 0);
      $('fb-' + k).innerHTML = ''; $('in-' + k).value = '';
    });
    $('in-a').disabled = false;
    $('in-b').disabled = true; $('in-c').disabled = true;
    $('sec-veredicto').hidden = true;
    $('sello-final').hidden = true; $('sello-reabierto').hidden = true;
    llenarFicha();
    cfActualizar();
    pintarLecturas(); dibujar(); actualizarFirmar();
  }

  /* ---------------- herramientas ---------------- */
  function elegirHerr(h) {
    herramienta = herramienta === h ? null : h;
    cinta = null; trans = null;
    $('btn-cinta').setAttribute('aria-pressed', herramienta === 'cinta' ? 'true' : 'false');
    $('btn-transportador').setAttribute('aria-pressed', herramienta === 'transportador' ? 'true' : 'false');
    $('btn-sensor').setAttribute('aria-pressed', herramienta === 'sensor' ? 'true' : 'false');
    if (herramienta !== 'sensor') dclActivo = false;
    if (herramienta === 'cinta') $('her-ayuda').textContent = 'Cinta: arrastre desde O (pivote) hasta A (centro del bloque) en el alzado. Al soltar sobre ambos puestos se registra el largo L.';
    else if (herramienta === 'transportador') $('her-ayuda').textContent = 'Transportador: en la PLANTA alinee el brazo con la trayectoria de la bala (mide φ). En el ALZADO alinee con la marca pintada de la subida (aparece al resolver (b)).';
    else if (herramienta === 'sensor') $('her-ayuda').textContent = 'Sensor de fuerzas: haga clic sobre el bloque del alzado. Muestra el DCL del péndulo en el instante que elija con el barril.';
    else $('her-ayuda').textContent = 'Elija un instrumento y arrástrelo sobre la escena. La balanza está a la derecha: arrastre la munición sobre el platillo.';
    dibujar();
  }

  /* ---------------- puntero sobre el lienzo ---------------- */
  function posCv(ev) {
    var r = cv.getBoundingClientRect();
    return { sx: (ev.clientX - r.left) * (W / r.width), sy: (ev.clientY - r.top) * (H / r.height) };
  }
  function toCliente(sx, sy) {
    var r = cv.getBoundingClientRect();
    return { x: r.left + sx * r.width / W, y: r.top + sy * r.height / H };
  }
  function alBajar(ev) {
    var p = posCv(ev), g = geo();
    if (herramienta === 'sensor') {
      ev.preventDefault();
      var sn = state(t), an = rad(sn.th);
      var bc = { x: g.O.x + g.Lp * Math.sin(an), y: g.O.y + g.Lp * Math.cos(an) };
      if (enPanel(p, g.al) && Math.hypot(bc.x - p.sx, bc.y - p.sy) < 46) { dclActivo = !dclActivo; dibujar(); }
      else toast('El sensor debe apuntar al bloque: haga clic sobre él en el alzado.');
      return;
    }
    if (herramienta === 'cinta' && enPanel(p, g.al)) {
      ev.preventDefault();
      cv.setPointerCapture(ev.pointerId);
      var im = imanCerca(g, p);
      cinta = { a: { x: im ? im.x : p.sx, y: im ? im.y : p.sy, id: im ? im.id : null },
                b: { x: im ? im.x : p.sx, y: im ? im.y : p.sy, id: im ? im.id : null } };
      dibujar();
    } else if (herramienta === 'transportador') {
      ev.preventDefault();
      cv.setPointerCapture(ev.pointerId);
      trans = null;                       // cada gesto parte limpio: no se arrastra un ángulo previo
      if (enPanel(p, g.pl)) { trans = { panel: 'pl', ang: lecPl(g, p) }; }
      else if (enPanel(p, g.al)) {
        if (!resuelto.b) { toast('La marca de la subida aparece cuando el informe (b) esté resuelto.'); return; }
        trans = { panel: 'al', ang: lecAl(g, p) };
      } else return;
      dibujar();
    }
  }
  function alMover(ev) {
    var p = posCv(ev), g = geo();
    if (herramienta === 'cinta' && cinta) {
      ev.preventDefault();
      var im = imanCerca(g, p);
      cinta.b = { x: im ? im.x : p.sx, y: im ? im.y : p.sy, id: im ? im.id : null };
      dibujar();
    } else if (herramienta === 'transportador' && trans) {
      ev.preventDefault();
      var v = trans.panel === 'pl' ? lecPl(g, p) : lecAl(g, p);
      var objetivo = transTarget();
      if (Math.abs(v - objetivo) <= 1) v = objetivo;      // el imán engancha a 1° (precisión del instrumento)
      trans.ang = v;
      dibujar();
    }
  }
  function alSubir(ev) {
    var g = geo();
    if (herramienta === 'cinta' && cinta) {
      var p = posCv(ev);
      var im = imanCerca(g, p);
      if (im) { cinta.b = { x: im.x, y: im.y, id: im.id }; }
      soltarCinta(g);
      cinta = null; dibujar();
    } else if (herramienta === 'transportador' && trans) {
      var lec = Math.abs(trans.ang);      // lectura del estudiante (el imán engancha dentro de 1°)
      if (trans.panel === 'pl') {
        if (lec <= 60) { registrar('phi', lec); toast('Diligencia registrada: desalineación φ = ' + num(Math.round(lec), 0) + '° (lectura del transportador).'); }
        else toast('Alinee el brazo con la trayectoria de la bala (la línea de la munición).');
      } else {
        if (lec <= 90) { registrar('th', lec); toast('Cotejo registrado: marca de la subida θ_máx = ' + num(round1(lec), 1) + '° (lectura del transportador).'); }
        else toast('Alinee el brazo con la marca pintada de la subida en el alzado.');
      }
      trans = null;                       // al soltar, el gesto termina: el brazo ya no sigue al puntero
      dibujar();
    }
  }

  /* ---------------- arranque ---------------- */
  function medirLienzo() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(280, cv.clientWidth);
    H = W >= 720 ? Math.round(Math.max(380, Math.min(460, W * 0.4))) : 660;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.height = H + 'px';
    dibujar();
  }

  function init() {
    cv = $('cv'); ctx = cv.getContext('2d');
    cv.style.touchAction = 'none';
    C = nuevoCaso(semilla());
    llenarFicha();
    medirLienzo();

    $('btn-play').addEventListener('click', function () {
      if (t >= C.Tv) t = 0;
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
    initBalanza();

    Array.prototype.forEach.call(document.querySelectorAll('.btn-entregar'), function (b) {
      b.addEventListener('click', function () { entregar(b.getAttribute('data-parte')); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.btn-pista'), function (b) {
      b.addEventListener('click', function () { pista(b.getAttribute('data-parte')); });
    });
    $('cf-phi').addEventListener('input', cfActualizar);
    $('btn-firmar').addEventListener('click', firmar);
    $('btn-reabrir').addEventListener('click', nuevoExpediente);

    window.addEventListener('resize', medirLienzo);
    cfActualizar();
    pintarLecturas();
    actualizarFirmar();
  }

  /* ---------------- hook de QA (solo lectura + coordenadas) ----------------
     Coordenadas en píxeles de CLIENTE (página) para que el QA arrastre con el mouse. */
  window.__caso09 = {
    caso: function () {
      return { seed: C.seed, Mv: C.Mv, L: C.L, Mb: C.Mb, mb_g: C.mb_g, vkmh: C.vkmh, phi: C.phi,
        w0: C.w0, th: C.th, dE: C.dE, Tpf: C.Tpf, Tv: C.Tv, rechazos: C.rechazos };
    },
    esperados: function () { return MOD.esperados(Xm()); },
    dcl: function () { return lastDCL; },
    dclActivo: function () { return dclActivo; },
    bloqueCliente: function () { var sn = state(t), an = rad(sn.th), g = geo(); return toCliente(g.O.x + g.Lp * Math.sin(an), g.O.y + g.Lp * Math.cos(an)); },
    puntoPl: function (d) { var g = geo(), R = 0.5 * g.ep, a = rad(d); return toCliente(g.B.x + R * Math.cos(a), g.B.y - R * Math.sin(a)); },
    puntoAl: function (d) { var g = geo(), R = 0.5 * g.Lp, a = rad(d); return toCliente(g.O.x + R * Math.sin(a), g.O.y + R * Math.cos(a)); },
    med: function () { return { mb: med.mb, L: med.L, phi: med.phi, th: med.th }; },
    resueltos: function () { return { a: resuelto.a, b: resuelto.b, c: resuelto.c }; },
    estado: function () { var st = state(t); return { t: t, Tv: C.Tv, jugando: jugando, fase: st.fase, th: st.th }; },
    herramienta: function () { return herramienta; },
    imanesCliente: function () {
      var g = geo();
      return [{ id: 'O', p: toCliente(g.O.x, g.O.y) }, { id: 'A', p: toCliente(g.A.x, g.A.y) }];
    },
    transportadorCliente: function (panel) {
      var g = geo();
      if (panel === 'pl') { var R = 0.5 * g.ep; return toCliente(g.B.x + R * g.ux, g.B.y + R * g.uy); }
      var R2 = 0.5 * g.Lp, a = rad(C.th);
      return toCliente(g.O.x + R2 * Math.sin(a), g.O.y + R2 * Math.cos(a));
    },
    cartuchoCentro: function () { var r = $('cartucho').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; },
    platilloCentro: function () { var r = $('platillo').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; },
    viaCliente: function (fr) { var r = $('via').getBoundingClientRect(); return { x: r.left + fr * r.width, y: r.top + r.height / 2 }; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
