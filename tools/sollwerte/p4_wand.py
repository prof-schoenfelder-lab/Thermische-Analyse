# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy"]
# ///
"""Sollwerte P4 (Instationär I): ebene Wand im Zeitverlauf, unabhängig von ANSYS.

Aufruf:  uv run tools/sollwerte/p4_wand.py

Die Wand ist eindimensional: x = 0 ist die Innenoberfläche, x = d die Außenoberfläche. Gerechnet wird wie in
ANSYS Mechanical mit quadratischen Elementen (Mittelknoten), konsistenter Wärmekapazitätsmatrix und dem
Rückwärts-Euler-Verfahren (TINTP, THETA = 1,0 laut ANSYS-Hilfe 2025 R2). Ein 2D-Streifen aus regelmäßigen
Viereckselementen mit Mittelknoten (PLANE293) liefert bei Wärmefluss nur in x dieselben Werte wie dieser
1D-Löser, weil die über die Höhe gemittelten Ansatzfunktionen genau die quadratischen 1D-Ansätze sind.

Fälle:
- Vorzeigebeispiel Betonwand 300 mm in der Sonne (aus dem alten Praktikum 4, Fall a): Start 20 °C,
  außen 700 W/m² und Konvektion 30 W/(m²·K) bei 20 °C, innen 8 W/(m²·K) bei 20 °C; Beton wie in den
  Engineering Data von ANSYS (General Materials, Concrete): λ = 0,72 W/(m·K), ρ = 2300 kg/m³, c = 780 J/(kg·K)
- Übung 1: gedämmte Außenwand aus Praktikum 1 (Kalksandstein 175 mm, EPS 140 mm) in der Sonne
"""
import numpy as np
from scipy.sparse import lil_matrix, csc_matrix
from scipy.sparse.linalg import splu

# Elementmatrizen des quadratischen 1D-Elements der Länge h (Knoten links, Mitte, rechts)
K_E = np.array([[7, -8, 1], [-8, 16, -8], [1, -8, 7]]) / 3.0          # mal λ / h
C_E = np.array([[4, 2, -1], [2, 16, 2], [-1, 2, 4]]) / 30.0           # mal ρ c h
C_E_DIAG = np.diag([1, 4, 1]) / 6.0                                   # diagonalisiert (zum Vergleich)


class Wand:
    """Schichten von innen nach außen: Liste (Dicke in m, λ, ρ, c, Elementgröße in m)."""

    def __init__(self, schichten, diagonal=False):
        x, lam, rc = [0.0], [], []
        for dicke, lam_s, rho, c, h in schichten:
            n = int(round(dicke / h))
            assert abs(n * h - dicke) < 1e-6, "Elementgröße muss die Schichtdicke teilen"
            h = dicke / n
            for _ in range(n):
                x.append(x[-1] + h)
                lam.append(lam_s)
                rc.append(rho * c)
        self.xe = np.array(x)                                         # Elementgrenzen
        ne = len(lam)
        self.n = 2 * ne + 1
        self.x = np.zeros(self.n)
        K, C = lil_matrix((self.n, self.n)), lil_matrix((self.n, self.n))
        ce = C_E_DIAG if diagonal else C_E
        for e in range(ne):
            h = self.xe[e + 1] - self.xe[e]
            idx = [2 * e, 2 * e + 1, 2 * e + 2]
            self.x[idx] = [self.xe[e], self.xe[e] + h / 2, self.xe[e + 1]]
            for a in range(3):
                for b in range(3):
                    K[idx[a], idx[b]] += lam[e] / h * K_E[a, b]
                    C[idx[a], idx[b]] += rc[e] * h * ce[a, b]
        self.K, self.C = K, C
        self.lam = lam

    def rand(self, alpha_i, t_i, alpha_a, t_a, q_a):
        """Konvektion innen (x = 0) und außen (x = d), dazu Wärmestromdichte q_a außen."""
        K = self.K.copy()
        f = np.zeros(self.n)
        K[0, 0] += alpha_i
        f[0] += alpha_i * t_i
        K[-1, -1] += alpha_a
        f[-1] += alpha_a * t_a + q_a
        return csc_matrix(K), f

    def stationaer(self, *rb):
        K, f = self.rand(*rb)
        return splu(K).solve(f)

    def instationaer(self, t0, dt, t_ende, *rb, merken=()):
        """Fester Zeitschritt dt, Rückwärts-Euler. Gibt die Felder zu den Zeiten in `merken` und das kleinste
        und größte T aller Zeitschritte zurück."""
        K, f = self.rand(*rb)
        C = csc_matrix(self.C)
        lu = splu(csc_matrix(C / dt + K))
        T = np.full(self.n, float(t0)) if np.isscalar(t0) else np.array(t0, dtype=float)   # Feld als Start erlaubt
        n = int(round(t_ende / dt))
        assert abs(n * dt - t_ende) < 1e-9
        felder, tmin, tmax = {}, T.min(), T.max()
        schritte = {int(round(t / dt)): t for t in merken}
        for k in range(1, n + 1):
            T = lu.solve(C @ T / dt + f)
            tmin, tmax = min(tmin, T.min()), max(tmax, T.max())
            if k in schritte:
                felder[schritte[k]] = T.copy()
        felder["ende"] = T
        return felder, tmin, tmax


    def instationaer_tab(self, t0, dt, t_ende, alpha_i, t_i, alpha_a, luft, sonne, merken=()):
        """Wie instationaer, aber Außenluft und Sonne als Tabellen [(Zeit in s, Wert)], dazwischen linear (wie
        Tabular Data in ANSYS); je Zeitschritt gilt der Wert am Ende des Schritts (Rückwärts-Euler). t0 darf ein
        Feld sein. Gibt die Felder zu den Zeiten in `merken` zurück, dazu den Verlauf (Zeit, innen, außen)."""
        K, f0 = self.rand(alpha_i, t_i, alpha_a, 0.0, 0.0)
        C = csc_matrix(self.C)
        lu = splu(csc_matrix(C / dt + K))
        T = np.full(self.n, float(t0)) if np.isscalar(t0) else np.array(t0, dtype=float)
        lt, lv = np.array(luft, dtype=float).T
        st, sv = np.array(sonne, dtype=float).T
        schritte = {int(round(t / dt)): t for t in merken}
        felder, verlauf = {}, [(0.0, T[0], T[-1])]
        for k in range(1, int(round(t_ende / dt)) + 1):
            t = k * dt
            f = f0.copy()
            f[-1] += alpha_a * np.interp(t, lt, lv) + np.interp(t, st, sv)
            T = lu.solve(C @ T / dt + f)
            verlauf.append((t, T[0], T[-1]))
            if k in schritte:
                felder[schritte[k]] = T.copy()
        felder["ende"] = T
        return felder, np.array(verlauf)


BETON = (0.72, 2300.0, 780.0)                                         # λ, ρ, c (ANSYS Engineering Data, Concrete)
RB_BETON = (8.0, 20.0, 30.0, 20.0, 700.0)                             # α_i, T_i, α_a, T_a, q_Sonne
ZEITEN = (600, 1800, 3600, 7200, 14400)


def a_von(lam, rho, c):
    return lam / (rho * c)


def betonwand():
    lam, rho, c = BETON
    a = a_von(*BETON)
    print("Vorzeigebeispiel Betonwand 300 mm in der Sonne")
    print(f"  Temperaturleitfähigkeit a = {a:.4e} m²/s")
    for h in (0.015, 0.005, 0.0025):
        print(f"  Elementgröße {h*1000:5.1f} mm: Δt_min = Δx²/(4a) = {h*h/(4*a):7.2f} s")
    for dt in (20, 5):
        print(f"  Zeitschritt {dt:3d} s: Δx_max = √(4 a Δt) = {np.sqrt(4*a*dt)*1000:.3f} mm")

    # stationär von Hand: 700 = 30 (T_a − 20) + q, T_a − 20 = q (d/λ + 1/8)
    r = 0.3 / lam + 1 / 8.0
    q = 700.0 / (30.0 * r + 1.0)
    print(f"  stationär von Hand: q nach innen {q:.2f} W/m², außen {20 + q*r:.2f} °C, innen {20 + q/8:.2f} °C")
    ts = Wand([(0.3, *BETON, 0.005)]).stationaer(*RB_BETON)
    print(f"  stationär FEM:      außen {ts[-1]:.3f} °C, innen {ts[0]:.3f} °C")

    print("  Unterschwingen in den ersten 60 s (Start 20 °C, kleinste Temperatur aller Zeitschritte):")
    for h, dt, diag in ((0.015, 0.6, False), (0.015, 6.0, False), (0.015, 0.6, True), (0.005, 0.6, False),
                        (0.005, 20.0, False), (0.0025, 5.0, False)):
        t_ende = 60.0 if dt < 20 else 14400.0
        _, tmin, _ = Wand([(0.3, *BETON, h)], diagonal=diag).instationaer(20.0, dt, t_ende, *RB_BETON)
        art = "diagonal" if diag else "konsistent"
        print(f"    Netz {h*1000:4.1f} mm, Δt {dt:5.1f} s, {art:10s}: T_min = {tmin:9.4f} °C")
    w = Wand([(0.3, *BETON, 0.015)])
    f, _, _ = w.instationaer(20.0, 0.6, 60.0, *RB_BETON, merken=(0.6, 6.0, 60.0))
    for t in (0.6, 6.0, 60.0):
        print(f"    Netz 15 mm, Δt 0,6 s, t = {t:4.1f} s: außen {f[t][-1]:.3f} °C, T_min {f[t].min():.4f} °C "
              f"bei x = {w.x[f[t].argmin()]*1000:.1f} mm")

    print("  Verlauf über 4 h (außen | innen | Mitte) in °C:")
    for name, h, dt, diag in (("Netz 15 mm, Δt 20 s", 0.015, 20.0, False), ("Netz 5 mm, Δt 20 s", 0.005, 20.0, False),
                              ("Netz 2,5 mm, Δt 5 s", 0.0025, 5.0, False),
                              ("Netz 5 mm, Δt 20 s diagonal", 0.005, 20.0, True),
                              ("Referenz 0,5 mm, Δt 0,5 s", 0.0005, 0.5, False)):
        w = Wand([(0.3, *BETON, h)], diagonal=diag)
        f, tmin, _ = w.instationaer(20.0, dt, 14400.0, *RB_BETON, merken=ZEITEN)
        print(f"    {name}  (T_min {tmin:.4f} °C)")
        for t in ZEITEN:
            T = f[t]
            mitte = np.interp(0.15, w.x, T)
            print(f"      t = {t:5d} s ({t/60:4.0f} min): {T[-1]:8.3f} | {T[0]:8.4f} | {mitte:8.4f}")
    # Wärmestromdichte in der Wand an der Außenoberfläche (nach innen positiv) aus der Randbilanz
    w = Wand([(0.3, *BETON, 0.005)])
    f, _, _ = w.instationaer(20.0, 20.0, 14400.0, *RB_BETON, merken=ZEITEN)
    print("  Netz 5 mm, Δt 20 s: Sonne 700 W/m², davon an die Außenluft | in die Wand")
    for t in ZEITEN:
        ab = 30.0 * (f[t][-1] - 20.0)
        print(f"      t = {t:5d} s: {ab:7.1f} | {700 - ab:7.1f} W/m²")
    # Eindringtiefe: wie weit von außen ist die Wand um mehr als 0,1 K wärmer als 20 °C?
    for t in ZEITEN:
        tief = w.x[-1] - w.x[np.argmax(f[t] > 20.1)]
        print(f"      t = {t:5d} s: wärmer als 20,1 °C bis {tief*1000:5.0f} mm unter der Außenoberfläche")

    print("  Wie lange bis stationär? (Netz 5 mm, Δt 60 s)")
    w = Wand([(0.3, *BETON, 0.005)])
    stunden = (4, 8, 12, 24, 48, 72, 96)
    f, _, _ = w.instationaer(20.0, 60.0, 96 * 3600.0, *RB_BETON, merken=[s * 3600 for s in stunden])
    for s in stunden:
        T = f[s * 3600]
        print(f"      nach {s:3d} h: außen {T[-1]:7.3f} °C, innen {T[0]:7.3f} °C "
              f"(Anteil des Wegs zum stationären Wert innen {(T[0]-20)/(ts[0]-20)*100:5.1f} %)")


# Übung 1: Außenwand aus Praktikum 1 von innen nach außen. λ wie in P1; Dichte und Wärmekapazität:
# Kalksandstein Rohdichteklasse 1,8 (λ = 0,99 nach DIN 4108-4), c = 1000 J/(kg·K) nach DIN EN ISO 10456 Tab. 3;
# EPS 20 kg/m³ (Mittel der üblichen 15 bis 30 kg/m³ für Fassadenplatten), c = 1450 J/(kg·K) nach DIN EN ISO 10456
KS = (0.99, 1800.0, 1000.0)
EPS = (0.035, 20.0, 1450.0)
RB_WDVS = (7.7, 20.0, 25.0, 20.0, 400.0)                              # α wie P1 Fall b, Sonne 400 W/m² absorbiert


def uebung1():
    print("Übung 1: gedämmte Außenwand aus P1 (innen Kalksandstein 175 mm, außen EPS 140 mm) in der Sonne")
    for name, st in (("Kalksandstein", KS), ("EPS", EPS)):
        a = a_von(*st)
        print(f"  {name:14s} a = {a:.4e} m²/s, Δx_max bei Δt = 10 s: {np.sqrt(4*a*10)*1000:.2f} mm, "
              f"bei 20 s: {np.sqrt(4*a*20)*1000:.2f} mm; Δt_min bei 5 mm: {0.005**2/(4*a):.2f} s, "
              f"bei 10 mm: {0.01**2/(4*a):.2f} s, bei 2,5 mm {0.0025**2/(4*a):.2f} s")
    zeiten = (60, 300, 600, 1800, 3600, 7200)
    for name, h_ks, h_eps, dt in (("KS 5 mm, EPS 5 mm, Δt 10 s", 0.005, 0.005, 10.0),
                                  ("KS 5 mm, EPS 5 mm, Δt 5 s", 0.005, 0.005, 5.0),
                                  ("KS 2,5 mm, EPS 2,5 mm, Δt 2 s", 0.0025, 0.0025, 2.0),
                                  ("Referenz 0,5 mm, Δt 0,25 s", 0.0005, 0.0005, 0.25)):
        w = Wand([(0.175, *KS, h_ks), (0.14, *EPS, h_eps)])
        f, tmin, _ = w.instationaer(20.0, dt, 7200.0, *RB_WDVS, merken=zeiten)
        print(f"  {name}  (T_min {tmin:.4f} °C)")
        for t in zeiten:
            T = f[t]
            fuge = np.interp(0.175, w.x, T)
            print(f"      t = {t:5d} s: außen {T[-1]:8.3f} | Trennfuge {fuge:8.4f} | innen {T[0]:8.4f} °C")
    ts = Wand([(0.175, *KS, 0.005), (0.14, *EPS, 0.005)]).stationaer(*RB_WDVS)
    r = 0.175 / 0.99 + 0.14 / 0.035 + 1 / 7.7
    q = 400.0 / (25.0 * r + 1.0)
    print(f"  stationär: außen {ts[-1]:.3f} °C, innen {ts[0]:.4f} °C; von Hand außen {20 + q*r:.3f} °C, q innen {q:.3f} W/m²")
    # Vergleich: dieselbe Sonne auf der Betonwand ohne Dämmung (α wie hier)
    wb = Wand([(0.3, *BETON, 0.005)])
    fb, _, _ = wb.instationaer(20.0, 10.0, 7200.0, 7.7, 20.0, 25.0, 20.0, 400.0, merken=zeiten)
    print("  Zum Vergleich Betonwand 300 mm mit denselben Randbedingungen, außen:",
          ", ".join(f"{t} s: {fb[t][-1]:.2f}" for t in zeiten))


def gegen_ansys_2020():
    """Kontrolle gegen ANSYS: Werte der alten Kursseite (Bildschirmfoto wand_Untitled_11.png, 61 Elemente über die
    Dicke, Zeitschritt 15 s, Temperature - Global Maximum)."""
    alt = {15: 22.149, 30: 23.15, 45: 23.84, 60: 24.386, 150: 26.467, 210: 27.362, 1815: 34.084}
    f, _, _ = Wand([(0.3, *BETON, 0.3 / 61)]).instationaer(20.0, 15.0, 1815.0, *RB_BETON, merken=tuple(alt))
    print("Kontrolle gegen ANSYS (alte Kursseite, 61 Elemente, Δt 15 s): Zeit, hier, ANSYS")
    for t, soll in alt.items():
        print(f"    {t:5d} s: {f[t].max():7.3f} | {soll:7.3f} °C")
        assert abs(f[t].max() - soll) < 6e-4


def startbedingung():
    """Wie stark haengt das Ergebnis vom Anfangszustand ab? Betonwand, tagsueber Sonne 700 W/m2 und Aussenluft 12 C
    (innen 20 C), drei Anfangszustaende: ueberall 20 C, ueberall 12 C und der stationaere Zustand einer Nacht ohne
    Sonne (innen 20 C, aussen 12 C)."""
    w = Wand([(0.3, *BETON, 0.005)])
    nacht = w.stationaer(8.0, 20.0, 30.0, 12.0, 0.0)
    tag = (8.0, 20.0, 30.0, 12.0, 700.0)
    zeiten = (600, 3600, 14400, 28800)
    print("Startbedingung (Betonwand, Sonne 700 W/m², Außenluft 12 °C, innen 20 °C)")
    print(f"  Nacht stationär: innen {nacht[0]:.2f} °C, außen {nacht[-1]:.2f} °C")
    for name, t0 in (("überall 20 °C", 20.0), ("überall 12 °C", 12.0), ("aus der Nacht (stationär)", nacht)):
        f, _, _ = w.instationaer(t0, 20.0, 28800.0, *tag, merken=zeiten)
        print(f"  Start {name}")
        for t in zeiten:
            print(f"      t = {t:5d} s: außen {f[t][-1]:6.2f} | innen {f[t][0]:6.2f} °C | "
                  f"Wärme in den Raum {8.0 * (f[t][0] - 20.0):7.2f} W/m²")


# Tagesverlauf für Stufe 2 und 3 (08.12.2026): Sonne steigt in 6 h linear von 0 auf 700 W/m² und fällt in 6 h wieder
# auf 0, nachts 0; Außenluft genauso von 12 auf 20 °C und zurück, nachts 12 °C. Raumluft 20 °C, α innen 8, außen 30.
H = 3600.0


def tag_tabellen(tage=1):
    sonne, luft = [(0.0, 0.0)], [(0.0, 12.0)]
    for d in range(tage):
        for h, q, t in ((6, 700.0, 20.0), (12, 0.0, 12.0), (24, 0.0, 12.0)):
            sonne.append(((24 * d + h) * H, q))
            luft.append(((24 * d + h) * H, t))
    return luft, sonne


def hoechstwert(verlauf, spalte):
    i = int(np.argmax(verlauf[:, spalte]))
    return verlauf[i, spalte], verlauf[i, 0] / H


def stufen_2_und_3():
    luft, sonne = tag_tabellen(1)
    zeiten = [h * H for h in (3, 6, 9, 12, 18, 24)]
    print("Stufe 2, Beispiel: Betonwand im Tagesverlauf (Start 20 °C, Netz 5 mm, Δt 60 s, 24 h)")
    for name, h, dt in (("Netz 5 mm, Δt 60 s", 0.005, 60.0), ("Netz 5 mm, Δt 20 s", 0.005, 20.0), ("Netz 2,5 mm, Δt 5 s", 0.0025, 5.0)):
        w = Wand([(0.3, *BETON, h)])
        f, v = w.instationaer_tab(20.0, dt, 24 * H, 8.0, 20.0, 30.0, luft, sonne, merken=zeiten)
        print(f"  {name}: außen max {hoechstwert(v, 2)[0]:.3f} °C bei {hoechstwert(v, 2)[1]:.3f} h, "
              f"innen max {hoechstwert(v, 1)[0]:.3f} °C bei {hoechstwert(v, 1)[1]:.2f} h, kleinste T {v[:, 1:].min():.3f}")
        print("     " + " | ".join(f"{t / H:.0f} h: außen {f[t][-1]:.3f} innen {f[t][0]:.3f}" for t in zeiten))
    print("Stufe 2, Übung: gedämmte Außenwand im selben Tagesverlauf (Start 20 °C, Netz 5 mm, Δt 60 s, 24 h)")
    for name, h, dt in (("Netz 5 mm, Δt 60 s", 0.005, 60.0), ("Netz 2,5 mm, Δt 10 s", 0.0025, 10.0)):
        w = Wand([(0.175, *KS, h), (0.14, *EPS, h)])
        f, v = w.instationaer_tab(20.0, dt, 24 * H, 8.0, 20.0, 30.0, luft, sonne, merken=zeiten)
        print(f"  {name}: außen max {hoechstwert(v, 2)[0]:.3f} °C bei {hoechstwert(v, 2)[1]:.3f} h, "
              f"innen max {hoechstwert(v, 1)[0]:.3f} °C bei {hoechstwert(v, 1)[1]:.2f} h")
        print("     " + " | ".join(f"{t / H:.0f} h: außen {f[t][-1]:.3f} innen {f[t][0]:.4f} Fuge "
                                   f"{np.interp(0.175, w.x, f[t]):.3f}" for t in zeiten))
    print("Stufe 3, Beispiel: Betonwand, Start aus der stationären Nacht (innen 20 °C, außen 12 °C, keine Sonne)")
    w = Wand([(0.3, *BETON, 0.005)])
    nacht = w.stationaer(8.0, 20.0, 30.0, 12.0, 0.0)
    print(f"  stationäre Nacht: innen {nacht[0]:.3f} °C, außen {nacht[-1]:.3f} °C")
    f, v = w.instationaer_tab(nacht, 60.0, 24 * H, 8.0, 20.0, 30.0, luft, sonne, merken=zeiten)
    print(f"  außen max {hoechstwert(v, 2)[0]:.3f} °C bei {hoechstwert(v, 2)[1]:.3f} h, innen min {v[:, 1].min():.3f}, "
          f"innen max {hoechstwert(v, 1)[0]:.3f} °C bei {hoechstwert(v, 1)[1]:.2f} h")
    print("     " + " | ".join(f"{t / H:.0f} h: außen {f[t][-1]:.3f} innen {f[t][0]:.3f}" for t in zeiten))
    print("Stufe 3, Übung: Betonwand drei Tage im Tagesverlauf, Start überall 20 °C und überall 12 °C (Δt 60 s)")
    luft3, sonne3 = tag_tabellen(3)
    z3 = [h * H for h in (6, 24, 30, 48, 54, 72)]
    erg = {}
    for t0 in (20.0, 12.0):
        erg[t0], _ = w.instationaer_tab(t0, 60.0, 72 * H, 8.0, 20.0, 30.0, luft3, sonne3, merken=z3)
    for t in z3:
        a, b = erg[20.0][t], erg[12.0][t]
        print(f"     {t / H:.0f} h: Start 20 innen {a[0]:.3f} außen {a[-1]:.3f} | Start 12 innen {b[0]:.3f} außen {b[-1]:.3f} "
              f"| Unterschied innen {a[0] - b[0]:.3f}")


if __name__ == "__main__":
    gegen_ansys_2020()
    stufen_2_und_3()
    startbedingung()
    betonwand()
    uebung1()
