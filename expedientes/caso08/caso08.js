/* =====================================================================
   EXPEDIENTES · Caso 08 «El péndulo de la torre relojera» — MOTOR (caso08.js)
   Prototipo autocontenido · cero dependencias · español neutro · g = 9,8.

   FÍSICA (determinista: state(t) para cada instante):
   · Péndulo físico RÍGIDO oscilando alrededor del extremo superior (eje de la
     torre). Varilla homogénea de longitud L y masa m —despreciable PERO
     CONTABILIZADA (modelo honesto: declara m en el cartel, no se desprecia)—
     y maza maciza esférica de radio chico r ≪ L tratada como MASA PUNTUAL M
     en la punta (supuesto explicitado en el informe).
   · Momento de inercia respecto del eje superior:
       I = (1/3)·m·L² + M·L²        (varilla homogénea + punto en la punta)
     Verificación de límites:
       m = 0 ⇒ I = M·L²  (péndulo simple, masa puntual)     ✔
       M = 0 ⇒ I = (1/3)·m·L² (varilla física clásica)      ✔
   · Centro de mases del sistema medido desde el eje:
       h_cm = (m·L/2 + M·L) / (m + M)
     (la varilla contribuye a L/2; la maza a L). Límites: m=0 ⇒ h_cm = L ✔
     M=0 ⇒ h_cm = L/2 ✔. Siempre L/2 ≤ h_cm ≤ L.
   · Pequeñas oscilaciones (péndulo físico):
       T = 2·π·√( I / ((m+M)·g·h_cm) )
     Verificación: m = 0 ⇒ T = 2π√(L/g) (péndulo simple) ✔
                   M = 0 ⇒ T = 2π√(2L/(3g)) (varilla física) ✔
   · Energía (amago grande, energía CONSERVADA en el informe): soltado desde
     reposo con ángulo máximo θ_max respecto de la vertical, la caída del centro
     de mases es Δh = h_cm·(1 − cos θ_max) y en el punto más bajo:
       (m+M)·g·Δh = ½·I·ω²  ⇒  ω = √(2·(m+M)·g·Δh / I)
     Rapidez de la MAZA en el punto más bajo: v_maza = ω·L (arco de radio L).
   · Contrafáctico c2 (prevención del relojero): maza colgada A MEDIA VARILLA
     (M puntual en L/2; la varilla sigue de largo L y masa m):
       I′ = (1/3)·m·L² + M·(L/2)²
       h′_cm = (m·L/2 + M·L/2)/(m+M) = L/2
       T′ = 2π√( I′ / ((m+M)·g·h′_cm) )
     Verificación T′ < T siempre: (con M=0 T′=T: sin maza el cambio no existe;
     con M>0 la razón T′/T = √( (m/3+M/4)(m/2+M) / ((m/3+M)(m+M)/2)·2 ) < 1 —
     contrapeso al eje = oscilación más rápida: la relojería clásica).
   · Amortiguamiento leve SOLO VISUAL (λ pequeño en state(t)): la ida y vuelta
     decae apenas para que se lea el armario roto. La física del INFORME invoca
     energía CONSERVADA: Δh y v_maza se calculan sin amortiguamiento. (Nota
     explícita para no crear ambigüedad.)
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
  function deg(x) { return x * 180 / Math.PI; }
  function $(id) { return document.getElementById(id); }

  /* ---------------- generación del caso ---------------- */
  function generarCaso(seed) {
    var r = rng(seed);
    var L = rango(r, 1.2, 2.2, 0.1);      // m · largo del péndulo (eje → centro de la maza)
    var M = rango(r, 8, 20, 1);           // kg · masa de la maza (cartel)
    var m = rango(r, 1, 4, 0.5);          // kg · masa de la varilla (cartel; contabilizada)
    var th = rango(r, 18, 34, 2);         // grados · ángulo máximo del amago
    var caja = rango(r, 35, 75, 5);       // kg · masa del armario roto (TRAMPA: no entra)
    var hc = (m * L / 2 + M * L) / (m + M);          // centro de mases ponderado desde el eje
    var I = (1 / 3) * m * L * L + M * L * L;         // I respecto del eje superior
    var Tp = 2 * Math.PI * Math.sqrt(I / ((m + M) * G * hc));   // periodo de pequeñas oscilaciones
    var dh = hc * (1 - Math.cos(rad(th)));           // caída del centro de mases en el amago
    var w = Math.sqrt(2 * (m + M) * G * dh / I);     // ω en el punto más bajo
    var v = w * L;                                   // rapidez de la maza = ω·L
    var Ip = (1 / 3) * m * L * L + M * (L / 2) * (L / 2);   // c2: maza a L/2
    var hcp = L / 2;                                 // c2: sistema simétrico ⇒ h′ = L/2
    var Tp2 = 2 * Math.PI * Math.sqrt(Ip / ((m + M) * G * hcp)); // T′ < T siempre
    return {
      seed: seed, L: L, M: M, m: m, th: th, caja: caja,
      hc: hc, I: I, T: Tp, dh: dh, w: w, v: v, Ip: Ip, T2: Tp2,
      lam: 0.06,                                       // amortiguamiento leve SOLO visual
      Tv: Tp * 4.2 + 0.5                               // duración del barril (unas idas y vueltas)
    };
  }

  /* ---------------- estado determinista state(t) ----------------
     θ(t) = θ_max·e^(−λt)·cos(ω_0 t)  (λ leve: solo visual)
     t = 0: amago máximo en reposo · primer cruce θ = 0 (t ≈ T/4): punto más
     bajo = impacto contra el armario · ida y vuelta amortiguada. */
  function state(C, t) {
    if (t < 0) t = 0;
    var w0 = 2 * Math.PI / C.T;
    var e = Math.exp(-C.lam * t);
    var th = C.th * e * Math.cos(w0 * t);              // grados (positivo = lado del amago)
    var om = -C.th * e * (C.lam * Math.cos(w0 * t) + w0 * Math.sin(w0 * t)) * Math.PI / 180; // °/s
    var fase;
    if (t < 0.30) fase = 'amago';
    else if (Math.abs(th) < 1.5) fase = 'impacto';
    else if (th > 0) fase = om < 0 ? 'bajada' : 'subida-amago';
    else fase = om > 0 ? 'subida-lejana' : 'bajada-lejana';
    return { fase: fase, th: th, om: om };
  }

  /* ---------------- DOM / estado de juego ---------------- */
  var cv, ctx, W = 0, H = 0, dpr = 1;
  var C = null, gen = 1;
  var t = 0, jugando = false, velo = 1, raf = 0, ultimo = 0;
  var herramienta = null, cinta = null, trans = null, dclActivo = false;
  var med = { R: null, th: null, d: null };   // R = L · th = θ_max · d = h_cm
  var intentos = { a: 0, b: 0, c: 0 }, resuelto = { a: false, b: false, c: false };

  function pendXY(thDeg) {                             // centro de la maza para un ángulo dado
    var a = rad(thDeg);
    return { x: C.L * Math.sin(a), y: -C.L * Math.cos(a) };
  }
  function imanes() {
    var A = pendXY(C.th);                              // borde del amago (amago máximo)
    var cx = C.hc * Math.sin(rad(C.th)), cy = -C.hc * Math.cos(rad(C.th));   // centro de mases
    var nx = -Math.cos(rad(C.th)), ny = -Math.sin(rad(C.th));  // normal al péndulo (lado libre)
    var D = 0.55;                                      // desplazamiento de la regleta pintada
    return [
      { id: 'O', etiqueta: 'O · eje de oscilación', x: 0, y: 0 },
      { id: 'A', etiqueta: 'A · centro de la maza en el amago', x: A.x, y: A.y },
      { id: 'P1', etiqueta: 'P₁ · marca pintada (eje)', x: 0 + D * nx, y: 0 + D * ny },
      { id: 'P2', etiqueta: 'P₂ · marca pintada (h_cm)', x: cx + D * nx, y: cy + D * ny }
    ];
  }

  /* ============ mundo → píxeles ============ */
  var escala = 1, ox = 0, oy = 0;
  function medirMundo() {
    var x0 = -C.L * 1.55, x1 = C.L * 1.55, y0 = -C.L * 1.45, y1 = 1.1;
    var hh = Math.max(300, H - 26), pad = 12;
    escala = Math.min((W - 2 * pad) / (x1 - x0), (hh - 2 * pad) / (y1 - y0));
    if (!(escala > 0) || !isFinite(escala)) escala = 1;
    ox = pad - x0 * escala;
    oy = pad + (y1 * escala);
  }
  function px(p) { return { x: ox + p.x * escala, y: oy - p.y * escala }; }
  function mundoDe(sx, sy) { return { x: (sx - ox) / escala, y: (oy - sy) / escala }; }

  /* ============ dibujo ============ */
  function rect(x, y, w2, h2, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w2, h2); }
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

    /* plaza nocturna: suelo y lejanía */
    var suelo = px({ x: 0, y: -C.L * 1.32 });
    rect(0, suelo.y, W, H - suelo.y, '#141b30');
    linea(0, suelo.y, W, suelo.y, '#3a4b73', 3);
    /* casas de la plaza en silueta */
    for (var i = -3; i <= 3; i++) {
      var pc = px({ x: i * C.L * 0.7, y: -C.L * 1.32 });
      rect(pc.x - 18, pc.y - 26 - (i % 2 === 0 ? 10 : 0), 36, 26 + (i % 2 === 0 ? 10 : 0), 'rgba(20,27,48,.85)');
    }

    /* torre de madera (alzado) */
    var baseW = C.L * 1.15, topW = C.L * 0.62;
    var tO = px({ x: -baseW / 2, y: -C.L * 1.32 }), tB = px({ x: baseW / 2, y: -C.L * 1.32 });
    var tT1 = px({ x: -topW / 2, y: C.L * 0.55 }), tT2 = px({ x: topW / 2, y: C.L * 0.55 });
    ctx.fillStyle = '#3d2c22';
    ctx.beginPath(); ctx.moveTo(tO.x, tO.y); ctx.lineTo(tB.x, tB.y); ctx.lineTo(tT2.x, tT2.y); ctx.lineTo(tT1.x, tT1.y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5d4531'; ctx.lineWidth = 2; ctx.stroke();
    for (var k = 1; k < 5; k++) {
      var yy = -C.L * 1.32 + (0.55 + 1.32) * C.L * (k / 5);
      var pA2 = px({ x: -baseW / 2 + (topW * 0) * 0, y: yy }), pB2 = px({ x: baseW / 2, y: yy });
      var f = k / 5;
      var xL = (-baseW / 2) * (1 - f) + (-topW / 2) * f, xR = (baseW / 2) * (1 - f) + (topW / 2) * f;
      var pL = px({ x: xL, y: yy }), pR = px({ x: xR, y: yy });
      linea(pL.x, pL.y, pR.x, pR.y, 'rgba(93,69,49,.6)', 1);
    }

    /* esfera del reloj (agujas fijas rotas en la caída) */
    var pe = px({ x: 0, y: C.L * 0.32 });
    ctx.fillStyle = '#d8cfae';
    ctx.beginPath(); ctx.arc(pe.x, pe.y, 22, 0, 7); ctx.fill();
    ctx.strokeStyle = '#5d4531'; ctx.lineWidth = 3; ctx.stroke();
    linea(pe.x, pe.y, pe.x + 4, pe.y - 15, '#22160f', 2);      // aguja rota
    linea(pe.x, pe.y, pe.x + 13, pe.y + 5, '#22160f', 2);      // aguja rota
    texto('esfera · agujas fijas', pe.x + 28, pe.y - 4, 'rgba(230,236,255,.45)', 9);

    /* eje superior + soporte aflojado */
    var pO = px({ x: 0, y: 0 });
    ctx.fillStyle = '#8d8f99';
    ctx.beginPath(); ctx.arc(pO.x, pO.y, 5, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,125,125,.8)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(pO.x - 10, pO.y - 9); ctx.lineTo(pO.x + 2, pO.y - 15); ctx.stroke();
    texto('soporte aflojado', pO.x + 14, pO.y - 12, 'rgba(255,125,125,.8)', 9);

    dibujarArmario();
    dibujarPendulo(st);
    dibujarMarcas(st);
    dibujarImanes();
    if (dclActivo || herramienta === 'sensor') dibujarDCL(st);
    dibujarPanel(st);
  }

  function dibujarArmario() {
    /* armario de madera roto al fondo; su cubierta queda en el punto más bajo */
    var pc = px({ x: 0, y: -C.L });                       // punto más bajo del centro de la maza
    ctx.fillStyle = '#4a3524';
    ctx.beginPath();
    ctx.moveTo(pc.x - 58, pc.y + 34);
    ctx.lineTo(pc.x - 58, pc.y + 4);
    ctx.lineTo(pc.x - 30, pc.y - 2);
    ctx.lineTo(pc.x - 6, pc.y + 6);
    ctx.lineTo(pc.x + 12, pc.y - 4);                       // cubierta rajada
    ctx.lineTo(pc.x + 40, pc.y + 4);
    ctx.lineTo(pc.x + 58, pc.y + 2);
    ctx.lineTo(pc.x + 58, pc.y + 34);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6b4d33'; ctx.lineWidth = 2; ctx.stroke();
    /* esquirlas */
    linea(pc.x + 22, pc.y - 8, pc.x + 34, pc.y - 14, '#6b4d33', 2);
    linea(pc.x - 18, pc.y - 4, pc.x - 28, pc.y - 11, '#6b4d33', 2);
    texto('armario de madera · roto por la maza', pc.x + 62, pc.y + 22, 'rgba(255,212,137,.55)', 9);
  }

  function dibujarPendulo(st) {
    var a = rad(st.th);
    var pO = px({ x: 0, y: 0 });
    var pm = px(pendXY(st.th));
    /* varilla */
    linea(pO.x, pO.y, pm.x, pm.y, '#c9d3f2', 3);
    /* maza (esfera maciza, marcada con pintura) */
    var rr = Math.max(7, 0.16 * C.L * escala);
    ctx.fillStyle = '#9fb4d8';
    ctx.beginPath(); ctx.arc(pm.x, pm.y, rr, 0, 7); ctx.fill();
    ctx.strokeStyle = '#0a0f1e'; ctx.lineWidth = 1.5; ctx.stroke();
    /* arranque de la rodadura de la maza (evidencia) */
    var sueloMaza = px({ x: 0, y: -C.L });
    ctx.setLineDash([3, 4]);
    linea(sueloMaza.x - 30, sueloMaza.y - 3, pm.x, pm.y + rr * 0.4, 'rgba(255,212,137,.5)', 1.5);
    ctx.setLineDash([]);
    texto('arranque de la rodadura', sueloMaza.x - 34, sueloMaza.y + 8, 'rgba(255,212,137,.45)', 8);
  }

  function dibujarMarcas(st) {
    /* marcas pintadas del relojero: regleta h_cm sobre la varilla (desplazada para medir) */
    var ims = imanes(), p1 = px(ims[2]), p2 = px(ims[3]);
    var ca = Math.cos(rad(st.th)), sa = Math.sin(rad(st.th));
    var pO = px({ x: 0, y: 0 }), cm = px({ x: C.hc * sa, y: -C.hc * ca });
    /* pintura blanca sobre la varilla */
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(pO.x + 2 * ca, pO.y + 2 * sa); ctx.lineTo(cm.x, cm.y); ctx.stroke();
    ctx.restore();
    /* regleta de medición (P₁→P₂) paralela a la varilla */
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = '#ffd489'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    ctx.setLineDash([]);
    texto('h_cm pintado (P₁→P₂) · sin esto no hay periodo', (p1.x + p2.x) / 2 + 8, (p1.y + p2.y) / 2 - 8, 'rgba(255,212,137,.65)', 9);
  }

  function dibujarImanes() {
    imanes().forEach(function (M2) {
      var p = px(M2);
      ctx.strokeStyle = '#57e0c8'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(p.x - 5, p.y); ctx.lineTo(p.x + 5, p.y);
      ctx.moveTo(p.x, p.y - 5); ctx.lineTo(p.x, p.y + 5); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, 7); ctx.stroke();
      texto(M2.id, p.x + 8, p.y + 9, '#57e0c8', 11);
    });
  }

  function dibujarDCL(st) {
    /* DCL de la maza en el instante t. Pantalla: el eje queda ARRIBA de la maza.
       Escala: peso M·g = 30 px; tensión T = M·(g·cos θ + v²/L); tangencial M·g·sen θ.
       Sentidos: peso ↓ · tensión HACIA el eje (↑) · restauradora hacia la vertical. */
    var pm = px(pendXY(st.th));
    var a = rad(st.th), mg = C.M * G;
    var v = C.L * rad(st.om);                              // rapidez de la maza, v = L·ω (m/s)
    var T = C.M * (G * Math.cos(a) + v * v / C.L);         // tensión (N)
    var k = 30 / mg;                                       // px por newton
    flecha(pm.x, pm.y, pm.x, pm.y + 30, '#ff7d7d', 'M·g = ' + sig(mg) + ' N');
    flecha(pm.x, pm.y, pm.x - k * T * Math.sin(a), pm.y - k * T * Math.cos(a), '#7ddcff', 'T = ' + sig(T) + ' N (hacia el eje)');
    var tang = mg * Math.sin(a);                           // restauradora tangencial (N)
    if (Math.abs(deg(a)) > 1) {
      // dirección tangencial hacia la vertical: (−cos θ, +sen θ) en pantalla, largo ∝ M·g·sen θ
      flecha(pm.x, pm.y, pm.x - k * tang * Math.cos(a), pm.y + k * tang * Math.sin(a), '#ffd489', 'restauradora M·g·sen θ = ' + sig(tang) + ' N');
    }
    texto('DCL · peso ↓ · tensión hacia el eje · restauradora hacia la vertical · el armario NO empuja', 12, 20, 'rgba(255,210,137,.85)', 9);
  }

  /* ---- panel del alzado del péndulo: transportador ---- */
  function panelCorte() {
    var w2 = Math.min(330, W * 0.46), h2 = 168;
    return { x: W - w2 - 12, y: H - h2 - 12, w: w2, h: h2 };
  }
  function geomCorte() {
    var P = panelCorte(), Lp = P.w - 66;
    var V = { x: P.x + 30, y: P.y + 34 };               // vértice = eje superior (giro del péndulo)
    var aObj = Math.PI / 2 - rad(C.th);                 // ángulo de pantalla del brazo (mira 90−θ)
    var V2 = { x: V.x + Lp * Math.cos(aObj), y: V.y + Lp * Math.sin(aObj) };   // brazo = varilla al amago
    var Vv = { x: V.x, y: V.y + Lp };                    // vertical (referencia)
    return { P: P, V: V, H2: V2, Vv: Vv, L: Lp, obj: aObj };
  }

  function dibujarPanel(st) {
    var g = geomCorte(), P = g.P;
    ctx.fillStyle = 'rgba(10,15,30,.92)'; ctx.fillRect(P.x, P.y, P.w, P.h);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(230,236,255,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(P.x, P.y, P.w, P.h); ctx.setLineDash([]);
    texto('ALZADO · AMAGO MÁXIMO (ángulo θ_max)', P.x + 8, P.y + 12, 'rgba(230,236,255,.65)', 10);
    /* vertical (referencia) y varilla al amago */
    ctx.setLineDash([4, 4]); linea(g.V.x, g.V.y, g.Vv.x, g.Vv.y, '#8b93ad', 2); ctx.setLineDash([]);
    linea(g.V.x, g.V.y, g.H2.x, g.H2.y, '#c9d3f2', 3);
    ctx.fillStyle = '#9fb4d8';
    ctx.beginPath(); ctx.arc(g.H2.x, g.H2.y, 7, 0, 7); ctx.fill();
    /* arco del transportador: desde la vertical hasta el brazo */
    ctx.strokeStyle = '#ffd489'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(g.V.x, g.V.y, 34, Math.PI / 2, g.obj, true); ctx.stroke();
    texto('θ_max = ' + num(C.th, 0) + '°', g.V.x + 42, g.V.y + 26, '#ffd489', 11);
    texto('vertical', g.Vv.x + 6, g.Vv.y - 6, 'rgba(230,236,255,.5)', 9);
    texto('varilla al amago', g.H2.x + 10, g.H2.y, 'rgba(230,236,255,.5)', 9);
    if (trans) {
      var ba = trans.brazo;
      linea(g.V.x, g.V.y, g.V.x + 40 * Math.cos(ba), g.V.y + 40 * Math.sin(ba), '#ffd489', 2);
    }
  }

  /* ---------------- barril de tiempo ---------------- */
  function faseTexto(st) {
    return st.fase === 'amago' ? 'amago máximo · el soporte cedió'
      : st.fase === 'impacto' ? 'punto más bajo · la maza rasga la cubierta del armario'
      : (st.fase === 'bajada' || st.fase === 'bajada-lejana') ? 'descenso con aceleración angular'
      : 'retorno ascendente con desaceleración';
  }
  function pintarLecturas() {
    var st = state(C, t);
    $('lect-t').textContent = 't = ' + num(t, 2) + ' s';
    $('lect-th').textContent = 'θ = ' + num(st.th, 1) + '°';
    $('lect-fase').textContent = faseTexto(st);
    var fr = Math.max(0, Math.min(1, t / C.Tv));
    $('tapo').style.left = (fr * 100) + '%';
    $('via-lleno').style.width = (fr * 100) + '%';
    $('marca-critica').style.left = ((C.T / 4) / C.Tv * 100) + '%';
    var via = $('via');
    via.setAttribute('aria-valuemax', num(C.Tv, 1));
    via.setAttribute('aria-valuenow', num(t, 2));
    $('slowmo').hidden = !((jugando && Math.abs(st.th) < 2.5) || velo < 1);
  }
  function tic(ts) {
    if (!jugando) return;
    if (!ultimo) ultimo = ts;
    var dt = Math.min(0.05, (ts - ultimo) / 1000); ultimo = ts;
    var slow = Math.abs(state(C, t).th) < 2.5 ? 0.22 : 1;   // cámara lenta en el impacto
    t = Math.min(C.Tv, t + dt * velo * slow);
    if (t >= C.Tv) { jugando = false; iconosPlay(); }
    pintarLecturas(); dibujar(); raf = requestAnimationFrame(tic);
  }
  function iconosPlay() { $('ico-play').hidden = jugando; $('ico-pausa').hidden = !jugando; }
  function setT(nuevo) { t = Math.max(0, Math.min(C.Tv, nuevo)); pintarLecturas(); dibujar(); }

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
    if (ids === 'A-O') { registrar('R', Math.round(md * 10) / 10); toast('Diligencia registrada: largo L del péndulo = ' + num(Math.round(md * 10) / 10, 1) + ' m.'); }
    else if (ids === 'P1-P2') { registrar('d', Math.round(md * 10) / 10); toast('Diligencia registrada: distancia pintada h_cm = ' + num(Math.round(md * 10) / 10, 1) + ' m.'); }
    else toast('Medición libre (' + num(md, 1) + ' m) · sirve O→A (largo L) o P₁→P₂ (h_cm pintado).');
  }

  /* ---------------- informe pericial ---------------- */
  function liberarInforme() {
    $('pep-candado').hidden = true; $('pep').hidden = false;
    $('p-M').textContent = num(C.M, 0) + ' kg';
    $('p-mv').textContent = num(C.m, 1) + ' kg';
    $('p-caja').textContent = num(C.caja, 0) + ' kg';
    $('p-L').textContent = num(med.R, 1) + ' m';
    $('p-th').textContent = num(med.th, 1) + '°';
    $('p-hc').textContent = num(med.d, 1) + ' m';
  }
  function parseNum(s) {
    if (s == null) return NaN;
    return parseFloat(String(s).trim().replace(',', '.'));
  }
  function esperados() {
    var Lm = med.R, hm = med.d, tm = rad(med.th);
    var I = (1 / 3) * C.m * Lm * Lm + C.M * Lm * Lm;
    var T = 2 * Math.PI * Math.sqrt(I / ((C.m + C.M) * G * hm));
    var dh = hm * (1 - Math.cos(tm));
    var v = Lm * Math.sqrt(2 * (C.m + C.M) * G * dh / I);
    var Ip = (1 / 3) * C.m * Lm * Lm + C.M * (Lm / 2) * (Lm / 2);
    var T2 = 2 * Math.PI * Math.sqrt(Ip / ((C.m + C.M) * G * (Lm / 2)));
    return { a: I, b: T, c1: v, c2: T2 };
  }
  function erroresDe(parte, E) {
    var Lm = med.R, hm = med.d, tm = rad(med.th), m = C.m, M = C.M;
    if (parte === 'a') return [
      { v: M * Lm * Lm, txt: 'Olvidaste la varilla: I = M·L² solo deja la maza puntual. La varilla homogénea cuelga de su extremo y aporta (1/3)·m·L²: I = ' + sig(E.a) + ' kg·m².' },
      { v: (1 / 3) * M * Lm * Lm, txt: 'Usaste (1/3)·M·L² para la MAZA: esa fórmula corresponde a una VARILLA que gira por su extremo. La maza (r ≪ L) es masa puntual en la punta y aporta M·L².' },
      { v: (1 / 3) * (m + M) * Lm * Lm, txt: 'Trataste todo el sistema como una varilla homogénea: la masa de la maza está CONCENTRADA en la punta, no repartida: va M·L², no (1/3)·M·L².' },
      { v: (1 / 3) * m * Lm * Lm + M * (Lm / 2) * (Lm / 2), txt: 'Ese es el I′ del contrafáctico de (c2): aquí la maza está en la PUNTA (distancia L del eje), no a media varilla.' },
      { v: (1 / 12) * m * Lm * Lm + M * Lm * Lm, txt: 'Olvidaste el teorema de Steiner: (1/12)·m·L² es el momento de inercia de la varilla respecto de su CENTRO. Para el eje en el extremo hay que sumar m·(L/2)²: I_varilla = (1/12)·m·L² + m·(L/2)² = (1/3)·m·L². Sin ese término el I sale demasiado chico.' }
    ];
    if (parte === 'b') return [
      { v: 2 * Math.PI * Math.sqrt(I_tot(m, M, Lm) / ((m + M) * G * Lm)), txt: 'Pusiste h_cm = L: el centro de mases del CONJUNTO es ponderado (la varilla pesa a L/2 y la maza a L): h_cm = (m·L/2 + M·L)/(m+M) = ' + num(hm, 1) + ' m.' },
      { v: 2 * Math.PI * Math.sqrt(Lm / G), txt: 'Trataste el péndulo como SIMPLE colgado de la maza (T = 2π√(L/g)): aquí el sistema es un PÉNDULO FÍSICO: entra el momento de inercia compuesto de varilla + maza girando juntas.' },
      { v: 1 / E.b, txt: 'Esa es la FRECUENCIA f = 1/T. El informe pide el PERIODO T: el tiempo de una oscilación completa.' },
      { v: Math.sqrt(I_tot(m, M, Lm) / ((m + M) * G * hm)), txt: 'Te faltó el 2π del periodo: T = 2π·√(I / ((m+M)·g·h_cm)), no solo la raíz.' },
      { v: 2 * Math.PI * Math.sqrt(M * Lm * Lm / ((m + M) * G * hm)), txt: 'El I del periodo es el COMPUESTO varilla + maza: I = (1/3)·m·L² + M·L² = ' + sig(E.a) + ' kg·m² — su I dejó fuera a la varilla.' }
    ];
    if (parte === 'c1') return [
      { v: Math.sqrt(2 * (m + M) * G * hm * (1 - Math.cos(tm)) / I_tot(m, M, Lm)), txt: 'Esa es la rapidez ANGULAR ω. La rapidez de la maza es la del arco de radio L: v = ω·L.' },
      { v: Math.sqrt(2 * G * hm * (1 - Math.cos(tm))), txt: 'Caída libre puntual: (m+M)·g·Δh = ½·(m+M)·v² ignora que la energía se reparte girando TODO el cuerpo rígido. Va (m+M)·g·Δh = ½·I·ω² y luego v = ω·L.' },
      { v: Math.sqrt(2 * (m + M) * G * hm * (1 - Math.cos(tm)) / I_tot(m, M, Lm)) * hm, txt: 'Multiplicaste ω por h_cm: la maza gira a distancia L del eje, su rapidez es v = ω·L.' },
      { v: Lm * Math.sqrt(2 * (m + M) * G * hm * Math.cos(tm) / I_tot(m, M, Lm)), txt: 'La caída del centro de mases es Δh = h_cm·(1 − cos θ_max); pusiste h_cm·cos θ (eso es la ALTURA restante, no la caída).' }
    ];
    var Ip = (1 / 3) * m * Lm * Lm + M * (Lm / 2) * (Lm / 2);
    return [
      { v: 2 * Math.PI * Math.sqrt(I_tot(m, M, Lm) / ((m + M) * G * Lm / 2)), txt: 'Olvidaste recalcular el momento de inercia: al colgar la maza a media varilla su contribución pasa a M·(L/2)²: I′ = (1/3)·m·L² + M·(L/2)² = ' + sig(Ip) + ' kg·m².' },
      { v: 2 * Math.PI * Math.sqrt(Ip / ((m + M) * G * hm)), txt: 'Recalculaste I′ pero dejaste el centro de mases viejo: con la maza a L/2 el sistema queda simétrico y h′_cm = (m·L/2 + M·L/2)/(m+M) = L/2.' },
      { v: 2 * Math.PI * Math.sqrt(Lm / (2 * G)), txt: 'T′ no es el de un péndulo simple a L/2 (2π√(L/2g)): el sistema sigue siendo un péndulo físico compuesto con su I′.' },
      { v: 2 * Math.PI * Math.sqrt(((1 / 3) * m * (Lm / 2) * (Lm / 2) + M * (Lm / 2) * (Lm / 2)) / ((m + M) * G * (Lm / 4))), txt: 'Acortaste también la VARILLA: el contrafáctico mueve SOLO la maza a L/2. La varilla sigue de largo L —su masa sigue aportando a L/2 y su I sigue (1/3)·m·L².' }
    ];
  }
  function I_tot(m, M, L) { return (1 / 3) * m * L * L + M * L * L; }
  function correcto(parte) {
    var E = esperados();
    var campos = parte === 'c' ? [['in-c1', 'c1'], ['in-c2', 'c2']] : [['in-' + parte, parte]];
    return campos.every(function (cf) {
      var val = parseNum($(cf[0]).value);
      return isFinite(val) && Math.abs(val - E[cf[1]]) <= 0.02 * Math.abs(E[cf[1]]);
    });
  }
  function pistasDe(parte, E) {
    var Lm = num(med.R, 1), hm = num(med.d, 1), thm = num(med.th, 1), MS = num(C.M, 0), mS = num(C.m, 1);
    if (parte === 'a') return [
      'Modelo: péndulo físico rígido que gira torno al eje superior de la torre. Piezas: varilla homogénea (m = ' + mS + ', largo L = ' + Lm + ' m) y maza puntual M = ' + MS + ' kg en la punta (r ≪ L).',
      'Ecuación: los momentos de inercia respecto del mismo eje se SUMAN. Varilla homogénea por su extremo: (1/3)·m·L². Masa puntual a distancia L: M·L².',
      'Despeje: I = (1/3)·m·L² + M·L². Verificación de límites: m = 0 devuelve M·L² (péndulo simple) y M = 0 devuelve (1/3)·m·L² (varilla física).',
      'Con L = ' + Lm + ' m: I = (1/3)·' + mS + '·' + Lm + '² + ' + MS + '·' + Lm + '² = ' + sig(E.a) + ' kg·m².'
    ];
    if (parte === 'b') return [
      'Modelo: péndulo físico en pequeñas oscilaciones. Su periodo depende del momento de inercia I del sistema y de la ubicación h_cm de su centro de mases, que NO es el largo L de la varilla.',
      'Ecuación: T = 2π·√(I / ((m+M)·g·h_cm)), con I el COMPUESTO de la parte (a) y h_cm el centro de mases PONDERADO pintado por el relojero.',
      'Cuidado con la trampa clásica: h_cm ≠ L — la varilla pesa a L/2. Su medición pintada es h_cm = ' + hm + ' m (chequeo: ' + hm + ' cae entre L/2 = ' + num(med.R / 2, 1) + ' y L = ' + Lm + ' m ' + OK_ICO + ').',
      'Con I = ' + sig(E.a) + ' kg·m² y h_cm = ' + hm + ' m: T = 2π·√(' + sig(E.a) + ' / ((' + mS + '+' + MS + ')·9,8·' + hm + ')) = ' + sig(E.b) + ' s.'
    ];
    return [
      'Modelo: el amago se suelta desde reposo con θ_max = ' + thm + ' y la maza rasga el armario en el PUNTO MÁS BAJO. Para (i): energía CONSERVADA del sistema entero (la amortiguación de la animación es solo visual). Para (ii): maza recolocada a L/2, varilla intacta.',
      '(i) Caída del centro de mases: Δh = h_cm·(1 − cos θ_max) = ' + hm + '·(1 − cos ' + thm + '°) = ' + sig(Cv(med.d, med.th)) + ' m. Energía: (m+M)·g·Δh = ½·I·ω². La maza va a v = ω·L.',
      '(ii) Recoloque solo la Maza: I′ = (1/3)·m·L² + M·(L/2)² y el sistema queda simétrico: h′_cm = L/2 = ' + num(med.R / 2, 1) + ' m. Luego T′ = 2π·√(I′ / ((m+M)·g·h′_cm)).',
      '(i) v = ω·L = ' + sig(E.c1) + ' m/s. (ii) T′ = ' + sig(E.c2) + ' s — compruebe: T′ < T (' + sig(E.c2) + ' < ' + sig(E.b) + '): contrapeso al eje, oscilación más rápida, relojería clásica.'
    ];
  }
  function Cv(hm, thm) { return hm * (1 - Math.cos(rad(thm))); }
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
        ? ' ' + OK_ICO + ' (i) v_maza ' + num(E.c1, 3) + ' m/s · (ii) T′ ' + num(E.c2, 3) + ' s'
        : ' ' + OK_ICO + ' ' + num(E[parte], 3) + (parte === 'a' ? ' kg·m²' : ' s') + ' · correcto al intento ' + intentos[parte];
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
    if (pillado) fb.innerHTML = '<strong>Casi… pero no.</strong> ' + pillado.txt;
    else if (intentos[parte] >= 2) fb.innerHTML = '<strong>No cierra con la física.</strong> ' + pistasDe(parte, E).slice(-1)[0];
    else fb.innerHTML = '<strong>Ese número no se sostiene.</strong> Revise las pistas (botón «Pista») y las diligencias que usted midió.';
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
    var filas = [
      ['Largo L del péndulo', med.R, C.L, ' m', 'L entra al cuadrado en I y en h_cm: el error se propaga a (a) I, a (b) T y a (c) v y T′.'],
      ['Ángulo máximo θ_max', med.th, C.th, '°', 'θ_max solo entra en la caída Δh y en ω: el error cae en (c)(i) v, no en I ni en T (pequeñas oscilaciones).'],
      ['Distancia pintada h_cm', med.d, C.hc, ' m', 'h_cm está en el denominador de T y en Δh: el error afecta a (b) T y a (c)(i) v.']
    ];
    var todoBien = true, txt = '<p><strong>Cotejo con las marcas pintadas del relojero.</strong> Sus diligencias frente a la medición oficial de la escena:</p><ul>';
    filas.forEach(function (f) {
      var desv = Math.abs(f[1] - f[2]) / f[2];
      var bien = desv <= 0.05;
      if (!bien) todoBien = false;
      txt += '<li>' + f[0] + ': usted ' + num(f[1], 1) + f[3] + ' · oficial ' + num(f[2], 1) + f[3] +
        ' — <strong>' + (bien ? 'coincide' : 'discrepa') + '</strong> (' + num(desv * 100, 1) + ' %)' + (bien ? '' : '. <em>Dónde se equivocó:</em> ' + f[4]) + '</li>';
    });
    txt += '</ul>';
    txt += '<p><strong>Lo que pasó.</strong> El soporte cedió y el péndulo se soltó con θ_max = ' + num(C.th, 0) +
      '° respecto de la vertical (muy por encima del ángulo normal de servicio). El centro de mases del conjunto cayó Δh = ' + num(C.dh, 2) +
      ' m y, en el punto más bajo, la energía (m+M)·g·Δh = ½·I·ω² le dio a la maza una rapidez de ' + num(C.v, 2) +
      ' m/s —v = ω·L— con la que rasgó la cubierta del armario de madera. El armario roto pesa ' + num(C.caja, 0) +
      ' kg… y esa masa <strong>no entró en ningún paso del informe</strong>: era mueble, no oscilante.</p>';
    txt += '<p><strong>Veredicto.</strong> Péndulo físico (varilla de ' + num(C.m, 1) + ' kg contabilizada + maza de ' + num(C.M, 0) +
      ' kg): I = (1/3)·m·L² + M·L², centro de mases ponderado h_cm = ' + num(C.hc, 2) +
      ' m (ni L ni L/2: el peso de cada pieza manda). De haber colgado el relojero la maza a media varilla esa misma noche –el arma del contrafáctico–, ' +
      'el nuevo periodo habría sido T′ = ' + num(C.T2, 2) + ' s frente a los T = ' + num(C.T, 2) +
      ' s del diseño original: <strong>T′ < T, contrapeso al eje, oscilación más rápida</strong>, la relojería clásica; ' +
      'y la maza habría golpeado más suave y más seguido. La refacción del soporte y la relocalización de la maza cierran el expediente.</p>';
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
    actualizarCtf();
    med = { R: null, th: null, d: null };
    intentos = { a: 0, b: 0, c: 0 };
    resuelto = { a: false, b: false, c: false };
    cinta = null; trans = null; dclActivo = false; herramienta = null;
    ['btn-cinta', 'btn-transportador', 'btn-sensor'].forEach(function (id) { $(id).setAttribute('aria-pressed', 'false'); });
    ['med-R', 'med-th', 'med-d'].forEach(function (id) { $(id).textContent = ' — '; $(id).style.color = ''; });
    $('med-mu').textContent = ' — ';
    $('ficha-M').textContent = num(C.M, 0) + ' kg';
    $('ficha-mv').textContent = num(C.m, 1) + ' kg';
    $('ficha-caja').textContent = num(C.caja, 0) + ' kg';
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
    else if (herramienta === 'transportador') { trans = { brazo: Math.PI / 2 }; dibujar(); $('her-ayuda').textContent = 'Transportador: en el panel del alzado, arrastre el brazo amarillo hasta la varilla del amago (a θ_max de la vertical). El imán lo engancha al acercarse.'; }
    else if (herramienta === 'sensor') { $('her-ayuda').textContent = 'Sensor: haga clic sobre la maza para ver su DCL en el instante elegido con el barril.'; }
    else $('her-ayuda').textContent = 'Elige un instrumento y arrástralo sobre el alzado. Los imanes lo enganchan a los puestos topográficos.';
  }
  function posEnCanvas(ev) {
    var r = cv.getBoundingClientRect();
    var cx = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
    var cy = (ev.touches ? ev.touches[0].clientY : ev.clientY) - r.top;
    return { sx: cx * (W / r.width), sy: cy * (H / r.height) };
  }
  function degAngle(g, p) {
    return Math.atan2(p.sy - g.V.y, p.sx - g.V.x);   // ángulo de pantalla del brazo (convención de la serie)
  }
  function enganchar(p) {
    var g = geomCorte();
    var a = degAngle(g, p);
    if (Math.abs(a - g.obj) < rad(4)) a = g.obj;      // el imán engancha al acercarse
    trans.brazo = a;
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
      trans = trans || { brazo: 0 };
      enganchar(p);
      dibujar();
    } else if (herramienta === 'sensor') {
      var st = state(C, t), pcb = px(pendXY(st.th));
      if (Math.hypot(pcb.x - p.sx, pcb.y - p.sy) < 46) { dclActivo = !dclActivo; dibujar(); }
      else toast('El sensor debe apuntar a la maza: haga clic sobre ella.');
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
      enganchar(p);
      dibujar();
    }
  }
  function alSubir() {
    if (herramienta === 'cinta' && cinta) soltarCinta();
    else if (herramienta === 'transportador' && trans) {
      var g = geomCorte();
      if (Math.abs(trans.brazo - g.obj) < 0.008) {
        registrar('th', Math.round(C.th * 10) / 10);
        toast('Diligencia registrada: ángulo máximo del amago θ_max = ' + num(Math.round(C.th * 10) / 10, 1) + '° (brazo enganchado).');
      } else {
        toast('Brazo a ' + num(deg(trans.brazo), 1) + '° · alinee con la varilla del panel del alzado: el imán lo engancha al acercarse.');
      }
    }
  }
  function viaT(ev) {
    var r = $('via').getBoundingClientRect();
    var x = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width;
    jugando = false; iconosPlay();
    setT(Math.max(0, Math.min(1, x)) * C.Tv);
  }
  function semilla() {
    var m2 = /[?&]seed=(\d+)/.exec(window.location.search || '');
    return m2 ? (parseInt(m2[1], 10) >>> 0) : ((Date.now() & 0xffffffff) >>> 0);
  }

  /* ---- ¿y si…?: contrafáctico en vivo (no entra en el informe) ---- */
  function actualizarCtf() {
    var sl = $('ctf-x'); if (!sl || !C) return;
    var pct = parseFloat(sl.value), x = pct / 100, L = C.L, m = C.m, M = C.M;
    var Ix = m * L * L / 3 + M * Math.pow(x * L, 2);            // maza a x·L del eje
    var hx = (m * L / 2 + M * x * L) / (m + M);                  // centro de mases del conjunto
    var Tx = 2 * Math.PI * Math.sqrt(Ix / ((m + M) * G * hx));
    var dT = Tx - C.T;
    $('ctf-x-v').textContent = num(pct, 0) + ' %';
    $('ctf-out').innerHTML = 'I = ' + sig(Ix) + ' kg·m² · h_cm = ' + num(hx, 2) + ' m · <strong>T = ' + sig(Tx) + ' s</strong>' +
      (Math.abs(dT) < 0.005 ? ' (igual al periodo original)' : ' · Δ = ' + (dT > 0 ? '+' : '') + sig(dT) + ' s respecto de T = ' + sig(C.T) + ' s');
  }

  function init() {
    cv = $('cv'); ctx = cv.getContext('2d');
    var slCtf = $('ctf-x'); if (slCtf) slCtf.addEventListener('input', actualizarCtf);
    function medirLienzo() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth; H = Math.max(340, Math.min(450, Math.round(W * 0.55)));
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.height = H + 'px';
      dibujar();
    }
    window.addEventListener('resize', medirLienzo);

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
    Array.prototype.forEach.call(document.querySelectorAll('.btn-entregar'), function (b) {
      b.addEventListener('click', function () { entregar(b.getAttribute('data-parte')); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.btn-pista'), function (b) {
      b.addEventListener('click', function () { pista(b.getAttribute('data-parte')); });
    });
    $('btn-firmar').addEventListener('click', firmar);
    $('btn-reabrir').addEventListener('click', nuevoExpediente);

    C = generarCaso(semilla());
    $('ficha-M').textContent = num(C.M, 0) + ' kg';
    $('ficha-mv').textContent = num(C.m, 1) + ' kg';
    $('ficha-caja').textContent = num(C.caja, 0) + ' kg';
    $('med-mu').textContent = 'M (maza) = ' + num(C.M, 0) + ' kg · m (varilla) = ' + num(C.m, 1) + ' kg · el armario roto (' + num(C.caja, 0) + ' kg) NO entra en la física del péndulo.';
    medirLienzo();
  }

  /* ---------------- hook mínimo de QA (solo lectura) ----------------
     convención de la serie: corte().th = objetivo del brazo del transportador
     tal que diana = V + (cos(th°), −sin(th°))·30 ⇒ th = θ_max − 90 (NEGATIVO,
     dibuja abajo-derecha = varilla colgada hacia el amago). Coincide con
     degAngle() local: brazo en ángulo de pantalla 90° − θ_max. */
  window.__caso08 = {
    med: function () { return { R: med.R, th: med.th, d: med.d }; },
    imanesPx: function () { return imanes().map(function (M2) { var p = px(M2); return { id: M2.id, x: p.x, y: p.y }; }); },
    corte: function () { var g = geomCorte(); return { V: { x: g.V.x, y: g.V.y }, r: Math.max(6, Math.min(46, g.L * 0.4)), th: C.th - 90 }; },
    esperados: function () { return esperados(); },
    caso: function () { return { R: C.L, d: C.hc, th: C.th, M: C.M, m: C.m, caja: C.caja, T: C.T, v: C.v, T2: C.T2 }; },
    firmado: function () { return !$('sec-veredicto').hidden; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
