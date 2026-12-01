# /// script
# requires-python = ">=3.10"
# dependencies = ["gmsh", "scikit-fem", "numpy"]
# ///
"""Sollwerte P3, Übung 3 (Felix 01.12.2026): ungedämmtes Flanschpaar an einem gedämmten Heizungsrohr, rotationssymmetrisch.

Aufruf:  uv run tools/sollwerte/p3_flansch.py

Daten:
- Stahlrohr DN 50: Ø 60,3 × 2,9 mm (EN 10220), λ = 50 W/(m·K)
- Flansch Typ 01 PN 16 DN 50 nach EN 1092-1: Ø 165 mm, 20 mm dick (Händlerangaben, z. B. tbs-online, ahlsell);
  vereinfacht als Scheibe, Schrauben und Dichtung weggelassen, die beiden Flansche liegen Stahl an Stahl
- Dämmung Mineralwolle 50 mm, λ = 0,035 W/(m·K); sie endet 50 mm vor dem Flansch (Platz für die Schrauben)
- Wasser 80 °C an der Innenwand des Rohrs, Raumluft 20 °C, α = 10 W/(m²·K) (Konvektion und Strahlung zusammen)

Modell: Halbschnitt rechts der Drehachse (x = Radius, y = Rohrachse), dazu Symmetrie in der Mitte des Flanschpaars
(y = 0): ein Flansch, 1000 mm Rohr. Schnitt bei y = 1000 mm adiabat (dort fließt die Wärme nur noch radial).
Gerechnet: Rohr ohne Flansch (Gegenprobe zur Handrechnung), mit ungedämmtem Flanschpaar und mit Dämmkappe 50 mm
um den Flansch. Quadratische Dreiecke, rotationssymmetrische Form (r als Gewicht), Wärmestrom für 360°.
"""
import math

import gmsh
import numpy as np
from skfem import Basis, BilinearForm, ElementTriP2, FacetBasis, LinearForm, MeshTri, asm, condense, solve
from skfem.helpers import dot, grad

RI, RA = 0.02725, 0.03015                # Stahlrohr innen und außen in m
RF, HF = 0.0825, 0.020                   # Flansch: Radius, Dicke
FREI = 0.050                             # blankes Rohr zwischen Flansch und Dämmung
RD = RA + 0.050                          # Dämmung außen
RK = RF + 0.050                          # Dämmkappe außen
LAENGE = 1.0
LAM_ST, LAM_D = 50.0, 0.035
T_W, T_L, ALPHA = 80.0, 20.0, 10.0


def handrechnung():
    """Wärmeverlust je Meter des gedämmten Rohrs: Stahl und Dämmung als Hohlzylinder, außen Konvektion."""
    r_ges = math.log(RA / RI) / (2 * math.pi * LAM_ST) + math.log(RD / RA) / (2 * math.pi * LAM_D) + 1 / (ALPHA * 2 * math.pi * RD)
    return (T_W - T_L) / r_ges


def rechtecke(fall):
    """Rechtecke (r0, y0, r1, y1, Material) des Falls: ohne, flansch oder kappe."""
    teile = [(RI, 0.0, RA, LAENGE, "stahl")]
    if fall == "ohne":
        return teile + [(RA, 0.0, RD, LAENGE, "daemmung")]
    teile += [(RA, 0.0, RF, HF, "stahl"), (RA, HF + FREI, RD, LAENGE, "daemmung")]
    if fall == "kappe":
        teile += [(RA, HF, RK, HF + FREI, "daemmung"), (RF, 0.0, RK, HF, "daemmung")]
    return teile


def netz(fall, h_fein):
    gmsh.initialize()
    gmsh.option.setNumber("General.Terminal", 0)
    gmsh.model.add(fall)
    occ = gmsh.model.occ
    flaechen = [(2, occ.addRectangle(r0, y0, 0, r1 - r0, y1 - y0)) for r0, y0, r1, y1, _ in rechtecke(fall)]
    occ.fragment(flaechen[:1], flaechen[1:])
    occ.synchronize()
    f = gmsh.model.mesh.field
    nah = f.add("Box")                                            # fein am Flansch und am Ende der Dämmung
    f.setNumber(nah, "VIn", h_fein)
    f.setNumber(nah, "VOut", 8 * h_fein)
    f.setNumber(nah, "XMin", RI)
    f.setNumber(nah, "XMax", RK + 0.01)
    f.setNumber(nah, "YMin", 0.0)
    f.setNumber(nah, "YMax", HF + FREI + 0.06)
    f.setNumber(nah, "Thickness", 0.15)
    wand = f.add("Box")                                           # Rohrwand über die ganze Länge
    f.setNumber(wand, "VIn", 1.5 * h_fein)
    f.setNumber(wand, "VOut", 8 * h_fein)
    f.setNumber(wand, "XMin", RI)
    f.setNumber(wand, "XMax", RA + 0.003)
    f.setNumber(wand, "YMin", 0.0)
    f.setNumber(wand, "YMax", LAENGE)
    mn = f.add("Min")
    f.setNumbers(mn, "FieldsList", [nah, wand])
    f.setAsBackgroundMesh(mn)
    for option in ("Mesh.MeshSizeExtendFromBoundary", "Mesh.MeshSizeFromPoints", "Mesh.MeshSizeFromCurvature"):
        gmsh.option.setNumber(option, 0)
    gmsh.model.mesh.generate(2)
    tags, xyz, _ = gmsh.model.mesh.getNodes()
    p = xyz.reshape(-1, 3)[:, :2]
    typen, _, knoten = gmsh.model.mesh.getElements(2)
    idx = {t: i for i, t in enumerate(tags)}
    t = np.array([idx[k] for k in knoten[list(typen).index(2)]]).reshape(-1, 3)
    gmsh.finalize()
    benutzt = np.unique(t)                                        # nur Knoten, die zu Elementen gehören
    neu = -np.ones(len(p), dtype=int)
    neu[benutzt] = np.arange(len(benutzt))
    return MeshTri(p[benutzt].T, neu[t].T)


def rechnen(fall, h_fein=0.001):
    """Wärmestrom am Rohr innen in W (360°, Modell y = 0 bis 1000 mm) und Zahl der Elemente."""
    m = netz(fall, h_fein)
    e = ElementTriP2()
    b = Basis(m, e)
    xm = m.p[:, m.t].mean(axis=1)
    lam = np.full(xm.shape[1], LAM_D)
    for r0, y0, r1, y1, mat in rechtecke(fall):
        if mat == "stahl":
            lam[(xm[0] > r0) & (xm[0] < r1) & (xm[1] > y0) & (xm[1] < y1)] = LAM_ST
    K = asm(BilinearForm(lambda u, v, w: w["lam"] * dot(grad(u), grad(v)) * w.x[0]), b,
            lam=np.repeat(lam[:, None], b.X.shape[1], axis=1))
    eps = 1e-7
    innen = m.facets_satisfying(lambda x: np.abs(x[0] - RI) < eps, boundaries_only=True)
    adiabat = m.facets_satisfying(lambda x: (np.abs(x[1]) < eps) | (np.abs(x[1] - LAENGE) < eps), boundaries_only=True)
    konv = np.setdiff1d(m.boundary_facets(), np.concatenate([innen, adiabat]))
    fb = FacetBasis(m, e, facets=konv)
    K = K + asm(BilinearForm(lambda u, v, w: ALPHA * u * v * w.x[0]), fb)
    f = asm(LinearForm(lambda v, w: ALPHA * T_L * v * w.x[0]), fb)
    d = b.get_dofs(innen).all()
    x = np.zeros(b.N)
    x[d] = T_W
    u = solve(*condense(K, f, x=x, D=d))
    return 2 * math.pi * (K @ u - f)[d].sum(), m.t.shape[1]


if __name__ == "__main__":
    q = handrechnung()
    print(f"Handrechnung gedämmtes Rohr: {q:.3f} W/m")
    for h in (0.002, 0.001, 0.0005):
        q_ohne, n_ohne = rechnen("ohne", h)
        q_fl, n_fl = rechnen("flansch", h)
        q_ka, n_ka = rechnen("kappe", h)
        zusatz = 2 * (q_fl - q_ohne)
        zusatz_k = 2 * (q_ka - q_ohne)
        print(f"Netz {1000 * h:.1f} mm am Flansch: ohne Flansch {q_ohne:.3f} W ({n_ohne} El.), "
              f"mit Flansch {q_fl:.3f} W ({n_fl} El.), mit Kappe {q_ka:.3f} W ({n_ka} El.)")
        print(f"   Zusatz Flanschpaar {zusatz:.2f} W = {zusatz / q_ohne:.2f} m Rohr; mit Kappe {zusatz_k:.2f} W = "
              f"{zusatz_k / q_ohne:.2f} m Rohr ({100 * (1 - zusatz_k / zusatz):.0f} % weniger)")
    print(f"Gegenprobe ohne Flansch gegen Handrechnung: {q_ohne / q - 1:+.3%}")
