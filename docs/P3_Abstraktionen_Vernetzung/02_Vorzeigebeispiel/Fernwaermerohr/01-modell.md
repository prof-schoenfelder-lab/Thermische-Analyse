---
title: 1 · Modell
---

# 1 · Modell aufbauen <small>(Workbench, SpaceClaim, Mechanical)</small>

<div class="task-banner" data-tabs="Aufgabe=../|a) Halbmodell=../01-modell/|b) Netzstudie=../b-netzstudie/|c) Pufferspeicher=../c-pufferspeicher/" markdown>
🎯 **Jetzt:** die rechte Hälfte des Querschnitts als 2D-Modell aufbauen und vernetzen
</div>

Material, Netz und Randbedingungen kennen Sie aus Praktikum 1 und 2. Neu sind
nur die Schritte für das **2D-Modell**, sie sind unten mit **Neu** markiert.

## Was ins Modell kommt

- **Nur Erdreich und Dämmung:** Stahlrohr und PE-Mantel tragen zusammen nur
  0,4 % zum Wärmewiderstand bei (siehe
  [Abstraktionen](../../01_Grundlagen/Abstraktionen.md#schichten-weglassen))
- **Nur 2D:** Das Rohr ist lang und überall gleich, also reicht der Querschnitt
  (siehe [Abstraktionen](../../01_Grundlagen/Abstraktionen.md#von-3d-zu-2d))
- **Nur die rechte Hälfte:** Geometrie, Material und Randbedingungen sind
  spiegelbildlich zur senkrechten Linie durch die Rohrachse (siehe
  [Abstraktionen](../../01_Grundlagen/Abstraktionen.md#symmetrie))

<figure style="text-align:center;">
  <img src="../../../images/p3_halbmodell.excalidraw.png" alt="Rechte Hälfte des Bodenblocks mit halbem Rohr, die Symmetrielinie durch die Rohrachse ist adiabat, die linke Hälfte ist weggelassen" class="no-lightbox">
</figure>

ANSYS rechnet damit nur die Hälfte: Der Wärmeverlust des ganzen Rohrs ist der
**doppelte** Wert. Die Symmetrielinie bekommt keine Randbedingung, über sie
fließt keine Wärme.

## Material

--8<-- "P3_Abstraktionen_Vernetzung/02_Vorzeigebeispiel/Fernwaermerohr/index.md:Material"

??? tip "Wie in Praktikum 1: Material"
    1. In der Toolbox links `Doppelklick Steady-State Thermal`
    2. In **Engineering Data** `Rechtsklick Structural Steel → Delete`, dann **Erdreich** mit **1** und **Daemmung** mit **0,027** W m⁻¹ C⁻¹ anlegen (`Isotropic Thermal Conductivity`)
    3. Oben `Project` anklicken

## Geometrie in SpaceClaim

--8<-- "P3_Abstraktionen_Vernetzung/02_Vorzeigebeispiel/Fernwaermerohr/index.md:Geometrie"

SpaceClaim öffnen wie gewohnt: `Rechtsklick Geometry → New SpaceClaim Geometry...`

### Neu: Skizze in der x-y-Ebene

Ein 2D-Modell muss in der **x-y-Ebene** liegen. SpaceClaim beginnt die Skizze
aber in der x-z-Ebene.

??? tip "Kurzanleitung: x-y-Ebene"
    1. Unter dem Grafikfenster `Select New Sketch Plane` anklicken
    2. Am Ursprung die blaue **z-Achse** anklicken: Das Raster steht jetzt senkrecht
    3. `Plan View` anklicken: Sie schauen gerade auf die Skizze

<tutorial slug="p3-skizze-xy"></tutorial>

### Halbmodell skizzieren

Das Erdreich ist ein Rechteck 3000 × 3000 mm. Der Ursprung kommt oben links
hin: an die Oberfläche und auf die Symmetrielinie.

!!! tip "Tipp: Mittelpunkt des Rohres"
    Vom Ursprung eine Linie **900 mm** nach unten ziehen: Ihr Ende ist der
    Mittelpunkt des Rohres, dort setzen Sie die beiden Kreise an.

??? tip "Kurzanleitung: Halbmodell"
    1. `Rectangle` am Ursprung ansetzen, nach rechts unten aufziehen, **3000** `Tab` **3000** mm, `Enter`
    2. `Line` vom Ursprung **900** mm nach unten, `Enter`
    3. `Circle` am Ende der Linie: Ø **193,6** mm und Ø **114,3** mm
    4. `End Sketch Editing`
    5. Unnötige Flächen löschen: die Kreisteile links des Rechtecks und die Fläche im kleinen Halbkreis, `Rechtsklick → Delete`
    6. Dämmung als eigene Fläche: Halbring anklicken, `Rechtsklick → Cut`, ins Leere `Rechtsklick → Paste`
    7. Die beiden Flächen mit `F2` umbenennen: **Erdreich** und **Daemmung**
    8. `Design1` anklicken, bei **Share Topology** `Share` wählen

<tutorial slug="p3-geometrie-halbmodell"></tutorial>

!!! check "Checkpoint"
    Im Strukturbaum von SpaceClaim stehen genau **zwei** Flächen: **Erdreich**
    und **Daemmung**. Links der Symmetrielinie und im kleinen Halbkreis ist
    nichts.

## Neu: Workbench auf 2D stellen

Workbench muss wissen, dass die Geometrie zweidimensional ist, spätestens bevor
Mechanical zum ersten Mal öffnet.

??? tip "Kurzanleitung: Analysis Type 2D"
    1. Im Projektmenü `Rechtsklick Geometry → Properties`
    2. Unter **Advanced Geometry Options** bei **Analysis Type** `2D` wählen

<tutorial slug="p3-2d-einstellen"></tutorial>

## Neu: 2D Behavior und Dicke

Ein 2D-Modell steht für eine Scheibe mit einer Dicke. In Mechanical ist beides
schon passend voreingestellt, Sie müssen nur wissen, wo es steht:

- **2D Behavior** `Plane Stress` (bei `Geometry`): eine ebene Scheibe
- **Thickness** 1000 mm (bei jeder Fläche): Jeder Wärmestrom gilt dann je Meter
  Rohr, hier für die halbe Scheibe (siehe
  [Abstraktionen](../../01_Grundlagen/Abstraktionen.md#von-3d-zu-2d))

??? tip "Kurzanleitung: 2D Behavior und Dicke prüfen"
    1. Mechanical öffnen (`Doppelklick Model`), `Geometry` anklicken: **2D Behavior** steht auf `Plane Stress`
    2. **Erdreich** anklicken, mit `Strg` **Daemmung** dazunehmen: **Thickness** steht auf **1000 mm** (1 m)

<tutorial slug="p3-dicke"></tutorial>

## Zuweisung und Netz

--8<-- "P3_Abstraktionen_Vernetzung/02_Vorzeigebeispiel/Fernwaermerohr/index.md:Vernetzung"

??? tip "Wie in Praktikum 1: Zuweisung und Netz"
    1. Fläche **Erdreich** anklicken, bei **Assignment** **Erdreich** wählen, Fläche **Daemmung** mit **Daemmung**
    2. `Mesh` anklicken, bei **Element Size** **50 mm** (0,05 m) eintragen, `Rechtsklick Mesh → Generate Mesh`

!!! check "Checkpoint"
    Unter `Connections` gibt es **keine** Kontakte (dank Share Topology). Steht
    dort doch ein Kontakt, wurde in SpaceClaim Share Topology nicht auf
    *Share* gestellt.

Weiter mit den [Randbedingungen](02-randbedingungen.md).
