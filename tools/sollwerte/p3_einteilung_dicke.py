# /// script
# requires-python = ">=3.10"
# dependencies = ["gmsh", "scikit-fem", "numpy", "meshio"]
# ///
"""Vorabrechnung P3 (Felix' Frage 30.11.2026): Lohnt eine Einteilung über die Dicke des Dämmrings (Face Meshing mit
Internal Number of Divisions) statt einer lokalen Elementgröße?

Aufruf:  uv run tools/sollwerte/p3_einteilung_dicke.py

Querschnitt des Fernwärmerohrs wie in p3_fernwaermerohr.py (Bodenblock 6 m × 3 m, nur die Dämmung, 80 °C innen,
Oberfläche 10 °C), Erdreich mit 50 mm und Übergang zum Ring. Dämmring entweder frei mit 25, 10 oder 5 mm (wie
„lokal“ im Beispiel) oder strukturiert mit n Lagen über die Dicke und m Teilungen am Umfang (wie mapped Face Meshing).
Quadratische Dreiecke mit gekrümmten Rändern (gmsh Ordnung 2, MeshTri2), die strukturierten Vierecke je in zwei
Dreiecke geteilt. Ausgewertet: Wärmeverlust (Reaktion) und größte Wärmestromdichte an der Innenfläche, an den
Eckknoten über die Nachbarelemente gemittelt wie in ANSYS, Bezug 54,56 W/m² (konvergiert, p3_fernwaermerohr.py).

Ergebnis (30.11.2026): Lagen über die Dicke helfen nur, wenn der Umfang mitgeht. 8 Lagen mit 16 Teilungen am Umfang
geben 21 % zu viel (dünne Elemente an der gekrümmten Innenkante), mit 24 Teilungen 1,2 %, mit 48 Teilungen 0,1 %;
lokal 10 mm frei ist schon auf 0,02 % genau. Im Querschnitt spart die Einteilung also nichts. In 3D liegt die
Ersparnis in Längsrichtung, wo sich die Temperatur nicht ändert (in ANSYS zu prüfen).
"""
import math
import os
import sys
import tempfile

import gmsh
import numpy as np
from skfem import Basis, BilinearForm, ElementTriP2, FacetBasis, MeshTri2, asm, condense, solve
from skfem.helpers import dot, grad

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import p3_fernwaermerohr as fw  # noqa: E402

H, RI, RA, GLOBAL = fw.H, fw.R2, fw.R3, 0.05
BEZUG = 54.56


def netz(h_ring=None, n=None, m=24):
    """Querschnitt mit dem Dämmring in vier Vierteln, frei mit h_ring oder strukturiert n × m, Erdreich bis 50 mm."""
    gmsh.initialize()
    gmsh.option.setNumber("General.Terminal", 0)
    gmsh.model.add("q")
    g = gmsh.model.geo
    c = g.addPoint(0, -H, 0)
    w = [k * math.pi / 2 for k in range(4)]
    pi_ = [g.addPoint(RI * math.cos(a), -H + RI * math.sin(a), 0) for a in w]
    pa_ = [g.addPoint(RA * math.cos(a), -H + RA * math.sin(a), 0) for a in w]
    ai = [g.addCircleArc(pi_[k], c, pi_[(k + 1) % 4]) for k in range(4)]
    aa = [g.addCircleArc(pa_[k], c, pa_[(k + 1) % 4]) for k in range(4)]
    rad = [g.addLine(pi_[k], pa_[k]) for k in range(4)]
    ring = [g.addPlaneSurface([g.addCurveLoop([rad[k], aa[k], -rad[(k + 1) % 4], -ai[k]])]) for k in range(4)]
    ecken = [g.addPoint(x, y, 0) for x, y in ((-3, 0), (3, 0), (3, -3), (-3, -3))]
    rand = [g.addLine(ecken[k], ecken[(k + 1) % 4]) for k in range(4)]
    boden = g.addPlaneSurface([g.addCurveLoop(rand), g.addCurveLoop(aa)])
    g.synchronize()
    f = gmsh.model.mesh.field
    felder = []
    if n:
        for k in range(4):
            gmsh.model.mesh.setTransfiniteCurve(rad[k], n + 1)
            gmsh.model.mesh.setTransfiniteCurve(ai[k], m // 4 + 1)
            gmsh.model.mesh.setTransfiniteCurve(aa[k], m // 4 + 1)
            gmsh.model.mesh.setTransfiniteSurface(ring[k])
        h_nah = 2 * math.pi * RA / m
    else:
        h_nah = h_ring
        k1 = f.add("Constant")
        f.setNumber(k1, "VIn", h_ring)
        f.setNumber(k1, "VOut", 1.0)
        f.setNumbers(k1, "SurfacesList", ring)
        felder.append(k1)
    d = f.add("Distance")
    f.setNumbers(d, "CurvesList", aa)
    f.setNumber(d, "Sampling", 200)
    t = f.add("Threshold")
    f.setNumber(t, "InField", d)
    f.setNumber(t, "SizeMin", h_nah)
    f.setNumber(t, "SizeMax", GLOBAL)
    f.setNumber(t, "DistMin", 0.0)
    f.setNumber(t, "DistMax", (GLOBAL - h_nah) / 0.2)
    mn = f.add("Min")
    f.setNumbers(mn, "FieldsList", felder + [t])
    f.setAsBackgroundMesh(mn)
    for option in ("Mesh.MeshSizeExtendFromBoundary", "Mesh.MeshSizeFromPoints", "Mesh.MeshSizeFromCurvature"):
        gmsh.option.setNumber(option, 0)
    gmsh.model.addPhysicalGroup(2, ring + [boden], 1)            # ohne den Mittelpunkt der Bögen als losen Knoten
    gmsh.model.mesh.generate(2)
    im_ring = sum(len(gmsh.model.mesh.getElements(2, s)[1][0]) for s in ring)
    gmsh.model.mesh.setOrder(2)
    gmsh.option.setNumber("Mesh.MshFileVersion", 2.2)
    datei = os.path.join(tempfile.mkdtemp(), "querschnitt.msh")
    gmsh.write(datei)
    gmsh.finalize()
    return MeshTri2.load(datei), im_ring


def rechnen(mesh):
    """Wärmeverlust in W/m und größte Wärmestromdichte innen (Eckknoten gemittelt) mit dem Winkel in Grad."""
    e = ElementTriP2()
    b = Basis(mesh, e)
    xm = mesh.p[:, mesh.t].mean(axis=1)
    lam = np.where(np.hypot(xm[0], xm[1] + H) < RA, fw.LAM_PUR, fw.LAM_ERDE)
    K = asm(BilinearForm(lambda u, v, w: w["lam"] * dot(grad(u), grad(v))), b,
            lam=np.repeat(lam[:, None], b.X.shape[1], axis=1))
    oben = b.get_dofs(mesh.facets_satisfying(lambda x: np.abs(x[1]) < 1e-9, boundaries_only=True)).all()
    innen = b.get_dofs(mesh.facets_satisfying(lambda x: np.abs(np.hypot(x[0], x[1] + H) - RI) < 2e-3,
                                              boundaries_only=True)).all()
    x = np.zeros(b.N)
    x[oben], x[innen] = 10.0, 80.0
    u = solve(*condense(K, np.zeros(b.N), x=x, D=np.concatenate([oben, innen])))
    be = Basis(mesh, e, quadrature=(np.array([[0.0, 1.0, 0.0], [0.0, 0.0, 1.0]]), np.ones(3) / 3))   # an den Ecken
    g = be.interpolate(u).grad
    summe, zahl = np.zeros((2, mesh.p.shape[1])), np.zeros(mesh.p.shape[1])
    for k in range(3):
        np.add.at(summe[0], mesh.t[k], g[0][:, k])
        np.add.at(summe[1], mesh.t[k], g[1][:, k])
        np.add.at(zahl, mesh.t[k], 1)
    gm = summe / np.maximum(zahl, 1)
    r = np.hypot(mesh.p[0], mesh.p[1] + H)
    auf = np.where(np.abs(r - RI) < 1e-6)[0]
    q = fw.LAM_PUR * np.abs((gm[0][auf] * mesh.p[0][auf] + gm[1][auf] * (mesh.p[1][auf] + H)) / r[auf])
    j = np.argmax(q)
    return (K @ u)[innen].sum(), q[j], math.degrees(math.atan2(mesh.p[1][auf][j] + H, mesh.p[0][auf][j]))


if __name__ == "__main__":
    faelle = [("lokal 25 mm", dict(h_ring=0.025)), ("lokal 10 mm", dict(h_ring=0.010)), ("lokal 5 mm", dict(h_ring=0.005))]
    faelle += [(f"{n} Lagen x {m}", dict(n=n, m=m)) for m in (16, 24, 48) for n in (2, 4, 8)]
    for name, kw in faelle:
        mesh, im_ring = netz(**kw)
        verlust, q_max, winkel = rechnen(mesh)
        print(f"{name:<13} Ring {im_ring:>4} Dreiecke: Wärmeverlust {verlust:.3f} W/m, "
              f"Wärmestromdichte innen max. {q_max:.2f} W/m² ({100 * (q_max / BEZUG - 1):+.2f} %) bei {winkel:.0f}°")
