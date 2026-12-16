# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy"]
# ///
"""Daten für die Grafik zum Ausprobieren „Warum ein zu großes Element schwingt“ (P4, Zeitschritt und Netz):
Betonwand aus dem Beispiel, äußere 30 mm, nach jedem der ersten zehn Zeitschritte, für mehrere Elementgrößen und
Zeitschritte (Felix 15.12.2026: beides mit Regler, animiert). Grob aus p4_wand.py wie ANSYS (Mittelknoten,
konsistente Wärmekapazitätsmatrix, Rückwärts-Euler), zum Vergleich ein sehr feines Netz (0,1 mm, 20 Teilschritte
je Zeitschritt).

Aufruf:  uv run tools/sollwerte/p4_unterschwingen_daten.py     schreibt docs/assets/js/unterschwingen-daten.js
"""
import json
import os

import p4_wand as pw

ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../docs/assets/js/unterschwingen-daten.js")
N = 10                                                    # Zeitschritte
GROESSEN = (5, 10, 15, 30)                                # mm; Δt_min = 16 s, 62 s, 140 s, 561 s
SCHRITTE = (0.6, 2.0, 5.0, 10.0, 20.0, 60.0, 140.0, 600.0)  # s

if __name__ == "__main__":
    fein = pw.Wand([(0.3, *pw.BETON, 0.0001)])
    daten = {"a": pw.a_von(*pw.BETON), "h": list(GROESSEN), "dt": list(SCHRITTE), "n": N, "grob": [], "fein": []}
    zeiten = lambda dt: tuple(dt * k for k in range(1, N + 1))   # noqa: E731
    for dt in SCHRITTE:
        f = fein.instationaer(20.0, dt / 20, N * dt, *pw.RB_BETON, merken=zeiten(dt))[0]
        assert min(f[t].min() for t in zeiten(dt)) > 20.0 - 5e-4, dt      # der Vergleich selbst schwingt nicht
        daten["fein"].append([[round(float(v), 3) for v in f[t][-601::10]] for t in zeiten(dt)])   # alle 0,5 mm
    for h in GROESSEN:
        grob, zeile, k = pw.Wand([(0.3, *pw.BETON, h / 1000)]), [], 2 * 30 // h + 1
        for dt in SCHRITTE:
            g = grob.instationaer(20.0, dt, N * dt, *pw.RB_BETON, merken=zeiten(dt))[0]
            zeile.append([[round(float(v), 3) for v in g[t][-k:]] for t in zeiten(dt)])
            print(f"h {h:2d} mm  dt {dt:6.1f} s  kleinster Knoten in zehn Schritten {min(min(z) for z in zeile[-1]):.3f}")
        daten["grob"].append(zeile)
    # Schrittbild „Warum das Element schwingt“: äußerstes Element 15 mm nach EINEM Zeitschritt, klein (0,6 s) und groß (140 s)
    grob = pw.Wand([(0.3, *pw.BETON, 0.015)])
    for name, dt in (("klein", 0.6), ("gross", 140.0)):
        g = grob.instationaer(20.0, dt, dt, *pw.RB_BETON)[0]["ende"]
        f = fein.instationaer(20.0, dt / 100, dt, *pw.RB_BETON)[0]["ende"]
        daten[name] = {"dt": dt, "knoten": [round(float(v), 4) for v in g[-3:]],          # 285; 292,5; 300 mm
                       "fein": [round(float(v), 4) for v in f[-301::5]]}                  # alle 0,25 mm
        print(name, daten[name]["knoten"], "wirklich außen", daten[name]["fein"][-1])
    with open(ZIEL, "w", encoding="utf-8") as fh:
        fh.write("// Erzeugt von tools/sollwerte/p4_unterschwingen_daten.py, nicht von Hand ändern.\n"
                 "// Betonwand 300 mm, Start 20 °C, außen Sonne 700 W/m², äußere 30 mm: grob[Größe][Zeitschritt][Schritt] = Knoten,\n"
                 "// fein[Zeitschritt][Schritt] = sehr feines Netz alle 0,5 mm; h in mm, dt in s, a in m²/s.\n"
                 "// klein, gross: äußerstes Element 15 mm nach einem Zeitschritt (Knoten und feines Netz alle 0,25 mm).\n"
                 "window.UNTERSCHWINGEN = " + json.dumps(daten, separators=(",", ":")) + ";\n")
