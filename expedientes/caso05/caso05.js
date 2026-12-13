/* =====================================================================
   EXPEDIENTES · Caso 05 «El choque de Estación Central» — MOTOR (caso05.js)
   Prototipo autocontenido · cero dependencias · español neutro · g = 9,8.
   Mismos IDs y forma del hook que la serie: el arnés qa_caso05.py es el
   mismo flujo de operador. Identidad del caso: DOS TOMAS DE CÁMARA de
   seguridad sobre el MISMO state(t) — Toma A cenital del cruce (los
   vectores y φ se leen como un plano) y Toma B picado corto sobre los
   escombros. El barril de tiempo y el DCL funcionan igual en ambas;
   respeta prefers-reduced-motion (prefs.motion).

   FÍSICA (determinista: state(t) para cada instante; derivación completa):
   · Geometría: las calles son perpendiculares. El automóvil (m₁) venía por
     la avenida en +x (la trayectoria original que define el eje de φ) y la
     camioneta (m₂) cruzaba por la calle transversal en +y. Chocan en el
     origen O (punto de choque) y —choque plástico— los chasis quedan
     TRABADOS: salen juntos como un solo cuerpo de masa (m₁+m₂) con rapidez
     v_post en una dirección diagonal que forma el ángulo φ medido desde +x
     (desde la trayectoria original del automóvil).

   (i) RAPIDEZ DEL CONJUNTO TRAS EL CHOQUE — trabajo del roce sobre las
       huellas de arrastre (largo medido d, de O a la detención A):
       el único freno del derrape es el roce del pavimento mojado,
       f = μ·N = μ·(m₁+m₂)·g (plano horizontal ⇒ N = (m₁+m₂)·g). El trabajo
       del roce gasta exactamente la energía cinética del arranque del
       derrape:
           ½·(m₁+m₂)·v_post² = μ·(m₁+m₂)·g·d
       la masa se cancela en ambos lados:
           v_post = √(2·μ·g·d)
       (coherente con la cinemática del derrape: v² = 2·a·d con a = μ·g).

   (ii) MOMENTUM 2D CONSERVADO EN EL CHOQUE — durante el golpe el impulso
        del roce es despreciable (choque breve) ⇒ el momentum total se
        conserva DESDE el instante anterior al impacto HASTA el instante
        posterior (cuando el conjunto sale con v_post). El momentum es
        VECTORIAL: sus componentes se conservan por separado y NO se mezclan.
        Antes del choque:  p_x = m₁·v₁  (solo el automóvil, en +x),
                           p_y = m₂·v₂  (solo la camioneta, en +y).
        Después: el conjunto (m₁+m₂) se desplaza con v_post en la dirección φ
        medida desde +x (la trayectoria del automóvil ⇒ la componente x usa
        el COSENO y la componente y el SENO):
            x:  m₁·v₁ = (m₁+m₂)·v_post·cos φ
            y:  m₂·v₂ = (m₁+m₂)·v_post·sen φ
        Despejando (masa PROPIA de cada vehículo en cada despiece):
            v₁ = (m₁+m₂)·v_post·cos φ / m₁
            v₂ = (m₁+m₂)·v_post·sen φ / m₂

   (iii) ENERGÍA DISIPADA EN EL CHOQUE — los chasis trabados deformándose
        consumen la energía mecánica que desaparece en el choque plástico:
            ΔEc = [½·m₁·v₁² + ½·m₂·v₂²] − ½·(m₁+m₂)·v_post²
        (antes − después. v₁ y v₂ son las velocidades ANTES del choque: el
        momentum se conserva, así que las componentes previas son las del despiece).
        Identidad: ΔEc = ½·μ_red·(v₁² + v₂²), con μ_red = m₁·m₂/(m₁+m₂) > 0 y
        v₁ ⊥ v₂ ⇒ ΔEc > 0 para todo φ ∈ (0°, 90°).

   · Evidencia secundaria (veredicto, NO entra en (a)–(c)): antes del golpe
     el automóvil pisó el freno dejando las marcas de frenada de emergencia
     de largo medido W (P₁→P₂); la camioneta también traía sus propias marcas
     de frenada antes del punto de choque. Sirven para el dictamen de culpa,
     no para el encadenado cinemático–energético.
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
  var movOk = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------------- generación del caso ----------------
     Muestreo con aceptación determinista (la semilla decide, siempre igual):
     se fija primero el guion —el AUTOMÓVIL venía a gran rapidez (70–108 km/h)
     y la camioneta a rapidez de cruce urbano— y de ahí se despeja la razón de
     masas ρ = m₂/m₁ que hace coherentes v₁ y v₂ con v_post y φ. Así ningún
     seed rompe la narrativa del expediente ni el veredicto. */
  function generarCaso(seed) {
    var r = rng(seed);
    var m1 = 0, m2 = 0, mu = 0, phi = 0, d = 0, W = 0, Wv = 0;
    var vPost = 0, v1 = 0, v2 = 0, ok = false;
    for (var intento = 0; intento < 400 && !ok; intento++) {
      mu = rango(r, 0.35, 0.55, 0.05);              // roce del pavimento mojado
      d = rango(r, 6, 16, 0.5);                     // huellas de arrastre del conjunto O→A (m)
      phi = rango(r, 28, 48, 1);                    // ángulo φ desde la trayectoria del automóvil (+x)
      var v1kmh = rango(r, 72, 108, 2);             // guion: «a gran rapidez» por la avenida
      m1 = rango(r, 1150, 1550, 50);                // automóvil (kg)
      W = rango(r, 4, 12, 0.5);                     // marcas de frenada de emergencia P₁→P₂ (m)
      Wv = rango(r, 3, 8, 0.5);                     // marcas de frenada propias de la camioneta (m)
      vPost = Math.sqrt(2 * mu * G * d);            // (i) masa cancelada
      var cs = Math.cos(rad(phi)), sn = Math.sin(rad(phi));
      var rho = (v1kmh / 3.6) / (vPost * cs) - 1;   // ρ = m₂/m₁ despejado del guion
      if (!(rho > 1.05 && rho < 1.9)) continue;     // la camioneta es la pesada
      m2 = Math.round(m1 * rho / 50) * 50;          // camioneta (kg)
      v1 = (m1 + m2) * vPost * cs / m1;             // (ii) componente x
      v2 = (m1 + m2) * vPost * sn / m2;             // (ii) componente y
      ok = v1 >= 18.5 && v1 <= 32 && v2 >= 4 && v2 <= 14.5 && v2 < v1;
    }
    var dEc = 0.5 * m1 * v1 * v1 + 0.5 * m2 * v2 * v2 - 0.5 * (m1 + m2) * vPost * vPost; // (iii)
    var aRoz = mu * G;
    var tChoque = 2.2;                                // aproximación al cruce hasta el golpe
    var tDerrape = vPost / aRoz;                      // parada del derrape (v = v_post − μ·g·τ)
    var T = tChoque + tDerrape + 1.2;
    return {
      seed: seed, m1: m1, m2: m2, mu: mu, phi: phi, d: d, W: W, Wv: Wv,
      vPost: vPost, v1: v1, v2: v2, dEc: dEc, aRoz: aRoz,
      t1: tChoque, t2: tDerrape, T: T
    };
  }

  /* ---------------- estado determinista state(t) ---------------- */
  function state(C, t) {
    if (t < 0) t = 0;
    if (t < C.t1) {                                   // aproximación: cada uno por su calle
      var k = C.t1 - t;
      return {
        fase: 'aproximacion', juntos: false, s: 0, v: C.v1,
        auto: { x: -k * C.v1, y: 0, ang: 0 },
        cam: { x: 0, y: -k * C.v2, ang: 90 }
      };
    }
    var tau = Math.min(t - C.t1, C.t2);               // derrape del conjunto trabado en la diagonal φ
    var s = Math.max(0, C.vPost * tau - 0.5 * C.aRoz * tau * tau);
    var v = Math.max(0, C.vPost - C.aRoz * tau);
    var u = { x: Math.cos(rad(C.phi)), y: Math.sin(rad(C.phi)) };
    return {
      fase: tau >= C.t2 ? 'reposo' : 'derrape', juntos: true, s: s, v: v,
      conjunto: { x: s * u.x, y: s * u.y, ang: C.phi }
    };
  }

  /* ---------------- DOM / estado de juego ---------------- */
  var cv, ctx, W = 0, H = 0, dpr = 1;
  var C = null, gen = 1;
  var t = 0, jugando = false, velo = 1, raf = 0, ultimo = 0;
  var toma = 'A';
  var herramienta = null, cinta = null, trans = null, dclActivo = false;
  var med = { R: null, th: null, d: null };   // R=d de arrastre O→A · th=φ · d=W de frenada P₁→P₂
  var intentos = { a: 0, b: 0, c: 0 }, resuelto = { a: false, b: false, c: false };

  function pistaMag() { return { x: -0.95, y: 0.95 }; }   // desfase de pista de ruedas (m)
  function imanes() {
    var pm = pistaMag();
    var u = { x: Math.cos(rad(C.phi)), y: Math.sin(rad(C.phi)) };
    return [
      { id: 'O', etiqueta: 'O · punto de choque', x: 0, y: 0 },
      { id: 'A', etiqueta: 'A · detención contra la isla', x: C.d * u.x, y: C.d * u.y },
      { id: 'P1', etiqueta: 'P₁ · arranque de la frenada', x: -C.W, y: pm.y },
      { id: 'P2', etiqueta: 'P₂ · fin de la frenada', x: 0, y: pm.y }
    ];
  }

  /* ============ mundo → píxeles (dos tomas de cámara) ============ */
  var escala = 1, ox = 0, oy = 0;
  function medirMundo() {
    var u = { x: Math.cos(rad(C.phi)), y: Math.sin(rad(C.phi)) };
    var minx = -(C.W + 5), maxx = C.d * u.x + 6;
    var miny = -(6 + C.Wv), maxy = C.d * u.y + 5;
    var hh = Math.max(300, H - 26), pad = 12;
    escala = Math.min((W - 2 * pad) / (maxx - minx), (hh - 2 * pad) / (maxy - miny));
    if (!(escala > 0) || !isFinite(escala)) escala = 1;
    ox = pad + (0 - minx) * escala;
    oy = hh - pad - (0 - miny) * escala;
  }
  function px(p) { return { x: ox + p.x * escala, y: oy - p.y * escala }; }   // toma A · cenital
  function proj(p) {
    if (toma === 'A') return px(p);
    /* toma B · picado corto sobre los escombros: acercada y comprimida en y (efecto picado) */
    var f = 1.9, ky = 0.52;
    var u = { x: Math.cos(rad(C.phi)), y: Math.sin(rad(C.phi)) };
    var c = { x: C.d * 0.55 * u.x, y: C.d * 0.55 * u.y };
    return { x: W / 2 + (p.x - c.x) * escala * f, y: H * 0.62 - (p.y - c.y) * escala * f * ky };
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
  function quad(mundo, a, b, c2, d2, col) {   // polígono de 4 vértices en coords de mundo
    var ps = [proj(a), proj(b), proj(c2), proj(d2)];
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(ps[0].x, ps[0].y);
    for (var i = 1; i < 4; i++) ctx.lineTo(ps[i].x, ps[i].y);
    ctx.closePath(); ctx.fill();
  }

  function dibujarVehiculo(pw, angDeg, largo, ancho, cuerpo,detalle) {
    var c2 = Math.cos(rad(angDeg)), s2 = Math.sin(rad(angDeg));
    var ux = { x: c2, y: s2 }, uy = { x: -s2, y: c2 };
    function v(sx, sy) { return { x: pw.x + ux.x * sx + uy.x * sy, y: pw.y + ux.y * sx + uy.y * sy }; }
    quad(null, v(largo / 2, ancho / 2), v(largo / 2, -ancho / 2), v(-largo / 2, -ancho / 2), v(-largo / 2, ancho / 2), cuerpo);
    quad(null, v(largo * 0.12, ancho * 0.38), v(largo * 0.12, -ancho * 0.38), v(-largo * 0.18, -ancho * 0.38), v(-largo * 0.18, ancho * 0.38), detalle);
  }

  function dibujar() {
    if (!C) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rect(0, 0, W, H, '#0a0f1e');
    medirMundo();
    var st = state(C, t);
    var u = { x: Math.cos(rad(C.phi)), y: Math.sin(rad(C.phi)) };

    /* calles mojadas: avenida (+x) y calle transversal (+y) */
    quad(null, { x: -40, y: 3.6 }, { x: 40, y: 3.6 }, { x: 40, y: -3.6 }, { x: -40, y: -3.6 }, '#1c2740');
    quad(null, { x: -3.6, y: -60 }, { x: 3.6, y: -60 }, { x: 3.6, y: 60 }, { x: -3.6, y: 60 }, '#1c2740');
    /* asfalto mojado: brillos de agua */
    for (var i = -3; i <= 3; i++) {
      var q1 = proj({ x: -30, y: i * 2.1 }), q2 = proj({ x: 30, y: i * 2.1 + 0.35 });
      linea(q1.x, q1.y, q2.x, q2.y, 'rgba(125,204,255,.08)', 2);
    }

    /* marcas de frenada de emergencia del automóvil (P₁→P₂) sobre su pista de ruedas */
    /* dos pistas de ruedas del automóvil (±0,95) a lo largo de W */
    var pm = pistaMag();
    [pm.y, -pm.y].forEach(function (yy) {
      var q1 = proj({ x: -C.W, y: yy }), q2 = proj({ x: 0, y: yy });
      linea(q1.x, q1.y, q2.x, q2.y, 'rgba(20,24,38,.9)', 5);
    });

    /* marcas de frenada propias de la camioneta sobre ambas pistas de ruedas */
    [0.95, -0.95].forEach(function (xx) {
      var q1 = proj({ x: xx, y: -C.Wv }), q2 = proj({ x: xx, y: 0 });
      linea(q1.x, q1.y, q2.x, q2.y, 'rgba(20,24,38,.85)', 5);
    });

    /* huellas de arrastre del conjunto (O→A), dos pistas a ±0,95 perpendiculares a φ */
    var per = { x: -u.y, y: u.x };
    [0.95, -0.95].forEach(function (off) {
      var a = proj({ x: per.x * off, y: per.y * off });
      var b = proj({ x: C.d * u.x + per.x * off, y: C.d * u.y + per.y * off });
      linea(a.x, a.y, b.x, b.y, 'rgba(8,10,18,.95)', 6);
      linea(a.x, a.y, b.x, b.y, 'rgba(139,147,173,.28)', 1);
    });

    /* isla del paseo central (punto de detención A) */
    quad(null,
      { x: C.d * u.x + 4.5 * u.x + 2.5 * per.x, y: C.d * u.y + 4.5 * u.y + 2.5 * per.y },
      { x: C.d * u.x + 4.5 * u.x - 2.5 * per.x, y: C.d * u.y + 4.5 * u.y - 2.5 * per.y },
      { x: C.d * u.x - 0.6 * u.x - 2.5 * per.x, y: C.d * u.y - 0.6 * u.y - 2.5 * per.y },
      { x: C.d * u.x - 0.6 * u.x + 2.5 * per.x, y: C.d * u.y - 0.6 * u.y + 2.5 * per.y },
      '#243b2e');

    /* escombros del golpe (identidad de la toma B) */
    [[0.5, 0.4], [-0.7, 0.8], [0.2, -0.6], [-0.3, -0.4], [0.9, -0.2]].forEach(function (e, k) {
      var p = proj({ x: e[0], y: e[1] });
      rect(p.x - 2, p.y - 2, 4, 4, k % 2 ? '#8d4747' : '#6b7794');
    });

    /* trayectorias dibujadas y ángulo φ (en toma A se leen como un plano) */
    var pO = proj({ x: 0, y: 0 });
    var pFinX = proj({ x: C.d * u.x + 7, y: 0 });
    ctx.setLineDash([5, 5]); linea(pO.x, pO.y, pFinX.x, pFinX.y, 'rgba(125,204,255,.5)', 1); ctx.setLineDash([]);
    var pFinU = proj({ x: (C.d + 5) * u.x, y: (C.d + 5) * u.y });
    ctx.setLineDash([5, 5]); linea(pO.x, pO.y, pFinU.x, pFinU.y, 'rgba(255,212,137,.6)', 1); ctx.setLineDash([]);
    texto('trayectoria original del automóvil (+x)', pFinX.x - 6, pFinX.y + 10, 'rgba(125,204,255,.6)', 9, 'right');
    texto('derrape del conjunto', pFinU.x + 4, pFinU.y - 6, 'rgba(255,212,137,.7)', 9);
    /* arco de φ en O */
    ctx.strokeStyle = '#ffd489'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(pO.x, pO.y, 26, 0, -rad(C.phi), true); ctx.stroke();
    texto('φ = ' + num(C.phi, 0) + '°', pO.x + 32, pO.y - 16, '#ffd489', 11);

    /* etiquetas de marcas */
    var pM1 = proj({ x: -C.W / 2, y: 1.6 });
    texto('frenada de emergencia · automóvil', pM1.x, pM1.y, 'rgba(230,236,255,.45)', 9, 'center');
    var pM2 = proj({ x: 1.6, y: -C.Wv / 2 - 1.2 });
    texto('frenada · camioneta', pM2.x, pM2.y, 'rgba(230,236,255,.4)', 9, 'center');
    var pM3 = proj({ x: C.d * 0.5 * u.x - 2.4 * u.y, y: C.d * 0.5 * u.y + 2.4 * u.x });
    texto('huellas de arrastre', pM3.x, pM3.y, 'rgba(230,236,255,.5)', 9, 'center');
    texto('t₁ · CHOQUE EN EL CRUCE', pO.x, pO.y + 34, 'rgba(255,125,125,.8)', 10, 'center');

    /* vehículos según el instante */
    if (st.fase === 'aproximacion') {
      dibujarVehiculo(st.auto, 0, 4.6, 1.9, '#9fb4d8', '#5d7099');
      dibujarVehiculo(st.cam, 90, 5.2, 2.1, '#a58d6b', '#6b5a3f');
      var pA = proj({ x: st.auto.x + 2.3, y: 0 }), pA2 = proj({ x: st.auto.x + 2.3 + C.v1 * 0.55, y: 0 });
      flecha(pA.x, pA.y, pA2.x, pA2.y, '#7ddcff', 'v₁');
      var pB = proj({ x: 0, y: st.cam.y + 2.6 }), pB2 = proj({ x: 0, y: st.cam.y + 2.6 + C.v2 * 0.55 });
      flecha(pB.x, pB.y, pB2.x, pB2.y, '#7ddcff', 'v₂');
    } else {
      dibujarVehiculo(st.conjunto, st.conjunto.ang, 4.6, 1.9, '#9fb4d8', '#5d7099');
      var desf = { x: -Math.sin(rad(C.phi)) * 2.1, y: Math.cos(rad(C.phi)) * 2.1 };
      dibujarVehiculo({ x: st.conjunto.x + desf.x, y: st.conjunto.y + desf.y }, st.conjunto.ang, 5.2, 2.1, '#a58d6b', '#6b5a3f');
      if (st.fase === 'derrape') {
        var pc = proj(st.conjunto), pc2 = proj({ x: st.conjunto.x + u.x * st.v * 0.4, y: st.conjunto.y + u.y * st.v * 0.4 });
        flecha(pc.x, pc.y, pc2.x, pc2.y, '#ffd489', 'v_post');
      }
    }

    dibujarImanes();
    dibujarPanel(st);
    if (dclActivo || herramienta === 'sensor') dibujarDCL(st);
  }

  function dibujarImanes() {
    imanes().forEach(function (M) {
      var p = proj(M);
      ctx.strokeStyle = '#57e0c8'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(p.x - 5, p.y); ctx.lineTo(p.x + 5, p.y);
      ctx.moveTo(p.x, p.y - 5); ctx.lineTo(p.x, p.y + 5); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, 7); ctx.stroke();
      texto(M.id, p.x + 8, p.y - 8, '#57e0c8', 11);
    });
  }

  /* ---- panel del croquis: transportador sobre φ + DCL vivo ---- */
  function panelCorte() {
    var w2 = Math.min(330, W * 0.46), h2 = 168;
    return { x: W - w2 - 12, y: H - h2 - 12, w: w2, h: h2 };
  }
  function geomCorte() {
    var P = panelCorte(), L = P.w - 52;
    var V = { x: P.x + 26, y: P.y + P.h - 34 };
    var H1 = { x: V.x + L, y: V.y };                                    // trayectoria original del automóvil (+x)
    var H2 = { x: V.x + L * Math.cos(rad(C.phi)), y: V.y - L * Math.sin(rad(C.phi)) };  // derrape del conjunto (φ)
    return { P: P, V: V, H1: H1, H2: H2, L: L };
  }

  function dibujarPanel(st) {
    var g = geomCorte(), P = g.P;
    ctx.fillStyle = 'rgba(10,15,30,.92)'; ctx.fillRect(P.x, P.y, P.w, P.h);
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(230,236,255,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(P.x, P.y, P.w, P.h); ctx.setLineDash([]);
    texto('CROQUIS · ÁNGULO φ (medición del transportador)', P.x + 8, P.y + 12, 'rgba(230,236,255,.65)', 10);
    linea(g.V.x, g.V.y, g.H1.x, g.H1.y, '#8b93ad', 2);
    linea(g.V.x, g.V.y, g.H2.x, g.H2.y, '#c9d3f2', 3);
    ctx.strokeStyle = '#ffd489'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(g.V.x, g.V.y, 30, 0, -rad(C.phi), true); ctx.stroke();
    texto('φ = ' + num(C.phi, 0) + '°', g.V.x + 36, g.V.y - 20, '#ffd489', 11);
    texto('automóvil (+x)', g.H1.x - 34, g.H1.y + 10, 'rgba(230,236,255,.5)', 9, 'right');
    texto('conjunto', g.H2.x + 4, g.H2.y + 2, 'rgba(230,236,255,.5)', 9);
    rect(P.x + P.w - 112, P.y + 24, 102, 30, '#141b30');
    ctx.strokeStyle = '#3a4666'; ctx.strokeRect(P.x + P.w - 112, P.y + 24, 102, 30);
    texto('pavimento mojado', P.x + P.w - 104, P.y + 34, '#ffd489', 9);
    texto('μ = ' + num(C.mu, 2), P.x + P.w - 104, P.y + 46, 'rgba(230,236,255,.55)', 9);
    /* brazo del transportador (identidad de la serie: se engancha al imán) */
    if (herramienta === 'transportador' || (trans && Math.abs(trans.brazo - C.phi) < 0.05)) {
      var br = trans ? trans.brazo : C.phi;
      var bH = { x: g.V.x + g.L * Math.cos(rad(br)), y: g.V.y - g.L * Math.sin(rad(br)) };
      linea(g.V.x, g.V.y, bH.x, bH.y, '#ffd489', 2);
    }
  }

  function dibujarDCL(st) {
    /* DCL vivo en recuadro fijo (vista lateral): funciona igual en ambas tomas */
    var x0 = 18, y0 = 42, mw = st.juntos ? (C.m1 + C.m2) : C.m1;
    var P = mw * G, fRoz = st.juntos ? C.mu * mw * G : 0;
    rect(x0 - 6, y0 - 24, 236, 108, 'rgba(10,15,30,.9)');
    ctx.strokeStyle = 'rgba(230,236,255,.3)'; ctx.strokeRect(x0 - 6, y0 - 24, 236, 108);
    texto('DCL · VISTA LATERAL · ' + (st.juntos ? 'conjunto trabado' : 'automóvil'), x0, y0 - 12, '#ffd489', 9);
    rect(x0 + 12, y0 + 4, 34, 18, st.juntos ? '#a58d6b' : '#9fb4d8');
    rect(x0, y0 + 24, 90, 2, '#22304d');
    flecha(x0 + 29, y0 + 22, x0 + 29, y0 + 52, '#ff7d7d', 'P = ' + sig(P) + ' N');
    flecha(x0 + 29, y0 + 4, x0 + 29, y0 - 18, '#7ddcff', 'N = ' + sig(P) + ' N');
    if (st.juntos) flecha(x0 + 50, y0 + 12, x0 + 100, y0 + 12, '#ffd489', 'f = ' + sig(fRoz) + ' N (roce)');
    else texto('sin roce horizontal previo · la frenada deja las marcas W', x0 + 56, y0 + 12, 'rgba(230,236,255,.55)', 9);
    /* vector velocidad a escala: 70 px ⇔ la mayor rapidez del expediente */
    var vRef = Math.max(C.v1, C.v2, C.vPost), lv = 70 * st.v / vRef;
    flecha(x0 + 6, y0 + 70, x0 + 6 + lv, y0 + 70, '#9dff8a',
      (st.juntos ? 'v conjunto = ' : 'v automóvil = ') + sig(st.v) + ' m/s (' + num(st.v * 3.6, 0) + ' km/h)');
  }

  /* ---------------- barril de tiempo ---------------- */
  function faseTexto(st) {
    return st.fase === 'aproximacion' ? 'aproximación al cruce · cada uno por su calle'
      : (Math.abs(t - C.t1) < 0.25 ? 'CHOQUE · chasis trabados'
      : st.fase === 'derrape' ? 'derrape sobre las huellas de arrastre'
      : 'detenido contra la isla');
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
    $('slowmo').hidden = !((jugando && movOk && Math.abs(t - C.t1) < 0.5) || velo < 1);
  }
  function tic(ts) {
    if (!jugando) return;
    if (!ultimo) ultimo = ts;
    var dt = Math.min(0.05, (ts - ultimo) / 1000); ultimo = ts;
    var slow = (movOk && Math.abs(t - C.t1) < 0.5) ? 0.25 : 1;
    t = Math.min(C.T, t + dt * velo * slow);
    if (t >= C.T) { jugando = false; iconosPlay(); }
    pintarLecturas(); dibujar(); raf = requestAnimationFrame(tic);
  }
  function iconosPlay() { $('ico-play').hidden = jugando; $('ico-pausa').hidden = !jugando; }
  function setT(nuevo) { t = Math.max(0, Math.min(C.T, nuevo)); pintarLecturas(); dibujar(); }

  /* ---------------- instrumentos con imanes ---------------- */
  function toast(msg) {
    var el = $('toast'); el.textContent = msg; el.hidden = false;
    clearTimeout(el._tt); el._tt = setTimeout(function () { el.hidden = true; }, 4200);
  }
  function registrar(kind, valor1) {
    med[kind] = valor1;
    var et = {
      R: ['med-R', num(valor1, 1) + ' m'],
      th: ['med-th', num(valor1, 1) + '°'],
      d: ['med-d', num(valor1, 1) + ' m']
    }[kind];
    $(et[0]).innerHTML = ' ' + et[1] + ' ';
    $(et[0]).style.color = '#57e0c8';
    $('med-mu').textContent = 'μ = ' + num(C.mu, 2) + ' (roce del pavimento mojado)';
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
  function mundoDe(sx, sy) {
    if (toma === 'A') return { x: (sx - ox) / escala, y: (oy - sy) / escala };
    var f = 1.9, ky = 0.52;
    var u = { x: Math.cos(rad(C.phi)), y: Math.sin(rad(C.phi)) };
    var c = { x: C.d * 0.55 * u.x, y: C.d * 0.55 * u.y };
    return { x: (sx - W / 2) / (escala * f) + c.x, y: (H * 0.62 - sy) / (escala * f * ky) + c.y };
  }
  function soltarCinta() {
    if (!cinta || !cinta.a.mag || !cinta.b.mag) { toast('La cinta necesita dos puestos topográficos (imanes).'); return; }
    var ids = [cinta.a.mag.id, cinta.b.mag.id].sort().join('-');
    var md = Math.hypot(cinta.b.x - cinta.a.x, cinta.b.y - cinta.a.y);
    if (ids === 'A-O') { registrar('R', Math.round(md * 10) / 10); toast('Diligencia registrada: huellas de arrastre d = ' + num(Math.round(md * 10) / 10, 1) + ' m.'); }
    else if (ids === 'P1-P2') { registrar('d', Math.round(md * 10) / 10); toast('Diligencia registrada: marcas de frenada W = ' + num(Math.round(md * 10) / 10, 1) + ' m.'); }
    else toast('Medición libre (' + num(md, 1) + ' m) · para el expediente sirve O→A (arrastre) o P₁→P₂ (frenada de emergencia).');
  }

  /* ---------------- informe pericial ---------------- */
  function liberarInforme() {
    $('pep-candado').hidden = true; $('pep').hidden = false;
    $('p-masa').textContent = num(C.m1, 0) + ' kg';
    $('p-cp').textContent = num(C.m2, 0) + ' kg';
    $('p-am').textContent = 'roce μ = ' + num(C.mu, 2);
    $('p-R').textContent = num(med.R, 1) + ' m';
    $('p-th').textContent = num(med.th, 1) + '°';
    $('p-d').textContent = num(med.d, 1) + ' m';
  }
  function parseNum(s) {
    if (s == null) return NaN;
    return parseFloat(String(s).trim().replace(',', '.'));
  }
  function esperados() {
    var d = med.R, phi = rad(med.th);
    var vp = Math.sqrt(2 * C.mu * G * d);                       // (i) masa cancelada
    var v1 = (C.m1 + C.m2) * vp * Math.cos(phi) / C.m1;         // (ii) componente x · masa propia m₁
    var v2 = (C.m1 + C.m2) * vp * Math.sin(phi) / C.m2;         // (ii) componente y · masa propia m₂
    var dEc = (0.5 * C.m1 * v1 * v1 + 0.5 * C.m2 * v2 * v2) - 0.5 * (C.m1 + C.m2) * vp * vp; // (iii) antes − después
    return { a: vp, b: v1, c1: v2, c2: dEc };
  }
  function erroresDe(parte, E) {
    var cs = Math.cos(rad(med.th)), sn = Math.sin(rad(med.th));
    if (parte === 'a') return [
      { v: 2 * C.mu * G * med.R, txt: 'Te comiste la raíz cuadrada: de ½·(m₁+m₂)·v² = μ·(m₁+m₂)·g·d se despeja v_post = √(2·μ·g·d) = ' + sig(E.a) + ' m/s.' },
      { v: Math.sqrt(2 * G * med.R), txt: 'Olvidaste el roce μ del pavimento mojado: el derrape lo frena el roce, y v_post = √(2·μ·g·d) = ' + sig(E.a) + ' m/s.' },
      { v: Math.sqrt(2 * C.mu * G * (med.R + med.d)), txt: 'Mezclaste las marcas de frenada W con las huellas de arrastre: d es SOLO el largo del derrape del conjunto (O→A).' },
      { v: E.a * 3.6, txt: 'Velocímetro en km/h: la respuesta va en m/s en el SI (divida sobre 3,6 si viene del tablero).' }
    ];
    if (parte === 'b') return [
      { v: (C.m1 + C.m2) * E.a * sn / C.m1, txt: 'Confundiste seno y coseno: φ se mide desde la trayectoria del AUTOMÓVIL ⇒ su componente x usa el COSENO. v₁ = (m₁+m₂)·v_post·cos φ/m₁ = ' + sig(E.b) + ' m/s.' },
      { v: E.a * cs, txt: 'Usaste (m₁+m₂) donde toca la masa propia: el despiece x es m₁·v₁ = (m₁+m₂)·v_post·cos φ ⇒ se divide entre m₁, no entre la masa total.' },
      { v: (C.m1 + C.m2) * E.a * cs / C.m2, txt: 'Dividiste entre la masa equivocada: la componente x pertenece al AUTOMÓVIL (m₁); la camioneta vive en la componente y.' },
      { v: E.a, txt: 'Trabajaste solo con magnitudes: el momentum es vectorial y sus componentes NO se mezclan. v_post es la rapidez de DESPUÉS; v₁ sale de la componente x del momentum.' },
      { v: E.b * 3.6, txt: 'Velocímetro en km/h: la respuesta va en m/s.' }
    ];
    if (parte === 'c') return [
      { v: 2 * E.c2, txt: 'Te faltó el ½ de la energía cinética: ΔEc = ½·m₁·v₁² + ½·m₂·v₂² − ½·(m₁+m₂)·v_post² = ' + sig(E.c2) + ' J.' },
      { v: -E.c2, txt: 'Calculaste ΔEc con el signo invertido: la energía disipada es (energía de ANTES) − (energía de DESPUÉS) y sale SIEMPRE positiva: ' + sig(E.c2) + ' J.' },
      { v: 0.5 * (C.m1 + C.m2) * E.a * E.a, txt: 'Esa es la energía del DESPUÉS solamente: ΔEc compara antes y después del choque — reste la energía de después de la de antes.' },
      { v: 0.5 * C.m1 * E.b * E.b + 0.5 * C.m2 * E.c1 * E.c1, txt: 'Esa es la energía del ANTES solamente (y en julios, no en m/s): falta restar la energía del conjunto de después.' },
      { v: (C.m1 + C.m2) * E.a * cs / C.m2, txt: 'Cambiaste seno por coseno en la CAMIONETA: φ se mide desde la trayectoria del automóvil, así que la componente y de la camioneta usa el SENO: v₂ = (m₁+m₂)·v_post·sen φ/m₂.' },
      { v: (C.m1 + C.m2) * E.a * sn / C.m1, txt: 'Dividiste entre la masa del AUTOMÓVIL (m₁): v₂ se despeja de m₂·v₂ = (m₁+m₂)·v_post·sen φ, es decir, entre la masa propia de la camioneta, m₂.' },
      { v: E.a * sn, txt: 'Te faltó la masa total en el despiece: la componente de la cantidad de movimiento del conjunto es (m₁+m₂)·v_post·sen φ, no v_post·sen φ.' },
      { v: E.c1 * 3.6, txt: 'Velocímetro en km/h: v₂ va en m/s.' }
    ];
    return [];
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
    var dS = num(med.R, 1), thS = num(med.th, 1), wS = num(med.d, 1);
    if (parte === 'a') return [
      'Modelo: el par conjunto (m₁ + m₂) derrapa sobre las huellas de arrastre de largo d = ' + dS + ' m hasta detenerse contra la isla; el roce del pavimento mojado (μ = ' + num(C.mu, 2) + ') es el único freno.',
      'Trabajo del roce sobre el derrape: f·d = μ·(m₁+m₂)·g·d = ½·(m₁+m₂)·v_post² — observe que la masa se cancela en ambos lados.',
      'Despeje: v_post = √(2·μ·g·d).',
      'Con sus datos: v_post = √(2·' + num(C.mu, 2) + '·9,8·' + dS + ') = ' + sig(E.a) + ' m/s.'
    ];
    if (parte === 'b') return [
      'Modelo: choque plástico breve (los chasis quedan trabados) ⇒ el momentum total se conserva desde el antes hasta el después del golpe; el roce no da impulso apreciable en el choque.',
      'Componentes por separado — el momentum es vectorial y NO se mezclan: antes, p_x = m₁·v₁ (automóvil en +x) y p_y = m₂·v₂ (camioneta en +y); después, (m₁+m₂)·v_post en la dirección φ.',
      'φ se mide desde la trayectoria del automóvil ⇒ componente x con coseno: m₁·v₁ = (m₁+m₂)·v_post·cos φ ⇒ v₁ = (m₁+m₂)·v_post·cos φ/m₁ (masa PROPIA del automóvil en el despiece).',
      'Con sus datos: v₁ = (' + num(C.m1 + C.m2, 0) + '·' + sig(E.a) + '·cos ' + thS + '°)/' + num(C.m1, 0) + ' = ' + sig(E.b) + ' m/s.'
    ];
    return [
      'Modelo: el choque conserva el momentum por componentes (la camioneta va en +y, el automóvil en +x) y la energía disipada es ΔEc = antes − después.',
      'Despeje de v₂: la componente y del momentum da m₂·v₂ = (m₁+m₂)·v_post·sen φ ⇒ v₂ = (m₁+m₂)·v_post·sen φ/m₂ (φ se mide desde el automóvil, por eso el SENO).',
      '(i) Componente y del momentum — la camioneta venía por la calle transversal ⇒ su componente usa el SENO de φ. Con sus datos: v₂ = ' + sig(E.c1) + ' m/s.',
      '(ii) Energías: antes = ½·m₁·v₁² + ½·m₂·v₂² ; después = ½·(m₁+m₂)·v_post² (con el ½ siempre).',
      '(ii) ΔEc = antes − después = ' + sig(E.c2) + ' J — siempre positiva: es la energía que deformó los chasis trabados.'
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
        ? ' ' + OK_ICO + ' (i) ' + num(E.c1, 3) + ' m/s · (ii) ' + num(E.c2, 3) + ' J'
        : ' ' + OK_ICO + ' ' + num(E[parte], 3) + ' m/s · correcto al intento ' + intentos[parte];
      fb.innerHTML = '<strong>Correcto.</strong>' + extra;
      fb.style.color = '#57e0c8';
      if (parte === 'a') $('in-b').disabled = false;
      if (parte === 'b') { $('in-c1').disabled = false; $('in-c2').disabled = false; }
      if (resuelto.a && resuelto.b && resuelto.c) $('btn-firmar').disabled = false;
      return;
    }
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
    if (pillado) fb.innerHTML = '<strong>Casi… pero no.</strong> ' + pillado.txt;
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
    var filas = [
      ['Huellas de arrastre d', med.R, C.d, ' m', 'd entra en (a): v_post = √(2·μ·g·d). Un error en d cambia v_post, luego v₁, v₂ y ΔEc (partes a, b y c).'],
      ['Ángulo φ', med.th, C.phi, '°', 'φ entra en (b) y (c): v₁ usa cos φ y v₂ usa sen φ. Un error en φ mueve ambas componentes y la energía disipada (partes b y c).'],
      ['Marcas de frenada W', med.d, C.W, ' m', 'W es la frenada P₁→P₂ del automóvil y no entra en ninguna fórmula del dictamen: confundirla con d es el error típico, no una cifra de la física.']
    ];
    var todoBien = true, txt = '<p><strong>Cotejo con el croquis oficial del Complejo.</strong> Sus diligencias frente a la medición oficial de la escena:</p><ul>';
    filas.forEach(function (f) {
      var desv = Math.abs(f[1] - f[2]) / f[2];
      var bien = desv <= 0.05;
      if (!bien) todoBien = false;
      txt += '<li>' + f[0] + ': usted ' + num(f[1], 1) + f[3] + ' · oficial ' + num(f[2], 1) + f[3] +
        ' — <strong>' + (bien ? 'coincide' : 'discrepa') + '</strong> (' + num(desv * 100, 1) + ' %)' + (bien ? '' : '. <em>Dónde se equivocó:</em> ' + f[4]) + '</li>';
    });
    txt += '</ul>';
    var lim = 50;   // línea de 50 km/h de la avenida (evidencia del veredicto)
    txt += '<p><strong>Lo que pasó.</strong> El automóvil (' + num(C.m1, 0) + ' kg) venía por la avenida a ' +
      num(C.v1, 1) + ' m/s (' + num(C.v1 * 3.6, 0) + ' km/h) y la camioneta (' + num(C.m2, 0) +
      ' kg) cruzaba por la calle transversal a ' + num(C.v2, 1) + ' m/s (' + num(C.v2 * 3.6, 0) +
      ' km/h). Chocaron en el cruce y los chasis quedaron trabados: el conjunto salió junto en la diagonal de φ = ' +
      num(C.phi, 0) + '° con ' + num(C.vPost, 1) + ' m/s y el roce del pavimento mojado (μ = ' + num(C.mu, 2) +
      ') lo frenó sobre ' + num(C.d, 1) + ' m de huellas de arrastre hasta la isla. El choque plástico disipó ' +
      sig(C.dEc) + ' J de energía cinética en deformar los chasis.</p>';
    var eA = 0.5 * C.m1 * C.v1 * C.v1, eB = 0.5 * C.m2 * C.v2 * C.v2, pA = 100 * eA / (eA + eB);
    txt += '<p><strong>Veredicto.</strong> El automóvil circulaba a ' + num(C.v1 * 3.6, 0) +
      ' km/h, muy por sobre la línea de ' + num(lim, 0) + ' km/h de la avenida: <em>venía a gran rapidez</em>, ' +
      'aunque su conductor sí pisó el freno antes del golpe (marcas de emergencia de ' + num(C.W, 1) +
      ' m medido P₁→P₂) y la camioneta también traía sus propias marcas de frenada de emergencia antes del punto de choque: ' +
      'ambos vieron el conflicto tarde. La trayectoria diagonal del conjunto (φ = ' + num(C.phi, 0) +
      '° respecto de la avenida) concentró el choque en un solo cuerpo. ' +
      '<em>Reparto de la energía previa al choque:</em> el automóvil aportó ' + sig(eA) + ' J (' + num(pA, 0) + ' %) y la camioneta ' +
      sig(eB) + ' J (' + num(100 - pA, 0) + ' %). <em>Causa principal (por energía aportada): ' +
      (eA >= eB ? 'velocidad del automóvil' : 'velocidad de la camioneta') + ' en cruce mojado.</em></p>';
    $('veredicto-texto').innerHTML = txt;
    $('sello-final').hidden = !todoBien;
    $('sello-reabierto').hidden = todoBien;
    $('ficha-estado').textContent = todoBien ? 'Informe firmado · informe aprobado.' : 'Informe firmado · caso reabierto por discrepancia en las mediciones.';
    $('btn-firmar').disabled = true;
    secV.scrollIntoView({ behavior: movOk ? 'smooth' : 'auto', block: 'start' });
  }

  function nuevoExpediente() {
    gen++; t = 0; jugando = false; iconosPlay();
    C = generarCaso((Date.now() ^ (gen * 2654435761)) >>> 0);
    var slP = $('ctf-phi'); if (slP) slP.value = Math.round(C.phi);
    actualizarCtf();
    med = { R: null, th: null, d: null };
    intentos = { a: 0, b: 0, c: 0 };
    resuelto = { a: false, b: false, c: false };
    cinta = null; trans = null; dclActivo = false; herramienta = null;
    ['btn-cinta', 'btn-transportador', 'btn-sensor'].forEach(function (id) { $(id).setAttribute('aria-pressed', 'false'); });
    ['med-R', 'med-th', 'med-d'].forEach(function (id) { $(id).textContent = ' — '; $(id).style.color = ''; });
    $('med-mu').textContent = ' — ';
    $('ficha-masa').textContent = num(C.m1, 0) + ' kg';
    $('ficha-cp').textContent = num(C.m2, 0) + ' kg';
    $('ficha-dis').textContent = 'μ = ' + num(C.mu, 2) + ' (pavimento mojado)';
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
    if (herramienta === 'cinta') { cinta = null; $('her-ayuda').textContent = 'Cinta: toque un puesto topográfico (O, A, P₁, P₂) y arrastre hasta otro; al soltar se registra la diligencia (también en la toma B).'; }
    else if (herramienta === 'transportador') { trans = { brazo: 0 }; dibujar(); $('her-ayuda').textContent = 'Transportador: en el croquis de φ, arrastre el brazo amarillo hasta alinearse con la diagonal del conjunto. Al acercarse, se engancha y registra φ.'; }
    else if (herramienta === 'sensor') { $('her-ayuda').textContent = 'Sensor: haga clic sobre el vehículo de la escena para ver su DCL vivo (igual en ambas tomas).'; }
    else $('her-ayuda').textContent = 'Elige un instrumento y arrástralo sobre la escena. Los imanes lo enganchan a los puestos topográficos.';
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
      trans.brazo = Math.max(0, Math.min(180, deg(Math.atan2(g.V.y - p.sy, p.sx - g.V.x))));
      dibujar();
    } else if (herramienta === 'sensor') {
      var st = state(C, t);
      var obj = st.juntos ? st.conjunto : st.auto;
      var pc = proj(obj);
      if (Math.hypot(pc.x - p.sx, pc.y - p.sy) < 56) { dclActivo = !dclActivo; dibujar(); }
      else toast('El sensor debe apuntar a un vehículo: haga clic sobre él.');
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
      var objetivo = C.phi;   // el brazo se engancha a la diagonal del conjunto (φ)
      var ang = Math.max(0, Math.min(180, deg(Math.atan2(g.V.y - p.sy, p.sx - g.V.x))));
      if (Math.abs(ang - objetivo) < 4) ang = objetivo;
      trans.brazo = ang;
      dibujar();
    }
  }
  function alSubir() {
    if (herramienta === 'cinta' && cinta) soltarCinta();
    else if (herramienta === 'transportador' && trans) {
      if (Math.abs(trans.brazo - C.phi) < 0.05) {
        registrar('th', Math.round(C.phi * 10) / 10);
        toast('Diligencia registrada: ángulo φ = ' + num(Math.round(C.phi * 10) / 10, 1) + '° (brazo enganchado).');
      } else {
        toast('Brazo a ' + num(trans.brazo, 1) + '° · alinee con la diagonal del conjunto del croquis (φ desde la trayectoria del automóvil): el imán lo engancha al acercarse.');
      }
    }
  }
  function viaT(ev) {
    var r = $('via').getBoundingClientRect();
    var x = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width;
    jugando = false; iconosPlay();
    setT(Math.max(0, Math.min(1, x)) * C.T);
  }
  function cambiarToma() {
    toma = toma === 'A' ? 'B' : 'A';
    $('toma-chip').textContent = toma === 'A' ? 'TOMA A · CENITAL DEL CRUCE' : 'TOMA B · PICADO CORTO SOBRE LOS ESCOMBROS';
    $('btn-toma').classList.toggle('activo', toma === 'A');
    dibujar();   // el DCL vivo se conserva entre tomas
  }

  /* ---- ¿y si…?: ángulo φ en vivo (contrafáctico, no entra en el informe) ---- */
  function actualizarCtf() {
    var sl = $('ctf-phi'); if (!sl || !C) return;
    var ph = parseFloat(sl.value), r = rad(ph);
    var M = C.m1 + C.m2, vp = C.vPost;
    var v1 = M * vp * Math.cos(r) / C.m1, v2 = M * vp * Math.sin(r) / C.m2;   // componentes previas (mismo momentum)
    var dE = 0.5 * C.m1 * v1 * v1 + 0.5 * C.m2 * v2 * v2 - 0.5 * M * vp * vp;
    $('ctf-phi-v').textContent = num(ph, 0);
    $('ctf-out').innerHTML = 'v₁ = ' + num(v1, 1) + ' m/s · v₂ = ' + num(v2, 1) + ' m/s · <strong>ΔEc = ' + num(dE, 0) + ' J</strong>' +
      ' · Δ vs φ real (' + num(C.phi, 0) + '°) = ' + (dE - C.dEc >= 0 ? '+' : '') + num(dE - C.dEc, 0) + ' J.';
  }

  function init() {
    cv = $('cv'); ctx = cv.getContext('2d');
    var slCtf = $('ctf-phi'); if (slCtf) slCtf.addEventListener('input', actualizarCtf);
    function medirLienzo() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth; H = Math.max(360, Math.min(460, Math.round(W * 0.56)));
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.height = H + 'px';
      dibujar();
    }
    window.addEventListener('resize', medirLienzo);

    $('btn-toma').addEventListener('click', cambiarToma);
    $('btn-play').addEventListener('click', function () {
      if (t >= C.T) t = 0;
      jugando = !jugando; ultimo = 0; iconosPlay();
      if (jugando) raf = requestAnimationFrame(tic); else cancelAnimationFrame(raf);
    });
    $('btn-reset-t').addEventListener('click', function () { jugando = false; iconosPlay(); setT(0); });
    Array.prototype.forEach.call(document.querySelectorAll('.btn-velo'), function (b) {
      if (!b.getAttribute('data-velo')) return;
      b.addEventListener('click', function () {
        velo = parseFloat(b.getAttribute('data-velo'));
        Array.prototype.forEach.call(document.querySelectorAll('.btn-velo'), function (o) {
          if (o.getAttribute('data-velo')) o.classList.toggle('activo', o === b);
        });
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
    var slP = $('ctf-phi'); if (slP) slP.value = Math.round(C.phi);
    actualizarCtf();
    $('ficha-masa').textContent = num(C.m1, 0) + ' kg';
    $('ficha-cp').textContent = num(C.m2, 0) + ' kg';
    $('ficha-dis').textContent = 'μ = ' + num(C.mu, 2) + ' (pavimento mojado)';
    medirLienzo();
  }

  /* ---------------- hook mínimo de QA (solo lectura para el arnés) ----------------
     ojo: med = {R, th, d} = (d de arrastre O→A, φ del transportador, W de frenada P₁→P₂).
     corte().th = ángulo del BRAZO del transportador (φ) — la convención que el arnés
     usa para posicionar el arrastre. */
  window.__caso05 = {
    med: function () { return { R: med.R, th: med.th, d: med.d }; },
    imanesPx: function () { return imanes().map(function (M2) { var p = proj(M2); return { id: M2.id, x: p.x, y: p.y }; }); },
    corte: function () { var g = geomCorte(); return { V: { x: g.V.x, y: g.V.y }, r: Math.max(6, Math.min(46, g.L * 0.4)), th: C.phi }; },
    esperados: function () { return esperados(); },
    caso: function () {
      return {
        d: C.d, phi: C.phi, W: C.W, mu: C.mu, m1: C.m1, m2: C.m2,
        vPost: C.vPost, v1: C.v1, v2: C.v2, dEc: C.dEc, T: C.T, t1: C.t1
      };
    },
    firmado: function () { return !$('sec-veredicto').hidden; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
