# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy"]
# ///
"""Daten für die Grafik zum Ausprobieren „Warum ein zu großes Element schwingt“ (P4, Zeitschritt und Netz):
Betonwand aus dem Beispiel, Netz 15 mm, Temperatur nach zehn Zeitschritten für mehrere Zeitschritte (bei 0,6 s ist
das der Stand nach 6 s wie im Diagramm der Seite). Je Zeitschritt
die fünf Knoten der beiden äußeren Elemente (grob, aus p4_wand.py wie ANSYS: Mittelknoten, konsistente
Wärmekapazitätsmatrix, Rückwärts-Euler) und zum Vergleich der Verlauf eines sehr feinen Netzes (0,1 mm, 200 Schritte)
in den äußeren 30 mm.

Aufruf:  uv run tools/sollwerte/p4_unterschwingen_daten.py     schreibt docs/assets/js/unterschwingen-daten.js
"""
import json
import math
import os

import p4_wand as pw

ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../docs/assets/js/unterschwingen-daten.js")
N = 10                                                                   # Zeitschritte bis zum gezeigten Stand
SCHRITTE = (0.6, 1.0, 2.0, 5.0, 10.0, 20.0, 140.0)                    # s; 140 s ist Δt_min für 15 mm

if __name__ == "__main__":
    a = pw.a_von(*pw.BETON)
    grob = pw.Wand([(0.3, *pw.BETON, 0.015)])
    fein = pw.Wand([(0.3, *pw.BETON, 0.0001)])
    faelle = []
    for dt in SCHRITTE:
        g = grob.instationaer(20.0, dt, N * dt, *pw.RB_BETON)[0]["ende"]
        f = fein.instationaer(20.0, dt / 20, N * dt, *pw.RB_BETON)[0]["ende"]
        assert f.min() > 20.0 - 2e-4, (dt, f.min())                  # der Vergleich selbst schwingt nicht
        faelle.append({
            "dt": dt,
            "tiefe": round(math.sqrt(4 * a * dt) * 1000, 1),         # mm, Eindringtiefe √(4 a Δt)
            "knoten": [round(float(v), 4) for v in g[-5:]],          # x = 270; 277,5; 285; 292,5; 300 mm
            "fein": [round(float(v), 4) for v in f[-601::10]],       # alle 0,5 mm von 270 bis 300 mm
        })
        print(f"dt {dt:6.1f} s  Tiefe {faelle[-1]['tiefe']:5.1f} mm  Knoten {faelle[-1]['knoten']}  wahr außen {f[-1]:.3f}")
    with open(ZIEL, "w", encoding="utf-8") as fh:
        fh.write("// Erzeugt von tools/sollwerte/p4_unterschwingen_daten.py, nicht von Hand ändern.\n"
                 "// Betonwand 300 mm, Start 20 °C, außen Sonne 700 W/m², Netz 15 mm, Temperatur nach zehn Zeitschritten dt (s):\n"
                 "// knoten = fünf Knoten der zwei äußeren Elemente (270 bis 300 mm), fein = sehr feines Netz alle 0,5 mm.\n"
                 "window.UNTERSCHWINGEN = " + json.dumps(faelle, separators=(",", ":")) + ";\n")
