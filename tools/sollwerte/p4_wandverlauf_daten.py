# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy"]
# ///
"""Daten für die Animation „Der Weg zum stationären Zustand“ (P4 Theorie): Temperatur über die Dicke der Betonwand
zu 73 Zeitpunkten von 0 bis 72 h, gleichmäßig in der Wurzel der Zeit verteilt (so ist auch die Zeitachse der
Animation geteilt), aus p4_wand.py (Netz 5 mm, Zeitschritt 20 s).

Aufruf:  uv run tools/sollwerte/p4_wandverlauf_daten.py     schreibt docs/assets/js/wandverlauf-daten.js
"""
import json
import os

import numpy as np

import p4_wand as pw

ENDE = 72 * 3600
ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../docs/assets/js/wandverlauf-daten.js")

if __name__ == "__main__":
    zeiten = sorted({int(round(w2 * w2 / 20.0)) * 20 for w2 in np.linspace(0, np.sqrt(ENDE), 73)[1:]})
    w = pw.Wand([(0.3, *pw.BETON, 0.005)])
    f, _, _ = w.instationaer(20.0, 20.0, float(ENDE), *pw.RB_BETON, merken=zeiten)
    sel = slice(None, None, 4)                                   # alle 10 mm
    daten = {
        "x": [round(float(x) * 1000) for x in w.x[sel]],
        "t": [0] + zeiten,
        "T": [[20.0] * len(w.x[sel])] + [[round(float(v), 2) for v in f[t][sel]] for t in zeiten],
        "stat": [round(float(v), 2) for v in w.stationaer(*pw.RB_BETON)[sel]],
    }
    with open(ZIEL, "w", encoding="utf-8") as fh:
        fh.write("// Erzeugt von tools/sollwerte/p4_wandverlauf_daten.py, nicht von Hand ändern.\n"
                 "// Betonwand 300 mm, Start 20 °C, außen Sonne 700 W/m² und Luft 20 °C (α = 30), innen Luft 20 °C (α = 8):\n"
                 "// x in mm ab der Innenoberfläche, t in s, T in °C je Zeitpunkt, stat = stationärer Zustand.\n"
                 "window.WANDVERLAUF = " + json.dumps(daten, separators=(",", ":")) + ";\n")
    print(len(daten["t"]), "Zeitpunkte,", len(daten["x"]), "Orte ->", os.path.normpath(ZIEL))
