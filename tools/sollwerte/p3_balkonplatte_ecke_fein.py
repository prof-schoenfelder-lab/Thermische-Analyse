# /// script
# requires-python = ">=3.10"
# dependencies = ["gmsh", "scikit-fem", "numpy", "scipy"]
# ///
"""Vorabrechnung P3 (01.12.2026): Konvergiert die Wärmestromdichte in der Innenecke Wand/Platte der Balkonplatte
aus Übung 2? Netz global 25 mm, zu den Ecken (315; 1000) und (315; 1200) hin bis 0,05 mm verfeinert, quadratisch.

Aufruf:  uv run tools/sollwerte/p3_balkonplatte_ecke_fein.py

Ergebnis (01.12.2026): Wärmestrom 35,910 W/m und tiefste Oberflächentemperatur 15,296 °C stehen. Die Wärmestromdichte
am Eckknoten wächst bei jedem Halbieren um 1,5 bis 2 % weiter: über alle Elemente gemittelt 67,5 (3,1 mm) bis
74,9 W/m² (0,05 mm), nur über die Platte gemittelt (wie in Mechanical, wenn nicht über Körper gemittelt wird) 84,3
bis 95,2 W/m². Theorie: Ecke 270° mit Kalksandstein (λ 0,99) über Stahlbeton (λ 2,3), Neumann auf beiden Flächen:
k·tan(sπ/2) + tan(sπ) = 0 mit k = λ_KS/λ_StB gibt s = 0,746, also T ~ r^0,746 und Gradient ~ r^-0,254: kein
Grenzwert (Singularität). Bei gleichem Material wäre s = 2/3; an einer symmetrischen Ecke wie der Gebäudeecke aus P1
fällt dieser Anteil weg.
"""
import os, sys
import numpy as np, gmsh
from scipy.optimize import brentq
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import p3_balkonplatte as bp
from skfem import Basis, BilinearForm, ElementTriP2, FacetBasis, LinearForm, MeshTri, asm, solve
from skfem.helpers import dot, grad
MM = bp.MM

k = bp.LAM_KS / bp.LAM_STB
s = brentq(lambda s: k * np.tan(s * np.pi / 2) + np.tan(s * np.pi), 0.67, 0.99)
print(f"Exponent Ecke KS/Stahlbeton: T ~ r^{s:.3f}, Gradient ~ r^{s-1:.3f} (gleiches Material: r^-0,333)")

def netz(hmin, hmax=0.025):
    gmsh.initialize(); gmsh.option.setNumber("General.Terminal", 0); gmsh.model.add("b"); occ = gmsh.model.occ
    fl = [occ.addRectangle(0, 0, 0, 140*MM, 1000*MM), occ.addRectangle(0, 1200*MM, 0, 140*MM, 1000*MM),
          occ.addRectangle(140*MM, 0, 0, 175*MM, 1000*MM), occ.addRectangle(140*MM, 1200*MM, 0, 175*MM, 1000*MM),
          occ.addRectangle(-1500*MM, 1000*MM, 0, 2815*MM, 200*MM), occ.addRectangle(60*MM, 1000*MM, 0, 80*MM, 200*MM)]
    occ.synchronize(); occ.fragment([(2, f) for f in fl], []); occ.synchronize()
    e = 1e-7
    pts = [t for y in (1000, 1200) for (_, t) in gmsh.model.getEntitiesInBoundingBox(315*MM-e, y*MM-e, -e, 315*MM+e, y*MM+e, e, 0)]
    F = gmsh.model.mesh.field
    d = F.add("Distance"); F.setNumbers(d, "PointsList", pts)
    th = F.add("Threshold"); F.setNumber(th, "InField", d); F.setNumber(th, "SizeMin", hmin); F.setNumber(th, "SizeMax", hmax)
    F.setNumber(th, "DistMin", 0); F.setNumber(th, "DistMax", (hmax - hmin) / 0.25); F.setAsBackgroundMesh(th)
    for o in ("Mesh.MeshSizeExtendFromBoundary", "Mesh.MeshSizeFromPoints", "Mesh.MeshSizeFromCurvature"): gmsh.option.setNumber(o, 0)
    gmsh.model.mesh.generate(2)
    tags, xyz, _ = gmsh.model.mesh.getNodes(); p = xyz.reshape(-1, 3)[:, :2]; idx = {t: i for i, t in enumerate(tags)}
    ty, _, kn = gmsh.model.mesh.getElements(2); t = np.array([idx[q] for q in kn[list(ty).index(2)]]).reshape(-1, 3)
    gmsh.finalize()
    used = np.unique(t); neu = -np.ones(len(p), int); neu[used] = np.arange(len(used))
    return MeshTri(p[used].T, neu[t].T)

def rechnen(hmin):
    m = netz(hmin)
    xm, ym = m.p[:, m.t].mean(axis=1) / MM
    platte = (ym > 1000) & (ym < 1200)
    lam = np.where(platte, bp.LAM_STB, np.where(xm < 140, bp.LAM_EPS, bp.LAM_KS))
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
    hi, he = 1 / bp.R_SI, 1 / bp.R_SE
    A = K + asm(BilinearForm(lambda u, v, w: he * u * v), fa) + asm(BilinearForm(lambda u, v, w: hi * u * v), fi)
    f = asm(LinearForm(lambda v, w: he * bp.T_AUSSEN * v), fa) + asm(LinearForm(lambda v, w: hi * bp.T_INNEN * v), fi)
    u = solve(A, f)
    phi = asm(LinearForm(lambda v, w: hi * (bp.T_INNEN - w["u"]) * v), fi, u=fi.interpolate(u)).sum()
    be = Basis(m, e, quadrature=(np.array([[0.0, 1.0, 0.0], [0.0, 0.0, 1.0]]), np.ones(3) / 3))
    g = be.interpolate(u).grad
    auf = np.unique(m.facets[:, ri])
    ecke = auf[np.argmin(np.hypot(m.p[0, auf] / MM - 315, m.p[1, auf] / MM - 1200))]
    erg = {}
    for name, maske in (("alle", np.ones(m.t.shape[1], bool)), ("Platte", platte), ("Wand", ~platte)):
        s_, z = np.zeros((2, m.p.shape[1])), np.zeros(m.p.shape[1])
        for kk in range(3):
            w = maske.astype(float)
            np.add.at(s_[0], m.t[kk], w * lam * g[0][:, kk]); np.add.at(s_[1], m.t[kk], w * lam * g[1][:, kk]); np.add.at(z, m.t[kk], w)
        erg[name] = np.hypot(*(s_[:, ecke] / max(z[ecke], 1)))
    return phi, u[auf].min(), erg, m.t.shape[1]

for hmin in (3.125, 1.5625, 0.78125, 0.390625, 0.1953125, 0.09765625, 0.048828125):
    phi, tmin, q, n = rechnen(hmin * MM)
    print(f"Ecke {hmin:7.3f} mm ({n:>6} El.): Wärmestrom {phi:.3f} W/m, T_si {tmin:.3f} °C, q Ecke gemittelt {q['alle']:.1f}, nur Platte {q['Platte']:.1f}, nur Wand {q['Wand']:.1f} W/m²")
