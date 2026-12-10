# /// script
# requires-python = ">=3.10"
# dependencies = ["gmsh", "scikit-fem", "numpy", "scipy"]
# ///
"""Sollwerte P4 Übung 2: Fußbodenheizung heizt auf, 2D instationär, unabhängig von ANSYS.

Aufruf:  uv run tools/sollwerte/p4_fussbodenheizung.py

Geometrie und Randbedingungen wie Praktikum 1 Übung 3 (Zementestrich 65 mm, Rohr Ø 16 mm, Mitte 20 mm über der
Dämmung, Rohrabstand 150 mm; Wasser 35 °C mit α = 1000 W/(m²·K), oben α = 10,8 W/(m²·K) bei 20 °C, sonst adiabat),
hier als Halbmodell: Symmetrielinie durch die Rohrachse (x = 0) und mittig zwischen zwei Rohren (x = 75 mm).
Neu für die instationäre Rechnung: Zementestrich ρ = 2000 kg/m³, c = 1000 J/(kg·K) (DIN EN ISO 10456, Tab. 3).
Start: Estrich überall 20 °C (Heizung war aus), zur Zeit 0 strömt Wasser mit 35 °C.

Quadratische Dreiecke (P2), konsistente Wärmekapazitätsmatrix, Rückwärts-Euler mit festem Zeitschritt
(wie ANSYS mit Auto Time Stepping Off; TINTP THETA = 1,0).
"""
import gmsh
import numpy as np
from scipy.sparse.linalg import splu
from skfem import Basis, BilinearForm, ElementTriP2, FacetBasis, LinearForm, MeshTri, asm
from skfem.helpers import dot, grad

LAM, RHO, C = 1.4, 2000.0, 1000.0
B, H, YR, R = 0.075, 0.065, 0.020, 0.008
ALPHA_O, T_RAUM, ALPHA_W, T_WASSER, T_START = 10.8, 20.0, 1000.0, 35.0, 20.0


def netz(h):
    gmsh.initialize()
    gmsh.option.setNumber("General.Terminal", 0)
    gmsh.model.add("m")
    occ = gmsh.model.occ
    r = occ.addRectangle(0, 0, 0, B, H)
    c = occ.addDisk(0, YR, 0, R, R)
    occ.cut([(2, r)], [(2, c)])
    occ.synchronize()
    gmsh.option.setNumber("Mesh.MeshSizeMax", h)
    gmsh.model.mesh.generate(2)
    tags, xyz, _ = gmsh.model.mesh.getNodes()
    p = xyz.reshape(-1, 3)[:, :2]
    idx = {t: i for i, t in enumerate(tags)}
    typen, _, knoten = gmsh.model.mesh.getElements(2)
    t = np.array([idx[k] for k in knoten[list(typen).index(2)]]).reshape(-1, 3)
    gmsh.finalize()
    return MeshTri(p.T, t.T)


def rechnen(h, dt, t_ende, zeiten):
    m = netz(h)
    basis = Basis(m, ElementTriP2())
    K = asm(BilinearForm(lambda u, v, w: LAM * dot(grad(u), grad(v))), basis)
    Cm = asm(BilinearForm(lambda u, v, w: RHO * C * u * v), basis)
    f = np.zeros(basis.N)
    oben = m.facets_satisfying(lambda x: np.abs(x[1] - H) < 1e-7)
    rohr = m.facets_satisfying(lambda x: np.hypot(x[0], x[1] - YR) < R + 1e-5)
    for facets, a, T in ((oben, ALPHA_O, T_RAUM), (rohr, ALPHA_W, T_WASSER)):
        fb = FacetBasis(m, ElementTriP2(), facets=facets)
        K = K + asm(BilinearForm(lambda u, v, w: a * u * v), fb)
        f = f + asm(LinearForm(lambda v, w: a * T * v), fb)
    fb_o = FacetBasis(m, ElementTriP2(), facets=oben)
    laenge = asm(LinearForm(lambda v, w: v), fb_o).sum()

    def werte(u):
        p = basis.probes(np.array([[0.0, B], [H, H]])) @ u          # über dem Rohr, zwischen den Rohren
        mittel = asm(LinearForm(lambda v, w: w["u"] * v), fb_o, u=fb_o.interpolate(u)).sum() / laenge
        return p[0], p[1], mittel, u.min(), u.max()

    stat = werte(splu(K.tocsc()).solve(f))
    lu = splu((Cm / dt + K).tocsc())
    u = np.full(basis.N, T_START)
    out, umin = {}, T_START
    schritte = {int(round(t / dt)): t for t in zeiten}
    for k in range(1, int(round(t_ende / dt)) + 1):
        u = lu.solve(Cm @ u / dt + f)
        umin = min(umin, u.min())
        if k in schritte:
            out[schritte[k]] = werte(u)
    return m, stat, out, umin


if __name__ == "__main__":
    a = LAM / (RHO * C)
    print(f"Übung 2 Fußbodenheizung heizt auf: a = {a:.3e} m²/s")
    for h in (0.002, 0.001):
        print(f"  Elementgröße {h*1000:.0f} mm: Δt_min = {h*h/(4*a):.2f} s")
    for dt in (10, 30, 60):
        print(f"  Zeitschritt {dt} s: Δx_max = {np.sqrt(4*a*dt)*1000:.2f} mm")
    zeiten = (600, 1800, 3600, 7200, 14400, 28800)
    for h, dt in ((0.002, 30.0), (0.002, 10.0), (0.001, 30.0), (0.001, 5.0)):
        m, stat, out, umin = rechnen(h, dt, 28800.0, zeiten)
        print(f"  Netz {h*1000:.0f} mm ({m.t.shape[1]} Dreiecke), Δt {dt:.0f} s, T_min aller Schritte {umin:.4f} °C")
        print(f"    stationär: über dem Rohr {stat[0]:.3f}, zwischen den Rohren {stat[1]:.3f}, Mittel {stat[2]:.3f} °C, "
              f"q oben {ALPHA_O*(stat[2]-T_RAUM):.2f} W/m²")
        for t in zeiten:
            o, z, mi, _, _ = out[t]
            print(f"    t = {t:5d} s ({t/3600:4.2f} h): über dem Rohr {o:7.3f} | zwischen {z:7.3f} | Mittel {mi:7.3f} °C | "
                  f"q oben {ALPHA_O*(mi-T_RAUM):6.2f} W/m² ({(mi-T_RAUM)/(stat[2]-T_RAUM)*100:5.1f} % von stationär)")
