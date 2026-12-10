"""Geometrie für Praktikum 4 als STEP, ebene Flächen in der x-y-Ebene, Einheit mm.

  p4_betonwand.step         Rechteck 300 x 50 (x = 0 innen, x = 300 außen)
  p4_aussenwand.step        zwei Rechtecke nebeneinander: Kalksandstein 175 x 50 (x = 0 bis 175), EPS 140 x 50
  p4_fussbodenheizung.step  Rechteck 75 x 65 ohne den Halbkreis r = 8 um (0; 20): Halbmodell, x = 0 ist die Rohrachse

Liest jede Datei danach wieder ein und prüft Flächenzahl, Kantenzahl und Flächeninhalt.

Aufruf (Mac, Pakete aus dem uv-Cache):
  uv run --offline --python 3.12 --with cadquery-ocp python p4_geometrie.py
"""
import math
import os
import sys

from OCP.BRep import BRep_Builder
from OCP.BRepAlgoAPI import BRepAlgoAPI_Cut
from OCP.BRepBuilderAPI import BRepBuilderAPI_MakeEdge, BRepBuilderAPI_MakeFace, BRepBuilderAPI_MakePolygon, BRepBuilderAPI_MakeWire
from OCP.BRepGProp import BRepGProp
from OCP.GProp import GProp_GProps
from OCP.IFSelect import IFSelect_RetDone
from OCP.Interface import Interface_Static
from OCP.STEPControl import STEPControl_AsIs, STEPControl_Reader, STEPControl_Writer
from OCP.TopAbs import TopAbs_EDGE, TopAbs_FACE
from OCP.TopExp import TopExp_Explorer
from OCP.TopoDS import TopoDS_Compound
from OCP.gp import gp_Ax2, gp_Circ, gp_Dir, gp_Pnt

HIER = os.path.dirname(os.path.abspath(__file__))


def rechteck(x0, y0, b, h):
    p = BRepBuilderAPI_MakePolygon()
    for x, y in ((x0, y0), (x0 + b, y0), (x0 + b, y0 + h), (x0, y0 + h)):
        p.Add(gp_Pnt(x, y, 0.0))
    p.Close()
    return BRepBuilderAPI_MakeFace(p.Wire()).Face()


def kreis(cx, cy, r):
    kante = BRepBuilderAPI_MakeEdge(gp_Circ(gp_Ax2(gp_Pnt(cx, cy, 0.0), gp_Dir(0, 0, 1)), r)).Edge()
    return BRepBuilderAPI_MakeFace(BRepBuilderAPI_MakeWire(kante).Wire()).Face()


def zusammen(*teile):
    c, b = TopoDS_Compound(), BRep_Builder()
    b.MakeCompound(c)
    for t in teile:
        b.Add(c, t)
    return c


def zaehlen(form):
    n = {}
    for art, name in ((TopAbs_FACE, "Flächen"), (TopAbs_EDGE, "Kanten")):
        ex, k = TopExp_Explorer(form, art), 0
        while ex.More():
            k += 1
            ex.Next()
        n[name] = k
    g = GProp_GProps()
    BRepGProp.SurfaceProperties_s(form, g)
    return n["Flächen"], n["Kanten"], g.Mass()


def schreiben(form, name, flaechen, inhalt):
    pfad = os.path.join(HIER, name)
    Interface_Static.SetCVal_s("write.step.unit", "MM")
    w = STEPControl_Writer()
    w.Transfer(form, STEPControl_AsIs)
    if w.Write(pfad) != IFSelect_RetDone:
        sys.exit("Schreiben fehlgeschlagen: " + name)
    r = STEPControl_Reader()
    if r.ReadFile(pfad) != IFSelect_RetDone:
        sys.exit("Lesen fehlgeschlagen: " + name)
    r.TransferRoots()
    f, k, a = zaehlen(r.OneShape())
    ok = f == flaechen and abs(a - inhalt) < 1e-6 * inhalt
    print("%-26s %d Flächen, %d Kanten (jede Fläche einzeln gezählt), %.3f mm² (Soll %.3f)  %s"
          % (name, f, k, a, inhalt, "ok" if ok else "FEHLER"))
    if not ok:
        sys.exit(1)


if __name__ == "__main__":
    schreiben(rechteck(0, 0, 300, 50), "p4_betonwand.step", 1, 300 * 50)
    schreiben(zusammen(rechteck(0, 0, 175, 50), rechteck(175, 0, 140, 50)), "p4_aussenwand.step", 2, 315 * 50)
    estrich = BRepAlgoAPI_Cut(rechteck(0, 0, 75, 65), kreis(0, 20, 8)).Shape()
    schreiben(estrich, "p4_fussbodenheizung.step", 1, 75 * 65 - math.pi * 64 / 2)
