# -*- coding: utf-8 -*-
"""Praktikum 4, Instationaer I: ein System in Mechanical aufbauen, loesen und
auswerten (IronPython 2.7, ANSYS 2025 R2). Nur ASCII in dieser Datei.

Gestartet von p4_aufbauen.wbjn je System mit den Namen
  P4_FALL     Lauf 1 (p4_aufbauen.wbjn): wand | wand_grob | u1 | u2
              Lauf 2 (p4_stufen23.wbjn): tag_beton | tag_wdvs | tage3_20 | tage3_12 | start_nacht
  P4_ORDNER   Ordner fuer Ergebnis- und Logdatei
  P4_STEMPEL  Zeitstempel des Laufs (Dateinamen)
Laeuft auch allein (Mechanical > Automation > Scripting): die drei Namen
setzen, dann execfile auf diese Datei.

Geometrie in mm aus p4_geometrie.py, Lage in der x-y-Ebene:
  wand, wand_grob  Rechteck 300 x 50, x = 0 innen, x = 300 aussen
  u1               Kalksandstein x = 0 bis 175, EPS x = 175 bis 315, Hoehe 50
  u2               Estrich 75 x 65 ohne Halbkreis r = 8 um (0; 20); x = 0 Rohrachse,
                   A = (0; 65) ueber dem Rohr, B = (75; 65) zwischen den Rohren
Objekte werden ueber ihre Lage gefunden, nicht ueber IDs.
Sollwerte aus tools/sollwerte/p4_wand.py und p4_fussbodenheizung.py.

Lauf 2 (Stufe 2 und 3 der Kursseite): Sonne und Aussenluft als Tabelle ueber die Zeit
(Tagesverlauf: Sonne 0 -> 700 W/m2 nach 6 h -> 0 nach 12 h, nachts 0; Aussenluft 12 -> 20 -> 12 C),
andere Anfangstemperatur, und im Fall start_nacht der Start aus einer Steady-State Thermal
im selben Modell (Solution mit dem Setup der Transient Thermal verknuepft).
"""
import os
import time
import traceback

CASE = "%s" % P4_FALL  # noqa: F821
FOLDER = "%s" % P4_ORDNER  # noqa: F821
try:
    STAMP = "%s" % P4_STEMPEL  # noqa: F821
except NameError:
    STAMP = time.strftime("%Y-%m-%d_%H%M")

TOL = 1e-3  # mm
T0 = 20.0   # Anfangstemperatur in C

# breite, hoehe: Abmessungen in mm (fuer den Massstab der CAD-Einheit)
# koerper: (Material, x von, x bis)
# rb: Randbedingungen, Kante als ("x", Wert) = alle Kanten bei diesem x,
#     ("y", Wert) oder ("bogen", cx, cy, r)
# erg: (Name, Ort, {Zeit in s: (Soll in C, Toleranz)}); Ort wie Kante oder ("punkt", x, y)
CASES = {
    "wand": dict(
        titel="Beispiel 1 Betonwand (Netz 5 mm, dt 20 s, 4 h)",
        breite=300.0, hoehe=50.0, netz=5.0, dt=20.0, ende=14400.0,
        koerper=[("Beton", 0.0, 300.0)],
        rb=[("konvektion", ("x", 0.0), 8.0, 20.0), ("konvektion", ("x", 300.0), 30.0, 20.0),
            ("waermestromdichte", ("x", 300.0), 700.0)],
        erg=[("aussen", ("x", 300.0), {600: (30.507, 0.1), 1800: (34.053, 0.1), 3600: (36.128, 0.1),
                                        7200: (37.916, 0.1), 14400: (39.358, 0.1)}),
             ("innen", ("x", 0.0), {3600: (20.000, 0.05), 14400: (20.107, 0.05)})],
        tmin=(20.000, 0.005)),
    "wand_grob": dict(
        titel="Beispiel 2 Betonwand grob (Netz 15 mm, dt 0,6 s, 60 s)",
        breite=300.0, hoehe=50.0, netz=15.0, dt=0.6, ende=60.0,
        koerper=[("Beton", 0.0, 300.0)],
        rb=[("konvektion", ("x", 0.0), 8.0, 20.0), ("konvektion", ("x", 300.0), 30.0, 20.0),
            ("waermestromdichte", ("x", 300.0), 700.0)],
        erg=[("aussen", ("x", 300.0), {6: (21.091, 0.05), 60: (24.584, 0.05)})],
        tmin=(19.883, 0.02)),
    "u1": dict(
        titel="Uebung 1 Aussenwand (Netz 5 mm, dt 15 s, 2 h)",
        breite=315.0, hoehe=50.0, netz=5.0, dt=15.0, ende=7200.0,
        koerper=[("Kalksandstein", 0.0, 175.0), ("EPS", 175.0, 315.0)],
        rb=[("konvektion", ("x", 0.0), 7.7, 20.0), ("konvektion", ("x", 315.0), 25.0, 20.0),
            ("waermestromdichte", ("x", 315.0), 400.0)],
        erg=[("aussen", ("x", 315.0), {60: (34.387, 0.1), 600: (35.527, 0.1), 7200: (35.838, 0.1)}),
             ("trennfuge", ("x", 175.0), {7200: (20.212, 0.05)}),
             ("innen", ("x", 0.0), {7200: (20.003, 0.05)})],
        tmin=(20.000, 0.005)),
    "u2": dict(
        titel="Uebung 2 Fussbodenheizung (Netz 2 mm, dt 30 s, 4 h)",
        breite=75.0, hoehe=65.0, netz=2.0, dt=30.0, ende=14400.0,
        koerper=[("Zementestrich", 0.0, 75.0)],
        rb=[("konvektion", ("y", 65.0), 10.8, 20.0), ("konvektion", ("bogen", 0.0, 20.0, 8.0), 1000.0, 35.0)],
        erg=[("A ueber dem Rohr", ("punkt", 0.0, 65.0), {3600: (27.444, 0.1), 7200: (29.067, 0.1),
                                                          14400: (29.778, 0.1)}),
             ("B zwischen den Rohren", ("punkt", 75.0, 65.0), {3600: (24.849, 0.1), 7200: (27.476, 0.1)})],
        tmin=(20.000, 0.005)),
}

H = 3600.0


def tagesverlauf(tage):
    """Tabellen (Zeit in s, Wert) fuer Sonne in W/m2 und Aussenluft in C, je Tag vier Stuetzpunkte."""
    sonne, luft = [(0.0, 0.0)], [(0.0, 12.0)]
    for d in range(tage):
        for h, q, t in ((6, 700.0, 20.0), (12, 0.0, 12.0), (24, 0.0, 12.0)):
            sonne.append(((24 * d + h) * H, q))
            luft.append(((24 * d + h) * H, t))
    return sonne, luft


SONNE1, LUFT1 = tagesverlauf(1)
SONNE3, LUFT3 = tagesverlauf(3)
BETON_KOERPER = [("Beton", 0.0, 300.0)]


def rb_tag(x_aussen, sonne, luft):
    return [("konvektion", ("x", 0.0), 8.0, 20.0), ("konvektion", ("x", x_aussen), 30.0, luft),
            ("waermestromdichte", ("x", x_aussen), sonne)]


CASES.update({
    "tag_beton": dict(
        titel="Stufe 2 Beispiel: Betonwand im Tagesverlauf (Netz 5 mm, dt 60 s, 24 h, Start 20 C)",
        breite=300.0, hoehe=50.0, netz=5.0, dt=60.0, ende=24 * H, koerper=BETON_KOERPER,
        rb=rb_tag(300.0, SONNE1, LUFT1),
        erg=[("aussen", ("x", 300.0), {3 * H: (24.459, 0.1), 6 * H: (37.140, 0.1), 9 * H: (28.803, 0.1),
                                        12 * H: (16.440, 0.1), 24 * H: (13.012, 0.1)}),
             ("innen", ("x", 0.0), {6 * H: (19.976, 0.05), 12 * H: (20.863, 0.05), 18 * H: (20.818, 0.05),
                                    24 * H: (19.907, 0.05)})]),
    "tag_wdvs": dict(
        titel="Stufe 2 Uebung: gedaemmte Aussenwand im Tagesverlauf (Netz 5 mm, dt 60 s, 24 h, Start 20 C)",
        breite=315.0, hoehe=50.0, netz=5.0, dt=60.0, ende=24 * H,
        koerper=[("Kalksandstein", 0.0, 175.0), ("EPS", 175.0, 315.0)],
        rb=rb_tag(315.0, SONNE1, LUFT1),
        erg=[("aussen", ("x", 315.0), {3 * H: (27.539, 0.1), 6 * H: (43.078, 0.1), 9 * H: (27.671, 0.1),
                                        12 * H: (12.133, 0.1)}),
             ("trennfuge", ("x", 175.0), {6 * H: (20.290, 0.05), 9 * H: (20.438, 0.05), 12 * H: (20.258, 0.05)}),
             ("innen", ("x", 0.0), {12 * H: (20.134, 0.05)})]),
    "tage3_20": dict(
        titel="Stufe 3 Uebung: Betonwand drei Tage, Start ueberall 20 C (Netz 5 mm, dt 60 s, 72 h)",
        breite=300.0, hoehe=50.0, netz=5.0, dt=60.0, ende=72 * H, koerper=BETON_KOERPER,
        rb=rb_tag(300.0, SONNE3, LUFT3),
        erg=[("aussen", ("x", 300.0), {6 * H: (37.140, 0.1), 72 * H: (12.954, 0.1)}),
             ("innen", ("x", 0.0), {6 * H: (19.976, 0.05), 24 * H: (19.907, 0.05), 48 * H: (19.745, 0.05),
                                    72 * H: (19.725, 0.05)})]),
    "tage3_12": dict(
        titel="Stufe 3 Uebung: Betonwand drei Tage, Start ueberall 12 C (Netz 5 mm, dt 60 s, 72 h)",
        breite=300.0, hoehe=50.0, netz=5.0, dt=60.0, ende=72 * H, koerper=BETON_KOERPER, start=12.0,
        rb=rb_tag(300.0, SONNE3, LUFT3),
        erg=[("aussen", ("x", 300.0), {6 * H: (36.054, 0.1)}),
             ("innen", ("x", 0.0), {6 * H: (16.790, 0.1), 24 * H: (19.239, 0.05), 48 * H: (19.664, 0.05),
                                    72 * H: (19.716, 0.05)})]),
    "start_nacht": dict(
        titel="Stufe 3 Beispiel: Betonwand, Start aus der stationaeren Nacht, dann Tagesverlauf (dt 60 s, 24 h)",
        breite=300.0, hoehe=50.0, netz=5.0, dt=60.0, ende=24 * H, koerper=BETON_KOERPER, start=None,
        # Nacht stationaer: innen 20 C, aussen 12 C, keine Sonne
        rb_stationaer=[("konvektion", ("x", 0.0), 8.0, 20.0), ("konvektion", ("x", 300.0), 30.0, 12.0)],
        erg_stationaer=[("Nacht innen", ("x", 0.0), 18.261, 0.05), ("Nacht aussen", ("x", 300.0), 12.464, 0.05)],
        rb=rb_tag(300.0, SONNE1, LUFT1),
        erg=[("aussen", ("x", 300.0), {6 * H: (36.475, 0.1), 12 * H: (16.095, 0.1), 24 * H: (12.895, 0.1)}),
             ("innen", ("x", 0.0), {6 * H: (18.399, 0.05), 12 * H: (19.834, 0.05), 18 * H: (20.202, 0.05),
                                    24 * H: (19.543, 0.05)})]),
})


def safe(obj):
    try:
        return ("%s" % obj).encode("ascii", "replace")
    except Exception:
        return repr(obj)


def log(msg):
    f = open(os.path.join(FOLDER, "p4_%s.log" % STAMP), "a")
    f.write("%s %-9s %s\r\n" % (time.strftime("%H:%M:%S"), CASE, msg))
    f.close()


def out(msg):
    f = open(os.path.join(FOLDER, "p4_ergebnisse_%s.txt" % STAMP), "a")
    f.write("%s\r\n" % msg)
    f.close()
    log(msg)


def attempt(what, *ways):
    """Erste Variante, die ohne Fehler laeuft; alle Fehler ins Log."""
    for i, way in enumerate(ways):
        try:
            way()
            log("%s gesetzt (Variante %d)" % (what, i + 1))
            return True
        except Exception as e:
            log("%s Variante %d: %s" % (what, i + 1, safe(getattr(e, "Message", None) or e)))
    out("  FEHLER: %s liess sich nicht setzen (Details im Log)" % what)
    return False


def quantity(value, *units):
    """Quantity mit der ersten Einheit, die Mechanical annimmt."""
    for u in units:
        try:
            return Quantity(float(value), u)  # noqa: F821
        except Exception as e:
            log("Einheit %s: %s" % (u, safe(e)))
    raise RuntimeError("keine Einheit passt: %s" % (units,))


def seconds(t):
    return quantity(t, "sec", "s")


def edge_ends(edge):
    try:
        vs = list(edge.Vertices)
        if len(vs) == 2:
            return vs
    except Exception:
        pass
    return [edge.StartVertex, edge.EndVertex]


class Geo(object):
    """Koerper, Kanten und Punkte ueber die Lage in mm ab der Ecke unten links."""

    def __init__(self, cfg):
        self.bodies = list(Model.Geometry.GetChildren(DataModelObjectCategory.Body, True))  # noqa: F821
        self.edges, verts = [], {}
        for b in self.bodies:
            for e in b.GetGeoBody().Edges:
                self.edges.append(e)
                for v in edge_ends(e):
                    verts[int(v.Id)] = v
        self.verts = list(verts.values())
        xs = [v.X for v in self.verts]
        ys = [v.Y for v in self.verts]
        zs = [v.Z for v in self.verts]
        self.origin = (min(xs), min(ys))
        self.scale = (max(xs) - min(xs)) / cfg["breite"]  # CAD-Einheiten je mm
        hoehe = (max(ys) - min(ys)) / self.scale
        if abs(hoehe - cfg["hoehe"]) > TOL or (max(zs) - min(zs)) / self.scale > TOL:
            raise RuntimeError("Geometrie %.4f mm hoch, z-Ausdehnung %.4g: erwartet %g mm in der x-y-Ebene"
                               % (hoehe, max(zs) - min(zs), cfg["hoehe"]))
        out("  Geometrie: %d Koerper, %d Kanten, %g x %.3f mm, 1 CAD-Einheit = %.6g mm"
            % (len(self.bodies), len(self.edges), cfg["breite"], hoehe, 1.0 / self.scale))

    def mm(self, v):
        return ((v.X - self.origin[0]) / self.scale, (v.Y - self.origin[1]) / self.scale)

    def body_range(self, body):
        xs = [self.mm(v)[0] for e in body.GetGeoBody().Edges for v in edge_ends(e)]
        return min(xs), max(xs)

    def find(self, where):
        kind = where[0]
        ids = []
        if kind == "punkt":
            for v in self.verts:
                p = self.mm(v)
                if abs(p[0] - where[1]) < TOL and abs(p[1] - where[2]) < TOL:
                    ids.append(int(v.Id))
        else:
            for e in self.edges:
                p, q = [self.mm(v) for v in edge_ends(e)]
                if kind == "x":
                    hit = abs(p[0] - where[1]) < TOL and abs(q[0] - where[1]) < TOL
                elif kind == "y":
                    hit = abs(p[1] - where[1]) < TOL and abs(q[1] - where[1]) < TOL
                else:  # bogen: beide Enden auf dem Kreis
                    hit = all(abs(((s[0] - where[1]) ** 2 + (s[1] - where[2]) ** 2) ** 0.5 - where[3]) < TOL
                              for s in (p, q))
                if hit:
                    ids.append(int(e.Id))
        if not ids:
            raise RuntimeError("nichts gefunden bei %s" % (where,))
        return ids


def selection(ids):
    sel = ExtAPI.SelectionManager.CreateSelectionInfo(SelectionTypeEnum.GeometryEntities)  # noqa: F821
    sel.Ids = [int(i) for i in ids]
    return sel


def named_selection(name, ids):
    ns = Model.AddNamedSelection()  # noqa: F821
    ns.Location = selection(ids)
    ns.Name = name
    return ns


def where_name(where):
    return "_".join(("%g" % w if not isinstance(w, str) else w) for w in where).replace(".", "p")


def constant(field, q, ende, what):
    """Fester Wert von 0 bis zur Endzeit (sonst rampt Mechanical von 0 hoch) oder eine Tabelle:
    q ist dann eine Liste (Zeit in s, Quantity), dazwischen rechnet Mechanical linear."""
    paare = q if isinstance(q, list) else [(0.0, q), (ende, q)]

    def table():
        field.Inputs[0].DiscreteValues = [seconds(t) for t, _ in paare]
        field.Output.DiscreteValues = [v for _, v in paare]

    def single():
        field.Output.DiscreteValues = [paare[0][1]]

    if isinstance(q, list):
        attempt(what + " (Tabelle mit %d Zeilen)" % len(paare), table)
    else:
        attempt(what, table, single)
    try:
        zeiten = [safe(x) for x in field.Inputs[0].DiscreteValues]
        werte = [safe(x) for x in field.Output.DiscreteValues]
        log("%s: Zeiten %s, Werte %s" % (what, zeiten, werte))
        if len(werte) != len(paare):
            out("  WARNUNG %s: %d Zeilen gesetzt, %d zurueckgelesen" % (what, len(paare), len(werte)))
    except Exception as e:
        log("%s Ruecklesen: %s" % (what, safe(e)))


def tabelle(wert, *einheiten):
    """Zahl -> Quantity, Liste (Zeit, Zahl) -> Liste (Zeit, Quantity)."""
    if isinstance(wert, list):
        return [(t, quantity(v, *einheiten)) for t, v in wert]
    return quantity(wert, *einheiten)


def analysis_settings(analysis, ende, dt):
    s = analysis.AnalysisSettings
    attempt("Step End Time %g s" % ende,
            lambda: setattr(s, "StepEndTime", seconds(ende)),
            lambda: s.SetStepEndTime(1, seconds(ende)))
    attempt("Auto Time Stepping Off",
            lambda: setattr(s, "AutomaticTimeStepping", AutomaticTimeStepping.Off),  # noqa: F821
            lambda: s.SetAutomaticTimeStepping(1, AutomaticTimeStepping.Off))  # noqa: F821
    attempt("Define By Time",
            lambda: setattr(s, "DefineBy", TimeStepDefineByType.Time),  # noqa: F821
            lambda: s.SetDefineBy(1, TimeStepDefineByType.Time))  # noqa: F821
    attempt("Time Step %g s" % dt,
            lambda: setattr(s, "TimeStep", seconds(dt)),
            lambda: s.SetTimeStep(1, seconds(dt)))
    for name in ("StepEndTime", "AutomaticTimeStepping", "DefineBy", "TimeStep"):
        try:
            log("Analysis Settings %s = %s" % (name, safe(getattr(s, name))))
        except Exception as e:
            log("Analysis Settings %s lesen: %s" % (name, safe(e)))


def eigenschaften(obj, what):
    """Selbstauskunft: Zeilen des Detailfensters ins Log."""
    try:
        for p in obj.VisibleProperties:
            log("%s | %s = %s (intern %s)" % (what, safe(p.Caption), safe(p.StringValue), safe(p.InternalValue)))
    except Exception as e:
        log("%s Eigenschaften lesen: %s" % (what, safe(e)))


def initial_object(analysis):
    for c in analysis.Children:
        if "InitialTemperature" in c.GetType().Name or "Initial Temperature" in ("%s" % c.Name):
            return c
    return None


def initial_temperature(analysis, start=T0):
    found = initial_object(analysis)
    if found is None:
        out("  FEHLER: Objekt Initial Temperature nicht gefunden (voreingestellt sind 22 C)")
        return
    q = quantity(start, "C")
    attempt("Initial Temperature Value %g C" % start,
            lambda: setattr(found, "InitialTemperatureValue", q),
            lambda: setattr(found, "InitialTemperature", q))
    try:
        out("  Initial Temperature Value = %s" % safe(found.InitialTemperatureValue))
    except Exception as e:
        log("Initial Temperature lesen: %s" % safe(e))


def value(q):
    try:
        return float(q.Value), safe(q.Unit)
    except Exception:
        return float(("%s" % q).split()[0].replace(",", ".")), "?"


def at_time(result, t):
    result.DisplayTime = seconds(t)
    result.EvaluateAllResults()
    lo, unit = value(result.Minimum)
    hi, _ = value(result.Maximum)
    return lo, hi, unit


def line(name, got, soll, tol, unit):
    diff = got - soll
    out("  %-44s %10.3f %-3s Soll %8.3f  Abw. %+7.3f  %s"
        % (name, got, unit, soll, diff, "ok" if abs(diff) <= tol else "AUSSERHALB (Toleranz %g)" % tol))


def attribute(obj, teil):
    """Selbstauskunft: Namen von obj, die teil enthalten."""
    try:
        return [n for n in dir(obj) if teil.lower() in n.lower()]
    except Exception as e:
        return ["dir: %s" % safe(e)]


def netz_streifen(geo, cfg):
    """Netz wie auf der Kursseite: Elementgroesse nur in Richtung des Waermestroms (lange Kanten, Hard), ueber
    die Hoehe ein Element (kurze Kanten, Number of Divisions 1, Hard), dazu Face Meshing. Ungetestet: bei
    einem Fehler steht im Log, was Mechanical an der Stelle anbietet."""
    mesh = Model.Mesh  # noqa: F821
    lang = geo.find(("y", 0.0)) + geo.find(("y", cfg["hoehe"]))
    kurz = []
    for x in sorted(set([a for _, a, b in cfg["koerper"]] + [b for _, a, b in cfg["koerper"]])):
        kurz += geo.find(("x", x))
    faces = [int(f.Id) for b in geo.bodies for f in b.GetGeoBody().Faces]
    ok = True
    try:
        s1 = mesh.AddSizing()
        s1.Location = selection(lang)
        s2 = mesh.AddSizing()
        s2.Location = selection(kurz)
    except Exception:
        log("AddSizing: " + traceback.format_exc())
        log("Mesh bietet an: %s" % attribute(mesh, "Add"))
        return False
    ok &= attribute_setzen(s1, "lange Kanten Type Element Size", "Type", "SizingType", "ElementSize")
    ok &= attempt("lange Kanten Element Size %g mm" % cfg["netz"],
                  lambda: setattr(s1, "ElementSize", quantity(cfg["netz"], "mm")))
    ok &= attribute_setzen(s1, "lange Kanten Behavior Hard", "Behavior", "SizingBehavior", "Hard")
    ok &= attribute_setzen(s2, "kurze Kanten Type Number of Divisions", "Type", "SizingType", "NumberOfDivisions")
    ok &= attempt("kurze Kanten Number of Divisions 1", lambda: setattr(s2, "NumberOfDivisions", 1))
    ok &= attribute_setzen(s2, "kurze Kanten Behavior Hard", "Behavior", "SizingBehavior", "Hard")
    if not ok:
        log("Sizing bietet an: %s" % attribute(s1, ""))
    try:
        fm = mesh.AddFaceMeshing()
        fm.Location = selection(faces)
        log("Face Meshing auf %d Flaeche(n)" % len(faces))
    except Exception as e:
        ok = False
        out("  WARNUNG: Face Meshing nicht angelegt (%s)" % safe(getattr(e, "Message", None) or e))
        log("Mesh bietet an: %s" % attribute(mesh, "Mesh"))
    s1.Name = "Sizing lange Kanten %g mm" % cfg["netz"]
    s2.Name = "Sizing kurze Kanten 1 Teilung"
    out("  Netz als Streifen: %d lange Kanten mit %g mm, %d kurze Kanten mit 1 Teilung%s"
        % (len(lang), cfg["netz"], len(kurz), "" if ok else " (nicht alles gesetzt, siehe Log)"))
    return True


def attribute_setzen(obj, what, name, enum_name, wert):
    """Auswahl-Eigenschaft ueber den Enum-Typ aus dem Skriptbereich setzen; fehlt er, ueber den Typ des aktuellen Werts."""
    def ueber_namen():
        setattr(obj, name, getattr(globals()[enum_name], wert))

    def ueber_typ():
        import System
        setattr(obj, name, System.Enum.Parse(getattr(obj, name).GetType(), wert))

    gut = attempt(what, ueber_namen, ueber_typ)
    try:
        log("%s zurueckgelesen: %s" % (what, safe(getattr(obj, name))))
    except Exception as e:
        log("%s zuruecklesen: %s" % (what, safe(e)))
    return gut


def vernetzen(geo, cfg):
    mesh = Model.Mesh  # noqa: F821
    streifen = CASE != "u2" and netz_streifen(geo, cfg)
    if not streifen:
        mesh.ElementSize = quantity(cfg["netz"], "mm")
    mesh.GenerateMesh()
    out("  Netz %g mm%s: %s Knoten, %s Elemente" % (cfg["netz"], " in Richtung des Waermestroms" if streifen else " ueberall",
                                                    safe(mesh.Nodes), safe(mesh.Elements)))
    if streifen:
        erwartet = sum(int(round((b - a) / cfg["netz"])) for _, a, b in cfg["koerper"])
        try:
            if int(mesh.Elements) != erwartet:
                out("  WARNUNG: %s Elemente statt %d (ein Element ueber die Hoehe erwartet)" % (safe(mesh.Elements), erwartet))
        except Exception as e:
            log("Elementzahl pruefen: %s" % safe(e))


def randbedingungen(analysis, geo, ns_for, rbs, ende):
    for rb in rbs:
        try:
            if rb[0] == "konvektion":
                c = analysis.AddConvection()
                c.Location = ns_for(rb[1])
                constant(c.FilmCoefficient, quantity(rb[2], "W m^-2 C^-1", "W m^-1 m^-1 C^-1", "W m^-2 K^-1"),
                         ende, "Konvektion %s alpha" % where_name(rb[1]))
                constant(c.AmbientTemperature, tabelle(rb[3], "C"), ende,
                         "Konvektion %s Temperatur" % where_name(rb[1]))
                c.Name = "Konvektion %s (%g W/m2K, %s)" % (
                    where_name(rb[1]), rb[2], "Tabelle" if isinstance(rb[3], list) else "%g C" % rb[3])
            else:
                h = analysis.AddHeatFlux()
                h.Location = ns_for(rb[1])
                constant(h.Magnitude, tabelle(rb[2], "W m^-2", "W m^-1 m^-1"), ende,
                         "Waermestromdichte %s" % where_name(rb[1]))
                h.Name = "Waermestromdichte %s (%s)" % (
                    where_name(rb[1]), "Tabelle" if isinstance(rb[2], list) else "%g W/m2" % rb[2])
            out("  Randbedingung: %s auf %d Kante(n)%s" % (rb[0], len(geo.find(rb[1])),
                                                         ", Tabelle" if isinstance(rb[len(rb) - 1], list) else ""))
        except Exception:
            out("  FEHLER Randbedingung %s %s (Details im Log)" % (rb[0], where_name(rb[1])))
            log(traceback.format_exc())


def loesen(analysis, what):
    t0 = time.time()
    try:
        analysis.Solve(True)
    except Exception as e:
        out("  FEHLER beim Loesen %s: %s" % (what, safe(getattr(e, "Message", None) or e)))
    sol = analysis.Solution
    out("  %s geloest in %.0f s, Status %s, Zustand %s" % (what, time.time() - t0, safe(sol.Status), safe(sol.ObjectState)))


def stationaer(analysis, geo, ns_for, cfg):
    """Nacht als Steady-State Thermal: Randbedingungen, loesen, Temperaturen der Kanten."""
    out("  Stationaere Analyse: %s" % safe(analysis.Name))
    randbedingungen(analysis, geo, ns_for, cfg["rb_stationaer"], 1.0)
    results = []
    for name, where, soll, tol in cfg["erg_stationaer"]:
        r = analysis.Solution.AddTemperature()
        r.Location = ns_for(where)
        r.Name = "Temperatur %s" % name
        results.append((name, r, soll, tol))
    loesen(analysis, "stationaer")
    for name, r, soll, tol in results:
        try:
            r.EvaluateAllResults()
            hi, unit = value(r.Maximum)
            line(name, hi, soll, tol, unit)
        except Exception:
            out("  FEHLER Ergebnis %s (Details im Log)" % name)
            log(traceback.format_exc())


def instationaer(analysis, geo, ns_for, cfg):
    analysis_settings(analysis, cfg["ende"], cfg["dt"])
    start = cfg.get("start", T0)
    if start is None:   # Start kommt aus der stationaeren Analyse
        ic = initial_object(analysis)
        if ic is None:
            out("  FEHLER: Objekt Initial Temperature nicht gefunden")
        else:
            eigenschaften(ic, "Initial Temperature")
            art = ""
            try:
                art = "%s" % ic.InitialTemperature
            except Exception as e:
                log("InitialTemperature lesen: %s" % safe(e))
            out("  Initial Temperature steht auf: %s (erwartet Non-Uniform Temperature aus der stationaeren Analyse)" % art)
            if "Non" not in art:
                # Lauf 2: ohne Verknuepfung im Projektmenue stand hier Uniform Temperature mit 22 C.
                # Versuch, den Start im Modell selbst auf die stationaere Analyse zu stellen.
                out("  Start ist nicht ungleichmaessig: Versuch, ihn im Modell zu setzen")
                log("Initial Temperature bietet an: %s" % attribute(ic, ""))
                attribute_setzen(ic, "Initial Temperature Non-Uniform", "InitialTemperature",
                                 "InitialTemperatureType", "NonUniform")
                stat = [a for a in Model.Analyses if "Transient" not in ("%s" % a.Name)]  # noqa: F821
                attempt("Initial Temperature Environment = stationaere Analyse",
                        lambda: setattr(ic, "InitialEnvironment", stat[0]),
                        lambda: setattr(ic, "InitialTemperatureEnvironment", stat[0]),
                        lambda: setattr(ic, "Environment", stat[0]))
                eigenschaften(ic, "Initial Temperature danach")
                try:
                    art = "%s" % ic.InitialTemperature
                except Exception as e:
                    log("InitialTemperature lesen: %s" % safe(e))
                if "Non" not in art:
                    out("  WARNUNG: Start bleibt %s, die Werte unten gelten nicht fuer den Start aus der Nacht" % art)
                else:
                    out("  Initial Temperature steht jetzt auf: %s" % art)
    else:
        initial_temperature(analysis, start)
    randbedingungen(analysis, geo, ns_for, cfg["rb"], cfg["ende"])

    sol = analysis.Solution
    results = []
    for name, where, soll in cfg["erg"]:
        r = sol.AddTemperature()
        r.Location = ns_for(where)
        r.Name = "Temperatur %s" % name
        results.append((name, r, soll))
    r_all = sol.AddTemperature()
    r_all.Name = "Temperatur alle Koerper"

    loesen(analysis, "instationaer")
    sets = [float(x) for x in list(analysis.GetResultsData().ListTimeFreq)]
    out("  %d Ergebniszeitpunkte, erster %g s, letzter %g s" % (len(sets), sets[0], sets[len(sets) - 1]))

    for name, r, soll in results:
        for t in sorted(soll):
            try:
                lo, hi, unit = at_time(r, t)
                line("%s nach %g h" % (name, t / H) if t >= H else "%s nach %g s" % (name, t), hi, soll[t][0], soll[t][1], unit)
                if hi - lo > 0.01:
                    out("      Minimum am selben Ort %.3f: nicht gleichmaessig" % lo)
            except Exception:
                out("  FEHLER Ergebnis %s nach %g s (Details im Log)" % (name, t))
                log(traceback.format_exc())
        try:   # hoechster Wert ueber die ganze Zeit, nur zur Information
            r.By = SetDriverStyle.MaximumOverTime  # noqa: F821
            r.EvaluateAllResults()
            out("  %-44s %10.3f %-3s (hoechster Wert ueber die Zeit, ohne Sollwert)" % (name, value(r.Maximum)[0], value(r.Maximum)[1]))
        except Exception as e:
            log("Maximum Over Time %s: %s" % (name, safe(e)))

    # kleinste Temperatur im ganzen Modell ueber alle Zeitpunkte (Unterschwingen)
    try:
        lo_first, _, unit = at_time(r_all, sets[0])
        out("  Kleinste Temperatur im ersten Zeitschritt (%g s): %.4f %s" % (sets[0], lo_first, unit))
        tmin, t_at = None, None
        if len(sets) <= 150:
            for t in sets:
                lo, _, _ = at_time(r_all, t)
                if tmin is None or lo < tmin:
                    tmin, t_at = lo, t
        else:
            r_all.By = SetDriverStyle.MinimumOverTime  # noqa: F821
            r_all.EvaluateAllResults()
            tmin = value(r_all.Minimum)[0]
        name = "kleinste Temperatur aller Zeitpunkte" + (" (bei %g s)" % t_at if t_at is not None else "")
        if "tmin" in cfg:
            line(name, tmin, cfg["tmin"][0], cfg["tmin"][1], unit)
        else:
            out("  %-44s %10.3f %-3s (ohne Sollwert)" % (name, tmin, unit))
    except Exception:
        out("  FEHLER kleinste Temperatur (Details im Log)")
        log(traceback.format_exc())


def main():
    cfg = CASES.get(CASE)
    if cfg is None:
        raise RuntimeError("P4_FALL = %s unbekannt, erlaubt: %s" % (CASE, sorted(CASES)))
    out("")
    out("%s  [%s, %s]" % (cfg["titel"], CASE, time.strftime("%d.%m.%Y %H:%M")))
    ExtAPI.Application.ActiveUnitSystem = MechanicalUnitSystem.StandardMKS  # noqa: F821
    analysen = list(Model.Analyses)  # noqa: F821
    log("Analysen im Modell: %s" % [safe(a.Name) for a in analysen])
    geo = Geo(cfg)

    for body in geo.bodies:
        x0, x1 = geo.body_range(body)
        mats = [m for m, a, b in cfg["koerper"] if abs(a - x0) < TOL and abs(b - x1) < TOL]
        if len(mats) != 1:
            raise RuntimeError("Koerper x = %g bis %g mm passt zu keinem Material" % (x0, x1))
        body.Material = mats[0]
        out("  Koerper x = %g bis %g mm: Material %s" % (x0, x1, safe(body.Material)))
    try:
        log("2D Behavior = %s" % safe(Model.Geometry.Model2DBehavior))  # noqa: F821
    except Exception as e:
        log("2D Behavior lesen: %s" % safe(e))
    try:
        connections = Model.Connections  # noqa: F821
        contacts = [] if connections is None else list(
            connections.GetChildren(DataModelObjectCategory.ContactRegion, True))  # noqa: F821
        if contacts:
            out("  Hinweis: %d Kontakt(e) zwischen den Koerpern (STEP ohne Share Topology), "
                "thermisch wie fest verbunden" % len(contacts))
    except Exception as e:
        log("Kontakte lesen: %s" % safe(e))

    vernetzen(geo, cfg)

    selections = {}

    def ns_for(where):
        if where not in selections:
            selections[where] = named_selection(where_name(where), geo.find(where))
        return selections[where]

    if "rb_stationaer" in cfg:
        stat = [a for a in analysen if "Transient" not in ("%s" % a.Name)]
        trans = [a for a in analysen if "Transient" in ("%s" % a.Name)]
        if len(stat) != 1 or len(trans) != 1:
            raise RuntimeError("erwartet eine stationaere und eine instationaere Analyse, gefunden: %s"
                               % [safe(a.Name) for a in analysen])
        stationaer(stat[0], geo, ns_for, cfg)
        instationaer(trans[0], geo, ns_for, cfg)
    else:
        instationaer(analysen[0], geo, ns_for, cfg)
    log("fertig")


try:
    main()
except Exception:
    log("FEHLER\r\n" + traceback.format_exc())
    out("  FEHLER, Einzelheiten in p4_%s.log" % STAMP)
