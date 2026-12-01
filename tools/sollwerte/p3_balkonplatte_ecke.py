# /// script
# requires-python = ">=3.10"
# dependencies = ["gmsh", "scikit-fem", "numpy"]
# ///
"""Vorabrechnung P3 (Felix 01.12.2026: „wie könnten wir das Beispiel ändern, um einen größeren Effekt zu sehen?“):
Netzstudie an der Balkonplatte aus Übung 2 (ohne Trennung, R_si 0,13), Netz global 50 bis 3,125 mm, quadratisch.

Aufruf:  uv run tools/sollwerte/p3_balkonplatte_ecke.py

Ergebnis (01.12.2026): Wärmestrom 36,04 / 35,91 / 35,86 / 35,84 / 35,83 W/m und tiefste Oberflächentemperatur innen
15,28 bis 15,31 °C konvergieren; die größte Wärmestromdichte innen sitzt in der Innenecke zwischen Wand und Platte und
wächst mit jedem Halbieren weiter: 60,3 / 62,2 / 68,9 / 73,9 / 77,8 W/m² (Singularität an der einspringenden Ecke),
der Ort rückt dabei auf die Ecke zu. Zum Vergleich die Gebäudeecke aus P1 Übung 2 (α innen 4): 12,1 / 12,7 / 13,1 /
13,4 / 13,7 W/m² bei 40 bis 2,5 mm, Wärmestrom 9,68 W/m und T_si 17,38 °C stehen sofort.
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import p3_balkonplatte as bp
from skfem import Basis, BilinearForm, ElementTriP2, FacetBasis, LinearForm, asm, solve
from skfem.helpers import dot, grad
MM = bp.MM

def rechnen(h, r_si=bp.R_SI):
    m = bp.netz(h)
    xm, ym = m.p[:, m.t].mean(axis=1) / MM
    lam = np.where((ym > 1000) & (ym < 1200), bp.LAM_STB, np.where(xm < 140, bp.LAM_EPS, bp.LAM_KS))
    e = ElementTriP2(); b = Basis(m, e)
    K = asm(BilinearForm(lambda u, v, w: w["lam"] * dot(grad(u), grad(v))), b, lam=np.repeat(lam[:, None], b.X.shape[1], axis=1))
    eps = 1e-6 / MM
    def aussen(x):
        X, Y = x[0] / MM, x[1] / MM
        return ((np.abs(X) < eps) & ((Y < 1000 + eps) | (Y > 1200 - eps))) | ((X < eps) & ((np.abs(Y - 1000) < eps) | (np.abs(Y - 1200) < eps) | (np.abs(X + 1500) < eps)))
    def innen(x):
        X, Y = x[0] / MM, x[1] / MM
        return ((np.abs(X - 315) < eps) & ((Y < 1000 + eps) | (Y > 1200 - eps))) | ((X > 315 - eps) & ((np.abs(Y - 1000) < eps) | (np.abs(Y - 1200) < eps)))
    fa = FacetBasis(m, e, facets=m.facets_satisfying(aussen, boundaries_only=True))
    ri = m.facets_satisfying(innen, boundaries_only=True); fi = FacetBasis(m, e, facets=ri)
    hi, he = 1 / r_si, 1 / bp.R_SE
    A = K + asm(BilinearForm(lambda u, v, w: he * u * v), fa) + asm(BilinearForm(lambda u, v, w: hi * u * v), fi)
    f = asm(LinearForm(lambda v, w: he * bp.T_AUSSEN * v), fa) + asm(LinearForm(lambda v, w: hi * bp.T_INNEN * v), fi)
    u = solve(A, f)
    phi = asm(LinearForm(lambda v, w: hi * (bp.T_INNEN - w["u"]) * v), fi, u=fi.interpolate(u)).sum()
    be = Basis(m, e, quadrature=(np.array([[0.0, 1.0, 0.0], [0.0, 0.0, 1.0]]), np.ones(3) / 3))
    g = be.interpolate(u).grad
    s, z = np.zeros((2, m.p.shape[1])), np.zeros(m.p.shape[1])
    for k in range(3):
        np.add.at(s[0], m.t[k], lam * g[0][:, k]); np.add.at(s[1], m.t[k], lam * g[1][:, k]); np.add.at(z, m.t[k], 1)
    qn = np.hypot(*(s / np.maximum(z, 1)))
    auf = np.unique(m.facets[:, ri])
    j = auf[np.argmax(qn[auf])]
    return phi, u[auf].min(), qn[auf].max(), m.p[0, j] / MM, m.p[1, j] / MM, m.t.shape[1]

for h in (0.05, 0.025, 0.0125, 0.00625, 0.003125):
    phi, tmin, qmax, x, y, n = rechnen(h)
    print(f"h {h*1000:6.2f} mm ({n:>6} El.): Wärmestrom {phi:.2f} W/m, T_si min {tmin:.2f} °C, Wärmestromdichte innen max. {qmax:.1f} W/m² bei ({x:.0f}, {y:.0f}) mm")
