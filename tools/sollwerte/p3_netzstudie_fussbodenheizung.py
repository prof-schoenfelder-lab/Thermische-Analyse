# /// script
# requires-python = ">=3.10"
# dependencies = ["gmsh", "scikit-fem", "numpy", "meshio"]
# ///
"""Vorabrechnung P3: Taugt die Fußbodenheizung aus P1 Übung 3 als Beispiel für die Netzstudie? (Felix 30.11.2026)

Aufruf:  uv run tools/sollwerte/p3_netzstudie_fussbodenheizung.py

Ergebnis 30.11.: kaum. Alles konvergiert sofort (Temperatur oben von 16 auf 8 mm um 0,003 K, mittlere
Wärmestromdichte oben um 0,12 %, größte Wärmestromdichte am Rohr um 2,1 %, danach unter 1 %). Beim Fernwärmerohr
liegt der Temperaturabfall im dünnen Dämmring, dort braucht die Wärmestromdichte ein feines Netz (p3_netzstudie.py).
2D-Querschnitt, quadratische Dreiecke.

Estrich 150 × 65 mm, λ = 1,4; Rohr Ø 16 mm, Mitte 20 mm über der Dämmung; im Rohr Konvektion 1000 W/(m²K) bei 35 °C,
oben 10,8 W/(m²K) bei 20 °C, sonst adiabat. P1-Sollwerte (ANSYS, global 2 mm): 29,87 °C über dem Rohr, 28,78 °C
dazwischen, 100,2 W/m² mittlere Wärmestromdichte oben.
"""
import os
import tempfile

import gmsh
import numpy as np
from skfem import Basis, BilinearForm, ElementTriP2, FacetBasis, LinearForm, MeshTri2, asm, solve
from skfem.helpers import dot, grad

LAM, B, D, YR, RR = 1.4, 0.150, 0.065, 0.020, 0.008
A_W, T_W, A_L, T_L = 1000.0, 35.0, 10.8, 20.0


def netz(formel, kreisteile=12):
    gmsh.initialize()
    gmsh.option.setNumber("General.Terminal", 0)
    gmsh.model.add("m")
    occ = gmsh.model.occ
    links = occ.addRectangle(-B / 2, 0, 0, B / 2, D)            # zwei Rechtecke wie in P1: Knoten oben in der Mitte
    rechts = occ.addRectangle(0, 0, 0, B / 2, D)
    teile, _ = occ.fragment([(2, links)], [(2, rechts)])
    loch = occ.addDisk(0, YR, 0, RR, RR)
    occ.cut(teile, [(2, loch)])
    occ.synchronize()
    f = gmsh.model.mesh.field.add("MathEval")
    gmsh.model.mesh.field.setString(f, "F", formel)
    gmsh.model.mesh.field.setAsBackgroundMesh(f)
    for o, v in (("Mesh.MeshSizeExtendFromBoundary", 0), ("Mesh.MeshSizeFromPoints", 0),
                 ("Mesh.MeshSizeFromCurvature", kreisteile)):
        gmsh.option.setNumber(o, v)
    gmsh.model.mesh.generate(2)
    gmsh.model.mesh.setOrder(2)
    gmsh.option.setNumber("Mesh.MshFileVersion", 2.2)
    p = os.path.join(tempfile.mkdtemp(), "n.msh")
    gmsh.write(p)
    gmsh.finalize()
    return MeshTri2.load(p)


def rechnen(m):
    e = ElementTriP2()
    basis = Basis(m, e)
    rohr = m.facets_satisfying(lambda x: np.hypot(x[0], x[1] - YR) < RR + 1e-4, boundaries_only=True)
    oben = m.facets_satisfying(lambda x: np.abs(x[1] - D) < 1e-9, boundaries_only=True)
    fr, fo = FacetBasis(m, e, facets=rohr), FacetBasis(m, e, facets=oben)
    robin = BilinearForm(lambda u, v, w: w["a"] * u * v)
    last = LinearForm(lambda v, w: w["a"] * w["t"] * v)
    K = (asm(BilinearForm(lambda u, v, w: LAM * dot(grad(u), grad(v))), basis)
         + asm(robin, fr, a=A_W) + asm(robin, fo, a=A_L))
    f = asm(last, fr, a=A_W, t=T_W) + asm(last, fo, a=A_L, t=T_L)
    u = solve(K, f)
    go = fo.interpolate(u)
    q_oben = (-LAM * go.grad[1] * fo.dx).sum() / B            # aus dem Gefälle wie Directional Heat Flux
    gr = fr.interpolate(u).grad
    q_rohr = LAM * np.sqrt(gr[0] ** 2 + gr[1] ** 2).max()      # größte Wärmestromdichte an der Rohrwand
    def knoten(x, y):
        i = int(np.argmin((m.p[0] - x) ** 2 + (m.p[1] - y) ** 2))
        assert abs(m.p[0, i] - x) + abs(m.p[1, i] - y) < 1e-9
        return u[basis.nodal_dofs[0, i]]
    t_ueber, t_zw = knoten(0.0, D), knoten(B / 2, D)
    return t_ueber, t_zw, q_oben, q_rohr, m.t.shape[1]


if __name__ == "__main__":
    abstand = f"Sqrt(x*x+(y-{YR})*(y-{YR}))"
    reihen = {
        "global": [(h, f"{h}") for h in (0.008, 0.004, 0.002, 0.001, 0.0005)],
        "lokal am Rohr, global 8 mm (Übergang 30 % des Abstands)":
            [(h, f"Min(0.008, {h} + 0.3*Max(0, {abstand} - {RR}))") for h in (0.004, 0.002, 0.001, 0.0005, 0.00025)],
    }
    for titel, schritte in reihen.items():
        print(f"\n{titel}:")
        vorher = None
        for h, formel in schritte:
            t1, t2, qo, qr, n = rechnen(netz(formel))
            a = "" if vorher is None else (f"  dT {t1 - vorher[0]:+.3f} K, q oben {qo / vorher[2] - 1:+.2%}, "
                                           f"q Rohr {qr / vorher[3] - 1:+.1%}")
            print(f"  {1000 * h:5.2f} mm: T über {t1:.3f} °C, T zw. {t2:.3f} °C, q oben {qo:.2f} W/m², "
                  f"q Rohr max {qr:.1f} W/m², {n:>6} El.{a}")
            vorher = (t1, t2, qo, qr)
