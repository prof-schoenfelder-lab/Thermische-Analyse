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
        # Tagesverlauf über drei Tage wie in den Beispielen von Stufe 2 und 3: tagsüber 6 h linear hoch und 6 h
        # linear herunter, Sonne bis 700 W/m² und Außenluft von 12 bis 20 °C, nachts keine Sonne und 12 °C (Felix 08.12.2026: mit gleichbleibend 20 °C sah die Wand jeden
        # Morgen aus wie am Start). Raumluft 20 °C, Start überall 20 °C. Zeitschritt 60 s, gespeichert alle 20 min.
        from scipy.sparse import csc_matrix
        from scipy.sparse.linalg import splu
        K, f0 = w.rand(8.0, 20.0, 30.0, 0.0, 0.0)               # Außenluft und Sonne kommen je Zeitschritt dazu
        C = csc_matrix(w.C)
        dt = 60.0
        lu = splu(csc_matrix(C / dt + K))

        def welle(t):   # 6 h linear hoch, 6 h linear herunter, nachts null: so lässt es sich in ANSYS als Tabelle eingeben
            h = (t / 3600.0) % 24.0
            return h / 6.0 if h < 6.0 else ((12.0 - h) / 6.0 if h < 12.0 else 0.0)

        def sonne(t):
            return 700.0 * welle(t)

        def luft(t):
            return 12.0 + 8.0 * welle(t)

        T = np.full(w.n, 20.0)
        tag_t, tag_T, tag_q, tag_l = [0], [[20.0] * len(w.x[sel])], [0.0], [12.0]
        for k in range(1, int(ENDE / dt) + 1):
            f = f0.copy()
            f[-1] += sonne(k * dt) + 30.0 * luft(k * dt)
            T = lu.solve(C @ T / dt + f)
            if k % 20 == 0:
                tag_t.append(int(k * dt))
                tag_T.append([round(float(v), 2) for v in T[sel]])
                tag_q.append(round(float(sonne(k * dt)), 1))
                tag_l.append(round(float(luft(k * dt)), 2))
        fh.write("// Tagesverlauf über drei Tage: q Sonne in W/m², luft Außenluft in °C (nachts 12, mittags 20).\n"
                 "window.WANDTAG = " + json.dumps({"x": daten["x"], "t": tag_t, "T": tag_T, "q": tag_q, "luft": tag_l,
                                                   "stat": daten["stat"]}, separators=(",", ":")) + ";\n")
        # Derselbe Tagesverlauf mit zwei Anfangszuständen (Felix 08.12.2026: den Einfluss des Starts im Tagesverlauf
        # zeigen): a = überall 20 °C (Raumtemperatur), b = überall 12 °C (Nachtluft).
        start = {"x": daten["x"], "t": tag_t, "q": tag_q, "a": tag_T}
        T = np.full(w.n, 12.0)
        start["b"] = [[12.0] * len(w.x[sel])]
        for k in range(1, int(ENDE / dt) + 1):
            f = f0.copy()
            f[-1] += sonne(k * dt) + 30.0 * luft(k * dt)
            T = lu.solve(C @ T / dt + f)
            if k % 20 == 0:
                start["b"].append([round(float(v), 2) for v in T[sel]])
        fh.write("// Zwei Anfangszustände im selben Tagesverlauf: a = überall 20 °C, b = überall 12 °C.\n"
                 "window.WANDSTART = " + json.dumps(start, separators=(",", ":")) + ";\n")
    print(len(daten["t"]), "Zeitpunkte,", len(daten["x"]), "Orte ->", os.path.normpath(ZIEL))
