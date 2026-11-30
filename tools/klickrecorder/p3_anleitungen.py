#!/usr/bin/env python3
"""Klickanleitungen P3 (Fernwärmerohr als 2D-Halbmodell) aus Felix' Aufnahme vom 30.11.2026 bauen.

Aufgenommen von Hand in ANSYS 2025 R2 (SANSYS2), ein einziges Kapitel: Die Anleitungen entstehen aus einzelnen
Ereignissen. Das Foto eines Klicks zeigt den Zustand beim Drücken, also vor dem Klick (Menüs noch offen).

Aufruf (im Repo):
    python3 tools/klickrecorder/p3_anleitungen.py                 alle Anleitungen nach docs/tutorials
    python3 tools/klickrecorder/p3_anleitungen.py p3-dicke        nur diese
    python3 tools/klickrecorder/p3_anleitungen.py --probe 4 13+14 27 --ziel DIR   Schritte eines Kapitels zum Sichten
"""
import argparse
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

HIER = Path(__file__).resolve().parent
REPO = HIER.parents[1]
A = HIER / "aufnahmen/2026-11-30_0849_P3_1"
ZIEL = REPO / "docs/tutorials"
sys.path.insert(0, str(HIER))
import aufnahme2tutorial as A2T  # noqa: E402

FREMD = []   # keine fremden Fenster (von Hand aufgenommen)


def flaeche(r):
    return (r[2] - r[0]) * (r[3] - r[1])


def schnitt(a, b):
    r = (max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3]))
    return r if r[2] > r[0] and r[3] > r[1] else None


def ausschnitt(box, W, H, rand=50, mw=720, mh=430):
    """Rahmen um die Marker; Mindestgröße fest statt anteilig (die Aufnahme ist 1512 px breit, Schrift in Originalgröße)."""
    if not box:
        return (0, 0, W, H)
    xs, ys = [p[0] for p in box], [p[1] for p in box]
    x0, x1, y0, y1 = min(xs) - rand, max(xs) + rand, min(ys) - rand, max(ys) + rand
    if x1 - x0 < mw:
        x0, x1 = (x0 + x1 - mw) / 2, (x0 + x1 + mw) / 2
    if y1 - y0 < mh:
        y0, y1 = (y0 + y1 - mh) / 2, (y0 + y1 + mh) / 2
    dx = max(0, -x0) - max(0, x1 - W)
    dy = max(0, -y0) - max(0, y1 - H)
    return (round(max(0, x0 + dx)), round(max(0, y0 + dy)), round(min(W, x1 + dx)), round(min(H, y1 + dy)))


def rendern(schritte, datei):
    """Schritte in einem Bild, Marker fortlaufend, Foto des letzten Schritts."""
    img = Image.open(A / schritte[-1]["frame"]).convert("RGB")
    W, H = img.size
    fenster = [f for s in schritte for f in A2T.sichtbar(s)]
    img = A2T.abdecken(img, fenster)
    d = ImageDraw.Draw(img)
    for r in FREMD:
        d.rectangle(r, fill=A2T.GRAU_HG)
    roh = img.copy()
    box, n = [], 1
    for s in schritte:
        r, punkte, ziel, b = A2T.geometrie(s, W, H, roh)
        A2T.zeichnen(img, r, punkte, ziel, n)
        n += len(punkte)
        box += b
    rahmen = ausschnitt(box, W, H)
    haupt = max(fenster, key=flaeche) if fenster else None
    if haupt and flaeche(haupt) > 0.1 * W * H:          # nur im Programmfenster, nicht über den Bildschirm hinaus
        rahmen = schnitt(rahmen, (max(0, haupt[0]), max(0, haupt[1]), min(W, haupt[2]), min(H, haupt[3]))) or rahmen
    for f in FREMD:                                      # Fenster der Fernsteuerung aus dem Ausschnitt halten
        if schnitt(rahmen, f) and box:
            xs, ys = [p[0] for p in box], [p[1] for p in box]
            if max(xs) < f[0] - 20:
                rahmen = (rahmen[0], rahmen[1], min(rahmen[2], f[0]), rahmen[3])
            elif min(ys) > f[3] + 20:
                rahmen = (rahmen[0], max(rahmen[1], f[3]), rahmen[2], rahmen[3])
    img.crop(rahmen).save(datei, optimize=True)


def ereignisse():
    return {e["nr"]: e for e in json.loads((A / "events.json").read_text(encoding="utf-8"))["events"]}


def schritt(evs, angabe):
    """'171+173@0172': Marker an den Ereignissen 171 und 173 (in dieser Reihenfolge), Foto frames/0172.png.
    Ohne @ das Foto des letzten Ereignisses. Tasten zählen als Marker an der Mausposition. '430:-19' verschiebt."""
    teil, _, foto = str(angabe).partition("@")
    glieder = []
    for n in teil.split("+"):
        nr, _, rest = n.partition(":")    # "430:-19": Marker 19 px höher, "94:0:30": 30 px weiter rechts
        g = dict(evs[int(nr)])
        if rest:
            dy, _, dx = rest.partition(":")
            g["y"] += int(dy)
            g["x"] += int(dx or 0)
            g["element"] = dict(g.get("element") or {}, rechteck=None)
        glieder.append(g)
    frame = f"frames/{foto}.png" if foto else glieder[-1]["frame"]
    quelle = [e for e in evs.values() if e.get("frame") == frame]
    fenster = [g.get("fenster_rechteck") for g in glieder + quelle]
    ziehen = next(({"x2": g["x2"], "y2": g["y2"]} for g in glieder if g["art"] == "ziehen"), None)
    return {"glieder": glieder, "frame": frame, "monitor": glieder[0].get("monitor") or {"left": 0, "top": 0},
            "ziehen": ziehen, "fenster": [r for r in dict.fromkeys(map(tuple, filter(None, fenster)))]}


# ---- Anleitungen ---------------------------------------------------------------------------------------------------
# Je Schritt: (Ereignisse und Foto wie in schritt(), Text, Notiz oder None).
ANLEITUNGEN = {
    "p3-skizze-xy": dict(titel="Skizze in die x-y-Ebene legen", kategorie="Geometrie", software="SpaceClaim",
                         tags=["2D", "Skizze", "x-y-Ebene"], schritte=[
        ("21", "Skizze in die x-y-Ebene legen: unter dem Grafikfenster `Select New Sketch Plane` anklicken",
         "SpaceClaim beginnt in der x-z-Ebene. Ein 2D-Modell muss in der x-y-Ebene liegen."),
        ("22", "Am Ursprung die blaue **z-Achse** anklicken: Das Raster steht jetzt senkrecht, die Skizze liegt in der x-y-Ebene", None),
        ("23", "`Plan View` anklicken: Sie schauen jetzt gerade auf die Skizze", None),
    ]),
    "p3-geometrie-halbmodell": dict(titel="Halbmodell skizzieren", kategorie="Geometrie", software="SpaceClaim",
                                    tags=["2D", "Halbmodell", "Share Topology"], schritte=[
        ("52+53", "Erdreich als Rechteck: `Rectangle` wählen und am **Ursprung** ansetzen", None),
        ("58+56@0064", "Nach rechts unten aufziehen, **3000** `Tab` **3000** (mm) eintippen, `Enter`",
         "Der Ursprung liegt jetzt oben links: an der Oberfläche und auf der Symmetrielinie."),
        ("57+58+59", "Mittelpunkt des Rohres finden: mit `Line` vom Ursprung nach unten ziehen, **900** eintippen, `Enter`",
         "Das Ende der Linie ist der Mittelpunkt des Rohres."),
        ("60+61+64", "Dämmung: mit `Circle` am Ende der Linie zwei Kreise ansetzen, **193,6** und **114,3** (mm), jeweils `Enter`", None),
        ("65", "`End Sketch Editing`: Aus der Skizze werden Flächen", None),
        ("72+74", "Unnötige Flächen löschen: die Kreisteile **links** des Rechtecks und die Fläche im **kleinen Halbkreis** mit `Strg` anklicken, `Rechtsklick → Delete`", None),
        ("75+77", "Dämmung als eigene Fläche: den Halbring anklicken, `Rechtsklick → Cut`",
         "Nach dem Beenden der Skizze gehören alle Flächen zu einer einzigen Fläche im Strukturbaum. Nur als eigene Fläche bekommt die Dämmung ihr eigenes Material."),
        ("78+79", "`Rechtsklick` ins Leere → `Paste`: Im Strukturbaum stehen jetzt **zwei** Flächen", None),
        ("81+84", "Die beiden Flächen mit `F2` umbenennen in **Erdreich** und **Daemmung**", None),
        ("85+88", "Damit Erdreich und Dämmung ihre gemeinsame Kante teilen: `Design1` anklicken, unter **Properties** bei **Share Topology** `Share` wählen", None),
    ]),
    "p3-2d-einstellen": dict(titel="Workbench auf 2D stellen", kategorie="Setup", software="Workbench",
                             tags=["2D", "Analysis Type"], schritte=[
        ("90+91", "Im Projektmenü `Rechtsklick Geometry → Properties`", None),
        ("93+94:0:40", "Im Fenster **Properties** unter **Advanced Geometry Options** bei **Analysis Type** `2D` wählen",
         "Spätestens bevor Mechanical zum ersten Mal öffnet."),
    ]),
    "p3-dicke": dict(titel="2D Behavior und Dicke prüfen", kategorie="Geometrie", software="Mechanical",
                     tags=["2D", "Plane Stress", "Thickness"], schritte=[
        ("98+98:336@0116", "Im Strukturbaum `Geometry` anklicken: Bei **2D Behavior** steht schon `Plane Stress`", None),
        ("104+105+106", "**Erdreich** anklicken, mit `Strg` **Daemmung** dazunehmen: Bei **Thickness** steht schon `1000 mm`",
         "Beides ist voreingestellt. Prüfen lohnt sich trotzdem: Mit 1000 mm gilt jeder Wärmestrom je Meter Rohr."),
    ]),
}


def bauen(slug, ziel):
    d = ANLEITUNGEN[slug]
    evs = ereignisse()
    out = ziel / slug
    out.mkdir(parents=True, exist_ok=True)
    for alt in out.glob("step-*.png"):
        alt.unlink()
    steps = []
    for i, (angabe, text, notiz) in enumerate(d["schritte"]):
        rendern([schritt(evs, angabe)], out / f"step-{i}.png")
        st = {"caption": text, "media": [f"step-{i}.png"]}
        if notiz:
            st["note"] = notiz
        steps.append(st)
    tut = {"slug": slug, "title": d["titel"], "category": d["kategorie"], "software": d["software"],
           "tags": d.get("tags", []), "steps": steps}
    (out / "tutorial.json").write_text(json.dumps(tut, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{slug}: {len(steps)} Schritte")


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("slugs", nargs="*")
    ap.add_argument("--probe", nargs="+", help="Schritte zum Sichten, z. B. 171+173@0172 191")
    ap.add_argument("--ziel", type=Path, default=ZIEL)
    a = ap.parse_args()
    if a.probe:
        evs = ereignisse()
        a.ziel.mkdir(parents=True, exist_ok=True)
        for angabe in a.probe:
            rendern([schritt(evs, angabe)], a.ziel / f"p_{angabe.replace('+', '_').replace('@', 'f')}.png")
        return
    for slug in ANLEITUNGEN:
        if not a.slugs or slug in a.slugs:
            bauen(slug, a.ziel)


if __name__ == "__main__":
    main()
