#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Verificación INDEPENDIENTE del Caso 09 (no reutiliza el código JS).
Simbólico (SymPy): límites v_b→0, m_b→0, φ→90°, I_f, signo de ΔEc.
Numérico (random, stdlib): 300 casos muestreados aparte con sus propios rangos.
Uso: python3 -I expedientes/caso09/verif_caso09_py.py   (exit 0 si todo verde)"""
import math
import random
import sys

import sympy as sp

g = 9.8
ok, ko = 0, 0


def check(nombre, fn):
    global ok, ko
    try:
        fn()
        ok += 1
        print("OK  " + nombre)
    except AssertionError as e:
        ko += 1
        print("KO  " + nombre + " · " + str(e))


# ---------- simbólico ----------
Mv, L, Mb, mb, v, phi = sp.symbols("M_v L M_b m_b v phi", positive=True)
If = sp.Rational(1, 3) * Mv * L**2 + (Mb + mb) * L**2
w0 = mb * v * sp.cos(phi) * L / If
Erot = sp.Rational(1, 2) * If * w0**2
Ub = Mv * g * L / 2 + (Mb + mb) * g * L
cos_th = 1 - Erot / Ub
dE = Erot - sp.Rational(1, 2) * mb * v**2


def t_v0():
    assert sp.simplify(w0.subs(v, 0)) == 0, "ω₀ no tiende a 0"
    assert sp.simplify(cos_th.subs(v, 0) - 1) == 0, "θ no tiende a 0"


def t_mb0():
    assert sp.simplify(If.subs(mb, 0) - (sp.Rational(1, 3) * Mv * L**2 + Mb * L**2)) == 0, "I_f ≠ I del armazón"
    assert sp.simplify(cos_th.subs(mb, 0) - 1) == 0, "θ no tiende a 0 con m_b→0"


def t_phi90():
    assert sp.simplify(sp.cos(sp.pi / 2)) == 0
    assert sp.simplify(w0.subs(phi, sp.pi / 2)) == 0, "ω₀ ≠ 0 con φ=90°"
    assert sp.simplify(cos_th.subs(phi, sp.pi / 2) - 1) == 0, "θ ≠ 0 con φ=90°"


def t_dE_neg():
    # ΔEc < 0 ⇔ Erot < ½ m_b v² ⇔ m_b·L²·cos²φ < I_f  (todo positivo)
    lhs = sp.simplify(Erot - sp.Rational(1, 2) * mb * v**2)
    # cota: (m_b L cosφ)²/(2 I_f) ≤ m_b/2 · v² ⇔ m_b L² cos²φ ≤ I_f
    diff = sp.simplify(If - mb * L**2 * sp.cos(phi)**2)
    assert sp.simplify(diff - (sp.Rational(1, 3) * Mv * L**2 + Mb * L**2 + mb * L**2 * (1 - sp.cos(phi)**2))) == 0, "álgebra de la cota"
    # numérico simbólico: positivo para valores físicos
    val = dE.subs({Mv: 1.5, L: 1.2, Mb: 3, mb: 0.02, v: 425, phi: 0})
    assert float(val) < 0, "ΔEc no negativo"
    assert float(diff.subs({Mv: 1.5, L: 1.2, Mb: 3, mb: 0.02, phi: 0})) > 0


def t_referencia():
    vals = {Mv: 1.5, L: 1.2, Mb: 3, mb: 0.02, v: 425, phi: 0}
    If_n = float(If.subs(vals))
    w_n = float(w0.subs(vals))
    th_n = math.degrees(math.acos(float(cos_th.subs(vals))))
    dE_n = float(dE.subs(vals))
    assert abs(If_n - 5.0688) < 1e-6, If_n
    assert abs(w_n - 2.0122) < 1e-3, w_n
    assert abs(th_n - 39.7) < 0.2, th_n
    assert abs(dE_n - (10.26 - 1806.25)) < 0.2, dE_n


# ---------- numérico: 300 semillas propias ----------
RANGOS = {
    "Mv": (1.2, 1.8, 0.1), "L": (1.0, 1.4, 0.1), "Mb": (2.5, 4.0, 0.5),
    "mb_g": (15, 30, 1), "vkmh": (1260, 1800, 36), "phi": (0, 35, 5),
}


def muestra(rng):
    out = {}
    for k, (a, b, p) in RANGOS.items():
        n = int(round((b - a) / p)) + 1
        out[k] = a + p * rng.randrange(n)
    return out


def caso_num(d):
    Mv_, L_, Mb_, mb_ = d["Mv"], d["L"], d["Mb"], d["mb_g"] / 1000
    v_ = d["vkmh"] / 3.6
    c = math.cos(math.radians(d["phi"]))
    If_ = Mv_ * L_**2 / 3 + (Mb_ + mb_) * L_**2
    w_ = mb_ * v_ * c * L_ / If_
    Erot_ = 0.5 * If_ * w_**2
    Ub_ = Mv_ * g * L_ / 2 + (Mb_ + mb_) * g * L_
    th_ = math.degrees(math.acos(1 - Erot_ / Ub_))
    dE_ = Erot_ - 0.5 * mb_ * v_**2
    return w_, th_, dE_


def t_300():
    rng = random.Random(20261213)
    n_ok, n_rech, thmin, thmax = 0, 0, 1e9, -1e9
    seeds_done = 0
    while seeds_done < 300:
        d = muestra(rng)
        w_, th_, dE_ = caso_num(d)
        assert math.isfinite(th_), "θ no finito"
        assert dE_ < 0, "ΔEc ≥ 0"
        assert w_ > 0, "ω₀ ≤ 0"
        if 15 <= th_ <= 75:
            seeds_done += 1
            n_ok += 1
            thmin, thmax = min(thmin, th_), max(thmax, th_)
        else:
            n_rech += 1
            assert 0 < th_ < 90, "θ fuera de (0,90)"
    print("     · 300 semillas independientes: θ ∈ [%.1f°, %.1f°] · rechazos fuera de [15°,75°] en muestreo: %d" % (thmin, thmax, n_rech))


check("SymPy · límite v_b → 0 ⇒ ω₀, θ → 0", t_v0)
check("SymPy · límite m_b → 0 ⇒ θ → 0 e I_f → I del armazón", t_mb0)
check("SymPy · límite φ → 90° ⇒ ω₀ = 0 y θ = 0", t_phi90)
check("SymPy · cota de ΔEc: I_f − m_b·L²·cos²φ > 0 ⇒ ΔEc < 0", t_dE_neg)
check("Referencia a mano (M_v=1,5 L=1,2 M_b=3,0 m_b=20 g v=425 φ=0)", t_referencia)
check("Muestreo propio · 300 casos: θ ∈ (0°,90°), ΔEc < 0, ω₀ > 0", t_300)

print("\nRESULTADO: %d verdes · %d rojos" % (ok, ko))
sys.exit(1 if ko else 0)
