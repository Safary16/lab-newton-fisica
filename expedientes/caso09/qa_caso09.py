#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""QA automatizado del Caso 09 «El disparo del polígono» — flujo completo de operador.
25 checks POR SEMILLA:
  · 19 de flujo principal en escritorio (1366×768): barril, diligencias, pistas, DCL vivo, veredicto y reabrir;
  · 2 de remesura (página nueva): φ desviado → cotejo discrepa con «Dónde se desvió»; y dos errores → 4 niveles;
  · 4 en móvil (390×844).
Semillas: 1 y 2024. Capturas y resumen en expedientes/caso09/qa/20261213/seed-<s>/.
Resumen combinado en expedientes/caso09/qa/20261213/resumen_qa.json.
Coordenadas: siempre se leen los hooks DESPUÉS de hacer scroll al elemento.
Uso: python3 expedientes/caso09/qa_caso09.py   (sin -I: Playwright vive en el site de usuario)"""
import json
import math
import os

from playwright.sync_api import sync_playwright

BASE = "file:///home/shonores/lab-newton/expedientes/caso09/caso09.html"
DIR = os.path.dirname(os.path.abspath(__file__))
FECHA = "20261213"
RAIZ = os.path.join(DIR, "qa", FECHA)
SEMILLAS = [1, 2024]
DESK = (1366, 768)
MOVIL = (390, 844)


def coma(x, nd=3):
    return ("%.*f" % (nd, x)).replace(".", ",")


def arrastre(pg, p0, p1, pasos=8):
    pg.mouse.move(p0["x"], p0["y"])
    pg.mouse.down()
    pg.mouse.move(p1["x"], p1["y"], steps=pasos)
    pg.mouse.up()
    pg.wait_for_timeout(120)


def en_vista(pg, sel):
    pg.locator(sel).scroll_into_view_if_needed()
    pg.wait_for_timeout(200)


def hook(pg, expr):
    return pg.evaluate("window.__caso09." + expr)


def imanes(pg):
    en_vista(pg, "#cv")
    return {m["id"]: m["p"] for m in hook(pg, "imanesCliente()")}


def med(pg):
    return hook(pg, "med()")


def parte(pg, letra, valor):
    pg.fill("#in-" + letra, valor)
    pg.click("button.btn-entregar[data-parte='%s']" % letra)
    pg.wait_for_timeout(200)
    return pg.text_content("#fb-" + letra) or ""


def diligencias_basicas(pg, C):
    """L (cinta O→A), m_b (balanza) y φ (transportador en planta, valor oficial)."""
    pg.click("#btn-cinta")
    im = imanes(pg)
    arrastre(pg, im["O"], im["A"])
    en_vista(pg, "#balanza")
    arrastre(pg, hook(pg, "cartuchoCentro()"), hook(pg, "platilloCentro()"))
    pg.click("#btn-transportador")
    en_vista(pg, "#cv")
    pt = hook(pg, "transportadorCliente('pl')")
    arrastre(pg, pt, pt, pasos=1)


def correr_semilla(navegador, seed):
    checks = []
    errores = []
    out = os.path.join(RAIZ, "seed-%d" % seed)
    os.makedirs(out, exist_ok=True)

    def ck(nombre, ok, detalle=""):
        checks.append({"check": nombre, "ok": bool(ok), "detalle": str(detalle)[:160]})
        print(("OK  " if ok else "KO  ") + "s%d · " % seed + nombre + ((" · " + str(detalle)[:120]) if detalle else ""))

    def nueva(vp, tag):
        pg = navegador.new_page(viewport={"width": vp[0], "height": vp[1]})
        pg.set_default_timeout(7000)
        pg.on("console", lambda m: errores.append("s%d %s console.error: %s" % (seed, tag, m.text[:140])) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errores.append("s%d %s pageerror: %s" % (seed, tag, str(e)[:140])))
        pg.goto(BASE + "?seed=%d" % seed)
        pg.wait_for_timeout(700)
        return pg

    # ================= ESCRITORIO 1366×768: flujo principal (19) =================
    pg = nueva(DESK, "desk")
    # 1
    ck("desktop · motor del caso cargado", pg.evaluate("typeof window.__caso09") == "object")
    C = hook(pg, "caso()")
    # 2
    ck("desktop · caso en rango de diseño (θmáx ∈ [15°,75°]) y semilla registrada",
       15 <= C["th"] <= 75 and C["seed"] == seed, "θmáx=%.2f° seed=%s" % (C["th"], C["seed"]))
    pg.screenshot(path=os.path.join(out, "desk-01-frente.png"))

    # 3
    t0 = pg.text_content("#lect-t")
    pg.focus("#via")
    for _ in range(24):
        pg.keyboard.press("ArrowRight")
    pg.wait_for_timeout(150)
    t1 = pg.text_content("#lect-t")
    ck("desktop · barril avanza con scrub de teclado", t1 != t0, t1)
    pg.screenshot(path=os.path.join(out, "desk-02-barril.png"))

    # 4
    fases = set()
    for f in (0.2, 0.6, 0.9):
        en_vista(pg, "#via")
        v = hook(pg, "viaCliente(%s)" % f)
        pg.mouse.click(v["x"], v["y"])
        pg.wait_for_timeout(120)
        fases.add(hook(pg, "estado()")["fase"])
    ck("desktop · el barril recorre vuelo → impacto/subida",
       "vuelo" in fases and bool(fases & {"impacto", "subida", "cima", "bajada"}), ",".join(sorted(fases)))

    # 5
    ck("desktop · informe bloqueado antes de las diligencias",
       pg.evaluate("document.getElementById('pep').hidden") and not pg.evaluate("document.getElementById('pep-candado').hidden"))

    # 6-8 diligencias
    pg.click("#btn-cinta")
    im = imanes(pg)
    arrastre(pg, im["O"], im["A"])
    m = med(pg)
    ck("desktop · diligencia L (cinta O→A)", m["L"] == C["L"], "L=%s m (oficial %s)" % (m["L"], C["L"]))

    en_vista(pg, "#balanza")
    arrastre(pg, hook(pg, "cartuchoCentro()"), hook(pg, "platilloCentro()"))
    m = med(pg)
    ck("desktop · diligencia m_b (balanza)", m["mb"] == C["mb_g"], "m_b=%s g" % m["mb"])

    pg.click("#btn-transportador")
    en_vista(pg, "#cv")
    pt = hook(pg, "transportadorCliente('pl')")
    arrastre(pg, pt, pt, pasos=1)
    m = med(pg)
    ck("desktop · diligencia φ (transportador en planta, lectura exacta)", m["phi"] == C["phi"],
       "φ=%s° (oficial %s°)" % (m["phi"], C["phi"]))

    # 9
    pa = hook(pg, "transportadorCliente('al')")
    arrastre(pg, pa, pa, pasos=1)
    bloqueada = med(pg)["th"] is None
    pep_ok = not pg.evaluate("document.getElementById('pep').hidden")
    pv_ok = pg.evaluate("document.getElementById('p-v') === null && /km\\/h/.test(document.getElementById('p-vkmh').textContent)")
    ck("desktop · informe liberado tras 3/3 diligencias; enunciado sólo en km/h", pep_ok and pv_ok)
    pg.screenshot(path=os.path.join(out, "desk-03-mediciones.png"))

    # 10
    ck("desktop · partes (b) y (c) bloqueadas hasta resolver (a)",
       pg.evaluate("document.getElementById('in-b').disabled") and pg.evaluate("document.getElementById('in-c').disabled"))

    E = hook(pg, "esperados()")
    # 11 error típico + nivel 1 automático
    mal = E["a"] / math.cos(math.radians(C["phi"]))
    fb = parte(pg, "a", coma(mal))
    nivel1 = pg.evaluate("document.querySelectorAll('#pistas-a p.pista').length") == 1 and \
        "Nivel 1 de 4" in (pg.text_content("#pistas-a") or "")
    ck("desktop · error típico (a) «Casi…» y revela nivel 1 automáticamente", "Casi" in fb and nivel1, fb[:60])

    # 12 pista avanza a nivel 2
    pg.click("button.btn-pista[data-parte='a']")
    pg.wait_for_timeout(120)
    ck("desktop · pista (a) avanza al nivel 2 de 4 (Ecuaciones)", "Nivel 2 de 4" in (pg.text_content("#pistas-a") or ""))

    # 13
    fb = parte(pg, "a", coma(E["a"]))
    ck("desktop · parte (a) ω₀ correcta", "Correcto" in fb, fb[:60])

    # 14
    fb = parte(pg, "b", coma(E["b"], 2))
    ck("desktop · parte (b) θmáx correcta", "Correcto" in fb, fb[:60])

    # 15 marca θ bloqueada antes de (b) y registrada tras (b)
    en_vista(pg, "#cv")
    pa = hook(pg, "transportadorCliente('al')")
    arrastre(pg, pa, pa, pasos=1)
    th = med(pg)["th"]
    ck("desktop · marca θ: bloqueada antes de (b) y registrada tras (b)",
       bloqueada and th is not None and abs(th - C["th"]) <= 0.1,
       "antes bloqueada=%s · marca=%s° (oficial %s°)" % (bloqueada, th, C["th"]))

    # 16
    fb = parte(pg, "c", coma(E["c"], 1))
    ck("desktop · parte (c) ΔEc correcta y ΔEc < 0 (choque inelástico)", "Correcto" in fb and E["c"] < 0, "ΔEc=%.1f J" % E["c"])

    # 17 DCL vivo con sensor de fuerzas
    en_vista(pg, "#via")
    v = hook(pg, "viaCliente(0.7)")
    pg.mouse.click(v["x"], v["y"])
    pg.wait_for_timeout(120)
    pg.click("#btn-sensor")
    pg.wait_for_timeout(120)
    act1 = hook(pg, "dclActivo()")
    d1 = hook(pg, "dcl()")
    txt1 = pg.text_content("#dcl-lectura") or ""
    en_vista(pg, "#via")
    v2 = hook(pg, "viaCliente(0.92)")
    pg.mouse.click(v2["x"], v2["y"])
    pg.wait_for_timeout(120)
    d2 = hook(pg, "dcl()")
    txt2 = pg.text_content("#dcl-lectura") or ""
    en_vista(pg, "#cv")
    bl = hook(pg, "bloqueCliente()")
    arrastre(pg, bl, bl, pasos=1)
    act2 = hook(pg, "dclActivo()")
    ok_dcl = (act1 and d1 is not None and d2 is not None and d1["th"] != d2["th"] and txt1 != txt2
              and d1["Rr"] < 0 and 9.5 < d1["W"] / (C["Mv"] + C["Mb"] + C["mb_g"] / 1000) < 10 and "N" in txt1 and act2 is False)
    ck("desktop · DCL vivo: cambia con el barril, da magnitudes (W, R_r<0) y el sensor conmuta al clic",
       ok_dcl, "Rr=%s N · W=%s N · clic-bloque activo=%s" % (round(d1["Rr"], 2) if d1 else None, round(d1["W"], 2) if d1 else None, act2))
    arrastre(pg, bl, bl, pasos=1)          # reactiva el DCL para la captura (sin afectar el check)
    pg.wait_for_timeout(120)
    pg.locator("#cv").screenshot(path=os.path.join(out, "desk-04-dcl.png"))
    pg.click("#btn-transportador")

    # 18 firmar con sello final
    en_vista(pg, "#cv")
    habil = not pg.evaluate("document.getElementById('btn-firmar').disabled")
    pg.click("#btn-firmar")
    pg.wait_for_timeout(300)
    fh = pg.evaluate("document.getElementById('sello-final').hidden")
    rh = pg.evaluate("document.getElementById('sello-reabierto').hidden")
    ck("desktop · firmar habilitado y veredicto con sello final (cotejo dentro de tolerancia)",
       habil and (not fh) and rh, "habil=%s final_hidden=%s reab_hidden=%s · %s" % (habil, fh, rh, (pg.text_content("#veredicto-texto") or "")[:150]))
    pg.screenshot(path=os.path.join(out, "desk-05-veredicto.png"), full_page=True)

    # 19 reabrir
    pg.click("#btn-reabrir")
    pg.wait_for_timeout(300)
    ck("desktop · reabrir regenera (generación 2)", "generación 2" in (pg.text_content("#gen-exp") or ""))
    pg.close()

    # ================= REMESURA: página nueva (2) =================
    # 20: φ desviado 4° → cotejo discrepa, explicación «Dónde se desvió», sello reabierto
    pg = nueva(DESK, "desk-remesura")
    C = hook(pg, "caso()")
    pg.click("#btn-cinta")
    im = imanes(pg)
    arrastre(pg, im["O"], im["A"])
    en_vista(pg, "#balanza")
    arrastre(pg, hook(pg, "cartuchoCentro()"), hook(pg, "platilloCentro()"))
    desv = C["phi"] + 4
    pg.click("#btn-transportador")
    en_vista(pg, "#cv")
    pdesv = hook(pg, "puntoPl(%s)" % desv)
    arrastre(pg, pdesv, pdesv, pasos=1)
    m = med(pg)
    Ed = hook(pg, "esperados()")
    parte(pg, "a", coma(Ed["a"]))
    parte(pg, "a", coma(Ed["a"]))  # no-op si ya resuelta; garantiza estado
    parte(pg, "b", coma(Ed["b"], 2)) if pg.evaluate("!document.getElementById('in-b').disabled") else None
    pa = hook(pg, "transportadorCliente('al')")
    en_vista(pg, "#cv")
    arrastre(pg, hook(pg, "transportadorCliente('al')"), hook(pg, "transportadorCliente('al')"), pasos=1)
    parte(pg, "c", coma(Ed["c"], 1)) if pg.evaluate("!document.getElementById('in-c').disabled") else None
    pg.click("#btn-firmar")
    pg.wait_for_timeout(300)
    vt = pg.text_content("#veredicto-texto") or ""
    ok_rem = (m["phi"] == desv and "Dónde se desvió" in vt and "discrepa" in vt and "cos φ" in vt and pg.is_visible("#sello-reabierto") and not pg.is_visible("#sello-final"))
    ck("remesura · φ desviado (φ=%s° vs oficial %s°) → cotejo discrepa, «Dónde se desvió» y sello reabierto" % (desv, C["phi"]), ok_rem, vt[vt.find("Dónde"):vt.find("Dónde") + 90] if "Dónde" in vt else "sin explicación")
    pg.screenshot(path=os.path.join(out, "remes-01-veredicto.png"), full_page=True)
    pg.close()

    # 21: dos respuestas erróneas → las cuatro etapas completas
    pg = nueva(DESK, "desk-pistas")
    C = hook(pg, "caso()")
    diligencias_basicas(pg, C)
    E = hook(pg, "esperados()")
    parte(pg, "a", coma(E["a"] * 1.37))
    parte(pg, "a", coma(E["a"] * 0.61))
    n4 = pg.evaluate("document.querySelectorAll('#pistas-a p.pista').length")
    txt4 = pg.text_content("#pistas-a") or ""
    ck("remesura · dos respuestas erróneas muestran las 4 etapas (DCL, ecuaciones, despeje, numérico)",
       n4 == 4 and all(s in txt4 for s in ("Nivel 1 de 4", "Nivel 2 de 4", "Nivel 3 de 4", "Nivel 4 de 4")), "etapas=%s" % n4)
    en_vista(pg, "#parte-a")
    pg.locator("#parte-a").screenshot(path=os.path.join(out, "remes-02-pistas.png"))
    pg.close()

    # ================= MÓVIL 390×844 (4) =================
    pg = nueva(MOVIL, "movil")
    # 22
    ck("movil · sin desbordamiento horizontal",
       pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
    pg.screenshot(path=os.path.join(out, "movil-01-frente.png"))

    # 23
    en_vista(pg, "#via")
    v = hook(pg, "viaCliente(0.45)")
    pg.mouse.click(v["x"], v["y"])
    pg.wait_for_timeout(150)
    tm = hook(pg, "estado()")["t"]
    ck("movil · barril responde al toque", tm > 0.5, "t=%.2f s" % tm)

    # 24
    pg.click("#btn-cinta")
    im = imanes(pg)
    arrastre(pg, im["O"], im["A"])
    m = med(pg)
    ck("movil · cinta registra L", m["L"] is not None and abs(m["L"] - C["L"]) <= 0.05, "L=%s m" % m["L"])

    # 25
    en_vista(pg, "#balanza")
    arrastre(pg, hook(pg, "cartuchoCentro()"), hook(pg, "platilloCentro()"))
    m = med(pg)
    ck("movil · balanza registra m_b", m["mb"] == C["mb_g"], "m_b=%s g" % m["mb"])
    pg.screenshot(path=os.path.join(out, "movil-02-mediciones.png"), full_page=True)
    pg.close()

    resumen = {"checks": checks, "errores_consola": errores}
    with open(os.path.join(out, "resumen_qa.json"), "w", encoding="utf-8") as f:
        json.dump(resumen, f, ensure_ascii=False, indent=1)
    return checks, errores


def run():
    os.makedirs(RAIZ, exist_ok=True)
    todos, errs = [], []
    with sync_playwright() as p:
        navegador = p.chromium.launch()
        for s in SEMILLAS:
            ch, er = correr_semilla(navegador, s)
            todos += [dict(c, check="s%d · %s" % (s, c["check"])) for c in ch]
            errs += er
        navegador.close()
    with open(os.path.join(RAIZ, "resumen_qa.json"), "w", encoding="utf-8") as f:
        json.dump({"checks": todos, "errores_consola": errs}, f, ensure_ascii=False, indent=1)
    malos = [c["check"] for c in todos if not c["ok"]]
    print(json.dumps({"total": len(todos), "ok": len(todos) - len(malos), "ko": malos, "errores_consola": errs[:8]}, ensure_ascii=False))
    return 1 if (malos or errs) else 0


if __name__ == "__main__":
    raise SystemExit(run())
