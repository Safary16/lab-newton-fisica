#!/usr/bin/env node
/* Verificación matemática del Caso 09 «El disparo del polígono».
   Uso: node expedientes/caso09/verif_caso09.js   (exit 0 si todo verde) */
'use strict';
const assert = require('assert');
const path = require('path');
const M = require(path.join(__dirname, 'caso09_modelo.js'));

let ok = 0, ko = 0;
function check(nombre, fn) {
  try { fn(); ok++; console.log('OK  ' + nombre); }
  catch (e) { ko++; console.log('KO  ' + nombre + ' · ' + e.message); }
}
const cerca = (a, b, tol) => Math.abs(a - b) <= tol;
const base = { Mv: 1.5, L: 1.2, Mb: 3.0, mb: 0.020, v: 425, phi: 0 };

// 1) Límite v_b → 0 ⇒ ω₀ → 0 y θ → 0
check('límite v_b → 0 ⇒ ω₀ → 0 y θ_máx → 0', () => {
  const c = M.calc({ ...base, v: 1e-9 });
  assert(c.w0 < 1e-9, 'ω₀=' + c.w0);
  assert(c.th < 1e-6, 'θ=' + c.th);
});

// 2) Límite m_b → 0 ⇒ θ → 0 e I_f → I del armazón (varilla + bloque)
check('límite m_b → 0 ⇒ θ → 0 e I_f → (1/3)M_v·L² + M_b·L²', () => {
  const c = M.calc({ ...base, mb: 1e-9 });
  const Iarma = (1 / 3) * base.Mv * base.L ** 2 + base.Mb * base.L ** 2;
  assert(cerca(c.If, Iarma, 1e-6), 'I_f=' + c.If + ' vs ' + Iarma);
  assert(c.th < 1e-3, 'θ=' + c.th);
});

// 3) Límite φ → 90° ⇒ componente perpendicular nula ⇒ θ → 0
check('límite φ → 90° ⇒ θ → 0 (componente perpendicular nula)', () => {
  const c = M.calc({ ...base, phi: 90 });
  assert(Math.abs(c.c) < 1e-12, 'cos90=' + c.c);
  assert(c.th < 1e-6, 'θ=' + c.th);
  assert(c.w0 < 1e-12, 'ω₀=' + c.w0);
});

// 4) Momento angular del impacto: m_b·v·cosφ·L = I_f·ω₀ (reconstrucción independiente)
check('L conservado en el impacto: m_b·v·cosφ·L = I_f·ω₀', () => {
  for (const phi of [0, 10, 25, 35]) {
    const c = M.calc({ ...base, phi });
    const Lantes = base.mb * base.v * Math.cos(phi * Math.PI / 180) * base.L;
    assert(cerca(Lantes, c.If * c.w0, 1e-9), 'φ=' + phi);
  }
});

// 5) Energía de la subida: ½·I_f·ω₀² = Ub·(1 − cos θ)
check('energía mecánica en la subida: ½·I_f·ω₀² = Ub·(1 − cosθ)', () => {
  const c = M.calc(base);
  const lhs = 0.5 * c.If * c.w0 ** 2;
  const rhs = c.Ub * (1 - Math.cos(c.th * Math.PI / 180));
  assert(cerca(lhs, rhs, 1e-9), lhs + ' vs ' + rhs);
});

// 6) ΔEc del choque SIEMPRE < 0 (y se verifica sobre un barrido denso)
check('ΔEc del choque < 0 en barrido denso (φ, v, m_b, L)', () => {
  let n = 0;
  for (let phi = 0; phi <= 89; phi += 1)
    for (let v = 100; v <= 800; v += 50)
      for (const mb of [0.001, 0.015, 0.030, 0.2])
        for (const L of [0.5, 1.0, 1.4]) {
          const c = M.calc({ Mv: 1.2, L, Mb: 2.5, mb, v, phi });
          assert(c.dE < 0, 'ΔEc≥0 en φ=' + phi + ' v=' + v + ' mb=' + mb + ' L=' + L);
          n++;
        }
  assert(n > 10000);
});

// 7) Monotonía física: más φ ⇒ menos θ ; más v ⇒ más θ (en el rango)
check('monotonía: θ decrece con φ y crece con v', () => {
  let prev = Infinity;
  for (let phi = 0; phi <= 80; phi += 5) {
    const c = M.calc({ ...base, phi });
    assert(c.th <= prev + 1e-12, 'no monótona en φ=' + phi);
    prev = c.th;
  }
  let pv = -Infinity;
  for (let v = 50; v <= 500; v += 25) {
    const c = M.calc({ ...base, v, mb: 0.005 });
    assert(c.th >= pv - 1e-12, 'no monótona en v=' + v);
    pv = c.th;
  }
});

// 8) Valor de referencia a mano (semilla de ejemplo del informe)
check('valor de referencia a mano: M_v=1,5 L=1,2 M_b=3,0 m_b=20 g v=425 φ=0', () => {
  const c = M.calc(base);
  // I_f = 0,5·... (1/3·1,5·1,44 = 0,72) + 3,02·1,44 = 4,3488 ⇒ I_f = 5,0688
  assert(cerca(c.If, 5.0688, 1e-4), 'I_f=' + c.If);
  // ω₀ = 0,02·425·1,2/5,0688 = 2,0122
  assert(cerca(c.w0, 2.0122, 1e-3), 'ω₀=' + c.w0);
  // θ ≈ 39,7°
  assert(cerca(c.th, 39.7, 0.2), 'θ=' + c.th);
  // ΔEc = ½·I·ω² − ½·m·v² ≈ 10,26 − 1806,25
  assert(cerca(c.dE, 10.26 - 1806.25, 0.2), 'ΔEc=' + c.dE);
});

// 9) 300 semillas de los rangos: coherencia y ventana de θ
check('300 semillas: θ ∈ (0°,90°), ventana [15°,75°], ΔEc<0, ω₀>0', () => {
  let rech = 0, rechMax = 0, minTh = 1e9, maxTh = -1e9, minE = 1e9, maxE = -1e9;
  for (let s = 1; s <= 300; s++) {
    const C = M.generarCaso(s);
    assert(C.th > 0 && C.th < 90, 'seed ' + s + ' θ=' + C.th);
    assert(C.th >= M.TH_MIN && C.th <= M.TH_MAX, 'seed ' + s + ' fuera de ventana θ=' + C.th);
    assert(C.dE < 0 && C.w0 > 0, 'seed ' + s);
    assert(C.Mv >= 1.2 && C.Mv <= 1.8 && C.L >= 1.0 && C.L <= 1.4, 'seed ' + s + ' rango geom');
    assert(C.Mb >= 2.5 && C.Mb <= 4.0 && C.mb_g >= 15 && C.mb_g <= 30, 'seed ' + s + ' rango masas');
    assert(C.vkmh / 3.6 >= 350 - 1e-9 && C.vkmh / 3.6 <= 500 + 1e-9, 'seed ' + s + ' rango v');
    assert(C.phi >= 10 && C.phi <= 35, 'seed ' + s + ' rango φ');
    rech += C.rechazos;
    rechMax = Math.max(rechMax, C.rechazos);
    minTh = Math.min(minTh, C.th); maxTh = Math.max(maxTh, C.th);
    minE = Math.min(minE, C.dE); maxE = Math.max(maxE, C.dE);
  }
  console.log('     · rechazos totales ' + rech + ' (máx por semilla ' + rechMax + ') · θ ∈ [' +
    minTh.toFixed(1) + '°, ' + maxTh.toFixed(1) + '°] · ΔEc ∈ [' + minE.toFixed(0) + ', ' + maxE.toFixed(0) + '] J');
});

// 10) Determinismo: misma semilla ⇒ mismo caso
check('determinismo: misma semilla ⇒ mismo caso', () => {
  const a = M.generarCaso(4242), b = M.generarCaso(4242);
  assert(a.w0 === b.w0 && a.th === b.th && a.dE === b.dE);
});

// 11) Distinguibilidad: ningún error típico queda a menos de UMBRAL_DIST del valor correcto
check('300 semillas: errores típicos distinguibles (≥ ' + (M.UMBRAL_DIST * 100).toFixed(1) + '% del correcto)', () => {
  for (let s = 1; s <= 300; s++) {
    const C = M.generarCaso(s);
    assert(M.distinguible(Object.assign({}, C)), 'seed ' + s + ' con error típico indistinguible');
  }
});

console.log('\nRESULTADO: ' + ok + ' verdes · ' + ko + ' rojos');
process.exit(ko ? 1 : 0);
