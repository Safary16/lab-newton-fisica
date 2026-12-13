#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""QA del Caso 10 «La evasión de la 5 Sur» — flujo completo de operador.
28 comprobaciones por semilla (20261213 y 987654321), escritorio 1366×768 y móvil 390×844.
Salida: qa/<semilla>/resumen_qa.json {checks:[{check,ok,detalle}], errores_consola:[]} y capturas.
Uso: python3 qa_caso10.py   (exit 0 solo si todas las comprobaciones están en verde)."""
import json, math, os, re, sys
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
URL = "file://" + os.path.join(BASE, "caso10.html")
SEEDS = [20261213, 987654321]

def coma(x, d=2):
    return f"{x:.{d}f}".replace(".", ",")

def set_range(pg, sel, val):
    pg.evaluate("([s,v])=>{const e=document.querySelector(s); e.value=String(v); e.dispatchEvent(new Event('input',{bubbles:true}));}", [sel, val])
    pg.wait_for_timeout(60)

def correr(seed):
    out = os.path.join(BASE, "qa", str(seed)) + "/"
    os.makedirs(out, exist_ok=True)
    checks, errores = [], []
    def ck(n, ok, det=""):
        checks.append({"check": n, "ok": bool(ok), "detalle": str(det)[:160]})
        print(("OK  " if ok else "KO  ") + n + ((" · " + str(det)[:110]) if det else ""))

    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1366, "height": 768})
        excepciones = []
        pg.on("pageerror", lambda e: excepciones.append(str(e)))
        pg.on("console", lambda m: errores.append(m.text) if m.type == "error" else None)
        pg.goto(URL + f"?seed={seed}"); pg.wait_for_timeout(350)
        of = pg.evaluate("window.__caso10.oficial()"); P, R = of["P"], of["R"]

        # 01 y 02: errores de página y consola
        ck("01 sin excepciones de página al cargar", not excepciones, "; ".join(excepciones)[:100])
        ck("02 consola sin errores", not errores, "; ".join(errores)[:100] or "0 errores")
        # 03 portada
        h1 = pg.inner_text("h1.titulo-caso")
        ck("03 portada con título del caso", "La evasión de la 5 Sur" in h1, h1)
        # 04 ficha de datos
        nd = pg.locator("#ficha-datos > div").count()
        ck("04 ficha de datos: 7 campos", nd == 7, f"{nd} campos")
        # 05 escena cenital
        ck("05 escena cenital renderizada", pg.locator("svg.escena-svg[aria-label*='cenital']").count() == 1)
        # 06 y 07: DCL cambia con el barril y tiene SVG en cada etapa
        titulos, svgs = [], []
        for pos in [100, 400, 600, 900]:
            set_range(pg, "#barril", pos)
            titulos.append(pg.inner_text("#dcl-tit").split("·")[1].strip())
            svgs.append(pg.locator("#dcl-svg svg line, #dcl-svg svg text").count())
        ck("06 DCL cambia con el barril: etapas A, B, C, D", [t.split()[-1] for t in titulos] == ["A", "B", "C", "D"], " / ".join(titulos))
        ck("07 DCL con elementos vectoriales en cada etapa", all(s > 3 for s in svgs), str(svgs))
        # 08 cámara picado
        pg.click("button[data-cam='picado']"); pg.wait_for_timeout(80)
        ck("08 cámara picado cambia la escena", pg.locator("svg.escena-svg[aria-label*='picado']").count() == 1)
        pg.click("button[data-cam='cenital']"); pg.wait_for_timeout(60)
        # 09 ocho lecturas
        ck("09 ocho lecturas de diligencia presentes", pg.locator("input[data-read]").count() == 8)
        # 10 medidor A bloqueado sin lecturas
        bl = pg.evaluate("document.querySelector('#et-A').classList.contains('bloq')")
        ck("10 etapa A bloqueada sin lecturas", bl)
        # 11 registrar d y thb → A desbloqueada
        set_range(pg, "[data-read='d']", P["d"]); set_range(pg, "[data-read='thb']", P["thb"])
        bl = pg.evaluate("document.querySelector('#et-A').classList.contains('bloq')")
        ck("11 etapa A se desbloquea con d y θb registradas", not bl)
        # 12 y 13: resolver A con respuestas oficiales
        pg.fill("[data-ans='v0'][data-et='A']", coma(R["v0"])); pg.fill("[data-ans='vE'][data-et='A']", coma(R["vE"]))
        pg.click("button[data-check='A']"); pg.wait_for_timeout(80)
        ck("12 etapa A resuelta con respuestas oficiales", pg.evaluate("document.querySelector('#et-A').classList.contains('resuelta')"))
        ck("13 medidor A se enciende al resolver", pg.evaluate("document.querySelectorAll('.medidor')[0].classList.contains('lit')"))
        # 14 B bloqueada hasta R y θp
        ck("14 etapa B bloqueada sin R y θp", pg.evaluate("document.querySelector('#et-B').classList.contains('bloq')"))
        set_range(pg, "[data-read='R']", P["R"]); set_range(pg, "[data-read='thp']", P["thp"])
        pg.fill("[data-ans='vder'][data-et='B']", coma(R["vder"]))
        pg.select_option("[data-ans='derr'][data-et='B']", "si" if R["derrapa"] else "no")
        pg.click("button[data-check='B']"); pg.wait_for_timeout(80)
        ck("15 etapa B resuelta (derrape con v_der oficial)", pg.evaluate("document.querySelector('#et-B').classList.contains('resuelta')"))
        set_range(pg, "[data-read='beta']", P["beta"]); set_range(pg, "[data-read='m2']", P["m2"])
        pg.fill("[data-ans='vpost'][data-et='C']", coma(R["vpost"])); pg.fill("[data-ans='psi'][data-et='C']", coma(R["psi"], 1))
        pg.click("button[data-check='C']"); pg.wait_for_timeout(80)
        ck("16 etapa C resuelta (v_post y ψ oficiales)", pg.evaluate("document.querySelector('#et-C').classList.contains('resuelta')"))
        set_range(pg, "[data-read='hcm']", P["h"]); set_range(pg, "[data-read='hesc']", P["hesc"])
        pg.select_option("[data-ans='vuelco'][data-et='D']", "si" if R["vuelco"] else "no")
        pg.click("button[data-check='D']"); pg.wait_for_timeout(80)
        ck("17 etapa D resuelta (vuelco oficial)", pg.evaluate("document.querySelector('#et-D').classList.contains('resuelta')"))
        causa = of["R"]["causa"]
        pg.select_option("[data-ans='causa']", causa); pg.select_option("[data-ans='cf']", "si" if R["vuelcoCF"] else "no")
        pg.click("button[data-check='E']"); pg.wait_for_timeout(80)
        ck("18 parte e resuelta (causa raíz y contrafáctico)", pg.evaluate("document.querySelector('#et-E').classList.contains('resuelta')"))
        # 19 pistas: 4 niveles
        for _ in range(4): pg.click("button[data-pista='B']")
        pn = pg.inner_text("#pn-B")
        ck("19 pistas: 4 niveles por etapa", pn == "4" and pg.locator("#pistas-B .pista").count() == 4, f"nivel {pn}")
        pg.screenshot(path=out + "desktop_completo.png", full_page=True)
        # capturas por etapa (una por etapa, con DCL activo)
        for et, pos in [("A", 120), ("B", 380), ("C", 600), ("D", 880)]:
            set_range(pg, "#barril", pos)
            pg.locator("#sec-escena").screenshot(path=out + f"etapa_{et}.png")
        # 20 remesura por lectura fuera de tolerancia
        set_range(pg, "[data-read='d']", P["d"] + 2.0); pg.wait_for_timeout(60)
        rem = pg.inner_text("#remesura")
        ck("20 remesura explica desviación y propagación", "Remesura" in rem and "Propagación" in rem, rem[:90].replace("\n", " "))
        set_range(pg, "[data-read='d']", P["d"])
        # 21 error típico A1 detectado (v0 = √(2·a·d))
        wrong = math.sqrt(2 * R["a"] * P["d"])
        pg.fill("[data-ans='v0'][data-et='A']", coma(wrong)); pg.click("button[data-check='A']"); pg.wait_for_timeout(80)
        ck("21 error típico A1 detectado con su porqué", "Error típico A1" in pg.inner_text("#fb-A"))
        pg.fill("[data-ans='v0'][data-et='A']", coma(R["v0"]))
        # 22 contrafáctico en vivo
        t0 = pg.inner_text("#cf-tabla")
        set_range(pg, "#cf-dt", 0)
        t1 = pg.inner_text("#cf-tabla")
        ck("22 contrafáctico en vivo cambia la tabla con Δt", t0 != t1, "tabla cambia")
        set_range(pg, "#cf-dt", 0.8)
        # 23 veredicto y firma
        habil = pg.is_enabled("#btn-firmar")
        pg.click("#btn-firmar"); pg.wait_for_timeout(60)
        ck("23 firma habilitada con cadena completa y sello FIRMADO", habil and "FIRMADO" in pg.inner_text("#veredicto"), f"habilitada={habil}")
        # 25 errores típicos
        nerr = pg.locator(".error-card").count()
        ck("25 catálogo de errores típicos: 14 con porqué", nerr == 14, f"{nerr} tarjetas")
        # 26 sin emoji en el texto visible
        txt = pg.inner_text("body")
        emo = [c for c in txt if ord(c) >= 0x1F000 or 0x2600 <= ord(c) <= 0x27BF]
        ck("26 sin emoji en el texto (íconos SVG)", not emo, "".join(sorted(set(emo))) or "0")
        # 27 sin voseo
        vos = re.findall(r"\b(vos|tenés|podés|sabés|fijate|querés|mirá|revisá|calculá|ingresá|tenes|podes)\b", txt, re.I)
        ck("27 español neutro sin voseo", not vos, ", ".join(sorted(set(vos))) or "0 formas")
        # 24 reabrir → generación 2
        with pg.expect_navigation():
            pg.click("#btn-reabrir")
        pg.wait_for_timeout(200)
        ck("24 reabrir lleva a generación 2", "generación 2" in pg.inner_text("#gen-exp"), pg.inner_text("#gen-exp"))

        # 28 móvil 390×844: sin desbordamiento horizontal y escena visible
        mv = b.new_page(viewport={"width": 390, "height": 844})
        mv.on("pageerror", lambda e: errores.append(str(e)))
        mv.goto(URL + f"?seed={seed}"); mv.wait_for_timeout(300)
        sw = mv.evaluate("document.documentElement.scrollWidth")
        mv.locator("#sec-escena").screenshot(path=out + "movil_escena.png")
        ck("28 móvil 390×844: sin desbordamiento horizontal", sw <= 392, f"scrollWidth {sw}")
        b.close()

    ok = all(c["ok"] for c in checks)
    res = {"seed": seed, "checks": checks, "errores_consola": errores + excepciones}
    with open(out + "resumen_qa.json", "w", encoding="utf-8") as f:
        json.dump(res, f, ensure_ascii=False, indent=2)
    print(f"semilla {seed}: {sum(c['ok'] for c in checks)}/{len(checks)} OK · consola {len(errores)+len(excepciones)} errores")
    return ok and not errores and not excepciones and len(checks) == 28

if __name__ == "__main__":
    todos = [correr(s) for s in SEEDS]
    sys.exit(0 if all(todos) else 1)
