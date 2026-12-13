#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""QA automatizado del Caso 04 (Expedientes) — flujo completo de operador.
Recorre: frente, barril de tiempo, herramientas, las 3 diligencias con arrastre real
sobre los imanes, informe pericial encadenado (a→b→c), firma y veredicto.
Capturas en expedientes/caso04/qa/. Salida: resumen JSON + exit 0 si todo OK.
Uso: python3 expedientes/caso03/qa_caso03.py"""
import json
import os

from playwright.sync_api import sync_playwright

URL = "file:///home/shonores/lab-newton/expedientes/caso04/caso04.html"
OUT = "/home/shonores/lab-newton/expedientes/caso04/qa/"
os.makedirs(OUT, exist_ok=True)

checks = []
errores = []


def ck(nombre, ok, detalle=""):
    checks.append({"check": nombre, "ok": bool(ok), "detalle": str(detalle)[:160]})
    print(("OK  " if ok else "KO  ") + nombre + ((" · " + str(detalle)[:120]) if detalle else ""))


def coma(x):
    return ("%.3f" % x).replace(".", ",")


def arrastre(pg, box, p0, p1):
    """Arrastre de puntero sobre el canvas (coords de página)."""
    pg.mouse.move(box["x"] + p0["x"], box["y"] + p0["y"])
    pg.mouse.down()
    pg.mouse.move(box["x"] + p1["x"], box["y"] + p1["y"], steps=8)
    pg.mouse.up()
    pg.wait_for_timeout(120)


def diligencias(pg):
    pg.locator("#cv").scroll_into_view_if_needed()
    pg.wait_for_timeout(200)
    box = pg.locator("#cv").bounding_box()
    im = {m["id"]: m for m in pg.evaluate("window.__caso04.imanesPx()")}
    # 1) radio R: cinta O → A
    pg.click("#btn-cinta")
    arrastre(pg, box, im["O"], im["A"])
    # 2) huellas d: cinta P1 → P2
    arrastre(pg, box, im["P1"], im["P2"])
    # 3) peralte θ: transportador enganchado a la pendiente del corte
    g = pg.evaluate("window.__caso04.corte()")
    import math
    ang = math.radians(g["th"])
    diana = {"x": g["V"]["x"] + math.cos(ang) * 30, "y": g["V"]["y"] - math.sin(ang) * 30}
    pg.click("#btn-transportador")
    arrastre(pg, box, diana, diana)
    return pg.evaluate("window.__caso04.med()")


def parte(pg, letra, campos):
    for cid, val in campos:
        pg.fill("#" + cid, val)
    pg.click("button.btn-entregar[data-parte='%s']" % letra)
    pg.wait_for_timeout(200)
    return (pg.text_content("#fb-" + letra) or "")


SL_CTF, MIN_CTF, MAX_CTF = "ctf-m2", 95, 150   # contrafáctico A8 de este caso


def ctf_en_vivo(pg, slider, valor):
    """Mueve el slider del contrafáctico (A8) y devuelve el texto del delta en vivo."""
    return pg.evaluate("([id, v]) => { const s = document.getElementById(id); s.value = v; s.dispatchEvent(new Event('input')); return document.getElementById('ctf-out').textContent; }", [slider, valor])


def run():
    with sync_playwright() as p:
        navegador = p.chromium.launch()
        for nombre, vw, vh in (("desktop", 1440, 900), ("movil", 390, 844)):
            pg = navegador.new_page(viewport={"width": vw, "height": vh})
            pg.set_default_timeout(7000)
            pg.on("console", lambda m, n=nombre: errores.append(f"{n} console.error: {m.text[:140]}") if m.type == "error" else None)
            pg.on("pageerror", lambda e, n=nombre: errores.append(f"{n} pageerror: {str(e)[:140]}"))
            pg.goto(URL)
            pg.wait_for_timeout(700)
            pg.screenshot(path=OUT + f"{nombre}-01-frente.png")
            ck(f"{nombre} · motor cargado", pg.evaluate("typeof window.__caso04") == "object")

            # --- barril de tiempo: play + scrub con teclado ---
            pg.click("#btn-play")
            pg.wait_for_timeout(1400)
            pg.click("#btn-play")
            pg.focus("#via")
            for _ in range(24):
                pg.keyboard.press("ArrowRight")
            pg.wait_for_timeout(150)
            pg.screenshot(path=OUT + f"{nombre}-02-barril.png")
            t_lec = pg.text_content("#lect-t") or ""
            ck(f"{nombre} · barril avanza (scrub)", t_lec != "t = 0,00 s", t_lec)

            # --- ¿y si…?: contrafáctico con delta en vivo (A8) ---
            lo = ctf_en_vivo(pg, SL_CTF, MIN_CTF)
            hi = ctf_en_vivo(pg, SL_CTF, MAX_CTF)
            ck(f"{nombre} · ¿y si…? delta en vivo", "Δ vs real" in lo and "Δ vs real" in hi and lo != hi, hi[:90])

            # --- diligencias con arrastre real (canvas puede estar bajo el pliegue) ---
            med = diligencias(pg)
            ck(f"{nombre} · diligencia radio O→A", med["R"] is not None, f"R={med['R']}")
            ck(f"{nombre} · diligencia huellas P1→P2", med["d"] is not None, f"d={med['d']}")
            ck(f"{nombre} · diligencia peralte (transportador)", med["th"] is not None, f"th={med['th']}")
            pg.screenshot(path=OUT + f"{nombre}-03-mediciones.png")

            # --- informe pericial encadenado ---
            pep = pg.evaluate("!document.getElementById('pep').hidden")
            ck(f"{nombre} · informe liberado tras medir", pep)
            if not pep:
                pg.close()
                continue
            E = pg.evaluate("window.__caso04.esperados()")
            fb = parte(pg, "a", [("in-a", coma(E["a"]))])
            ck(f"{nombre} · parte (a) correcta", "Correcto" in fb, fb[:80])
            pg.click("button.btn-pista[data-parte='a']")
            pg.wait_for_timeout(120)
            ck(f"{nombre} · pista (a) aparece", (pg.text_content("#pistas-a") or "").strip() != "")
            fb = parte(pg, "b", [("in-b", coma(E["b"]))])
            ck(f"{nombre} · parte (b) correcta", "Correcto" in fb, fb[:80])
            fb = parte(pg, "c", [("in-c1", coma(E["c1"])), ("in-c2", coma(E["c2"]))])
            ck(f"{nombre} · parte (c) correcta", "Correcto" in fb, fb[:80])
            pg.screenshot(path=OUT + f"{nombre}-04-informe.png")

            # --- firma y veredicto ---
            habilitado = pg.evaluate("!document.getElementById('btn-firmar').disabled")
            ck(f"{nombre} · botón firmar habilitado", habilitado)
            if habilitado:
                pg.click("#btn-firmar")
                pg.wait_for_timeout(300)
                ok_ver = pg.evaluate("window.__caso04.firmado()")
                sello = pg.is_visible("#sello-final") or pg.is_visible("#sello-reabierto")
                ck(f"{nombre} · veredicto con sello", ok_ver and sello)
                pg.screenshot(path=OUT + f"{nombre}-05-veredicto.png", full_page=True)

            # --- sensibilidad: error típico con valor raro (solo desktop) ---
            if nombre == "desktop":
                pg.click("#btn-reabrir")
                pg.wait_for_timeout(300)
                ck("desktop · reabrir regenera (gen 2)", "generación 2" in (pg.text_content("#gen-exp") or ""))
            pg.close()
        navegador.close()

    resumen = {"checks": checks, "errores_consola": errores}
    with open(OUT + "resumen_qa.json", "w", encoding="utf-8") as f:
        json.dump(resumen, f, ensure_ascii=False, indent=1)
    malos = [c["check"] for c in checks if not c["ok"]]
    print(json.dumps({"total": len(checks), "ko": malos, "errores_consola": errores[:8]}, ensure_ascii=False))
    return 1 if (malos or errores) else 0


if __name__ == "__main__":
    raise SystemExit(run())
