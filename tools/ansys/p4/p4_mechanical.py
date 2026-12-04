# -*- coding: utf-8 -*-
"""Praktikum 4, Instationaer I: ein System in Mechanical aufbauen, loesen und
auswerten (IronPython 2.7, ANSYS 2025 R2). Nur ASCII in dieser Datei.

Gestartet von p4_aufbauen.wbjn je System mit den Namen
  P4_FALL     wand | wand_grob | u1 | u2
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


def named_selection(name, ids):
    sel = ExtAPI.SelectionManager.CreateSelectionInfo(SelectionTypeEnum.GeometryEntities)  # noqa: F821
    sel.Ids = [int(i) for i in ids]
    ns = Model.AddNamedSelection()  # noqa: F821
    ns.Location = sel
    ns.Name = name
    return ns


def where_name(where):
    return "_".join(("%g" % w if not isinstance(w, str) else w) for w in where).replace(".", "p")


def constant(field, q, ende, what):
    """Wert von 0 bis zur Endzeit gleich (sonst rampt Mechanical von 0 hoch)."""
    def table():
        field.Inputs[0].DiscreteValues = [seconds(0.0), seconds(ende)]
        field.Output.DiscreteValues = [q, q]

    def single():
        field.Output.DiscreteValues = [q]

    attempt(what, table, single)
    try:
        log("%s: Zeiten %s, Werte %s" % (what, [safe(x) for x in field.Inputs[0].DiscreteValues],
                                         [safe(x) for x in field.Output.DiscreteValues]))
    except Exception as e:
        log("%s Ruecklesen: %s" % (what, safe(e)))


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


def initial_temperature(analysis):
    found = None
    for c in analysis.Children:
        if "InitialTemperature" in c.GetType().Name or "Initial Temperature" in safe(c.Name):
            found = c
            break
    if found is None:
        out("  FEHLER: Objekt Initial Temperature nicht gefunden (voreingestellt sind 22 C)")
        return
    q = quantity(T0, "C")
    attempt("Initial Temperature Value %g C" % T0,
            lambda: setattr(found, "InitialTemperatureValue", q),
            lambda: setattr(found, "InitialTemperature", q))
    try:
        log("Initial Temperature Value = %s" % safe(found.InitialTemperatureValue))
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


def main():
    cfg = CASES.get(CASE)
    if cfg is None:
        raise RuntimeError("P4_FALL = %s unbekannt, erlaubt: %s" % (CASE, sorted(CASES)))
    out("")
    out("%s  [%s, %s]" % (cfg["titel"], CASE, time.strftime("%d.%m.%Y %H:%M")))
    ExtAPI.Application.ActiveUnitSystem = MechanicalUnitSystem.StandardMKS  # noqa: F821
    analysis = Model.Analyses[0]  # noqa: F821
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

    Model.Mesh.ElementSize = quantity(cfg["netz"], "mm")  # noqa: F821
    Model.Mesh.GenerateMesh()  # noqa: F821
    out("  Netz %g mm: %s Knoten, %s Elemente" % (cfg["netz"], safe(Model.Mesh.Nodes), safe(Model.Mesh.Elements)))  # noqa: F821

    analysis_settings(analysis, cfg["ende"], cfg["dt"])
    initial_temperature(analysis)

    selections = {}

    def ns_for(where):
        if where not in selections:
            selections[where] = named_selection(where_name(where), geo.find(where))
        return selections[where]

    for rb in cfg["rb"]:
        if rb[0] == "konvektion":
            c = analysis.AddConvection()
            c.Location = ns_for(rb[1])
            constant(c.FilmCoefficient, quantity(rb[2], "W m^-2 C^-1", "W m^-1 m^-1 C^-1", "W m^-2 K^-1"),
                     cfg["ende"], "Konvektion %s alpha" % where_name(rb[1]))
            constant(c.AmbientTemperature, quantity(rb[3], "C"), cfg["ende"],
                     "Konvektion %s Temperatur" % where_name(rb[1]))
            c.Name = "Konvektion %s (%g W/m2K, %g C)" % (where_name(rb[1]), rb[2], rb[3])
        else:
            h = analysis.AddHeatFlux()
            h.Location = ns_for(rb[1])
            constant(h.Magnitude, quantity(rb[2], "W m^-2", "W m^-1 m^-1"), cfg["ende"],
                     "Waermestromdichte %s" % where_name(rb[1]))
            h.Name = "Waermestromdichte %s (%g W/m2)" % (where_name(rb[1]), rb[2])
        out("  Randbedingung: %s auf %d Kante(n)" % (rb[0], len(geo.find(rb[1]))))

    sol = analysis.Solution
    results = []
    for name, where, soll in cfg["erg"]:
        r = sol.AddTemperature()
        r.Location = ns_for(where)
        r.Name = "Temperatur %s" % name
        results.append((name, r, soll))
    r_all = sol.AddTemperature()
    r_all.Name = "Temperatur alle Koerper"

    t0 = time.time()
    analysis.Solve(True)
    sets = [float(x) for x in list(analysis.GetResultsData().ListTimeFreq)]
    out("  Geloest in %.0f s, Status %s, %d Ergebniszeitpunkte, erster %g s, letzter %g s"
        % (time.time() - t0, safe(sol.Status), len(sets), sets[0], sets[-1]))

    for name, r, soll in results:
        for t in sorted(soll):
            lo, hi, unit = at_time(r, t)
            line("%s nach %g s" % (name, t), hi, soll[t][0], soll[t][1], unit)
            if hi - lo > 0.01:
                out("      Minimum am selben Ort %.3f: nicht gleichmaessig" % lo)

    # kleinste Temperatur im ganzen Modell ueber alle Zeitpunkte (Unterschwingen)
    lo_first, _, unit = at_time(r_all, sets[0])
    out("  Kleinste Temperatur im ersten Zeitschritt (%g s): %.4f %s (Anfangstemperatur %g)"
        % (sets[0], lo_first, unit, T0))
    tmin, t_at = None, None
    if len(sets) <= 150:
        for t in sets:
            lo, _, _ = at_time(r_all, t)
            if tmin is None or lo < tmin:
                tmin, t_at = lo, t
    else:
        try:
            r_all.By = SetDriverStyle.MinimumOverTime  # noqa: F821
            r_all.EvaluateAllResults()
            tmin = value(r_all.Minimum)[0]
        except Exception as e:
            log("Minimum Over Time: %s" % safe(e))
            for t in sets[:60]:
                lo, _, _ = at_time(r_all, t)
                if tmin is None or lo < tmin:
                    tmin, t_at = lo, t
            out("      (nur die ersten 60 Zeitpunkte durchsucht)")
    line("kleinste Temperatur aller Zeitpunkte" + (" (bei %g s)" % t_at if t_at is not None else ""),
         tmin, cfg["tmin"][0], cfg["tmin"][1], unit)
    log("fertig")


try:
    main()
except Exception:
    log("FEHLER\r\n" + traceback.format_exc())
    out("  FEHLER, Einzelheiten in p4_%s.log" % STAMP)
