# /// script
# requires-python = ">=3.10"
# dependencies = ["gmsh", "scikit-fem", "numpy", "meshio"]
# ///
"""Vorabrechnung P3 (Felix 01.12.2026: „die Elementgrößen sind noch zu groß im Rohr, die Änderungen sind gar nicht
sichtbar“): Querschnitt des Fernwärmerohrs, Dämmring lokal 40, 20, 10, 5 mm, Erdreich bis 100 mm, quadratische
Elemente mit gekrümmten Rändern (wie ANSYS Standard) gegen lineare geradkantige (Element Order Linear). Größte
Wärmestromdichte innen an den Eckknoten gemittelt wie in ANSYS, Bezug 54,56 W/m².

Aufruf:  uv run tools/sollwerte/p3_netz_linear_quadratisch.py

Ergebnis (01.12.2026): quadratisch Ring 40 mm +1,2 %, ab 20 mm konvergiert, Wärmeverlust immer 19,46 W/m; linear
Ring 40, 20, 10, 5 mm: Wärmestromdichte −16,9, −12,2, −7,8, −3,9 % (halbiert sich mit der Elementgröße),
Wärmeverlust 19,73 bis 19,47 W/m. Die Netzabhängigkeit wird also erst mit linearen Elementen sichtbar.
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import p3_einteilung_dicke as e
from skfem import Basis, BilinearForm, ElementTriP1, ElementTriP2, MeshTri, asm, condense, solve
from skfem.helpers import dot, grad
fw = e.fw
e.GLOBAL = 0.10

def rechnen(mesh, elem):
    b = Basis(mesh, elem)
    xm = mesh.p[:, mesh.t].mean(axis=1)
    lam = np.where(np.hypot(xm[0], xm[1] + e.H) < e.RA, fw.LAM_PUR, fw.LAM_ERDE)
    K = asm(BilinearForm(lambda u, v, w: w["lam"] * dot(grad(u), grad(v))), b, lam=np.repeat(lam[:, None], b.X.shape[1], axis=1))
    ob = b.get_dofs(mesh.facets_satisfying(lambda x: np.abs(x[1]) < 1e-9, boundaries_only=True)).all()
    inn = b.get_dofs(mesh.facets_satisfying(lambda x: np.abs(np.hypot(x[0], x[1] + e.H) - e.RI) < 3e-3, boundaries_only=True)).all()
    x = np.zeros(b.N); x[ob], x[inn] = 10.0, 80.0
    u = solve(*condense(K, np.zeros(b.N), x=x, D=np.concatenate([ob, inn])))
    be = Basis(mesh, elem, quadrature=(np.array([[0.0, 1.0, 0.0], [0.0, 0.0, 1.0]]), np.ones(3) / 3))
    g = be.interpolate(u).grad
    summe, zahl = np.zeros((2, mesh.p.shape[1])), np.zeros(mesh.p.shape[1])
    for k in range(3):
        np.add.at(summe[0], mesh.t[k], g[0][:, k]); np.add.at(summe[1], mesh.t[k], g[1][:, k]); np.add.at(zahl, mesh.t[k], 1)
    gm = summe / np.maximum(zahl, 1)
    r = np.hypot(mesh.p[0], mesh.p[1] + e.H)
    auf = np.where(np.abs(r - e.RI) < 1e-6)[0]
    q = fw.LAM_PUR * np.abs((gm[0][auf] * mesh.p[0][auf] + gm[1][auf] * (mesh.p[1][auf] + e.H)) / r[auf])
    return (K @ u)[inn].sum(), q.max()

for h in (0.040, 0.020, 0.010, 0.005):
    m2, nr = e.netz(h_ring=h)
    q2, f2 = rechnen(m2, ElementTriP2())
    m1 = MeshTri(m2.p, m2.t)
    q1, f1 = rechnen(m1, ElementTriP1())
    print(f"Ring {h*1000:>4.0f} mm ({nr:>4} Dreiecke): quadratisch {q2:.3f} W/m, {f2:.2f} W/m2 ({100*(f2/54.56-1):+.1f} %) | linear {q1:.3f} W/m, {f1:.2f} W/m2 ({100*(f1/54.56-1):+.1f} %)")
