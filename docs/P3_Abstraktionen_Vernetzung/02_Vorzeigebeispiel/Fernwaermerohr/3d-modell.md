---
title: 3D-Modell
---

# 3D-Modell: das Rohr als 1 m langes Stück <small>(Workbench, SpaceClaim, Mechanical)</small>

<div class="task-banner" data-tabs="Aufgabe=../|3D-Modell=../3d-modell/|Netzstudie=../netzstudie/|2D-Halbmodell=../01-modell/" markdown>
🎯 **Jetzt:** das Rohr als 3D-Körper aufbauen, lösen und den Wärmeverlust je Meter ablesen
</div>

Alles auf dieser Seite kennen Sie aus Praktikum 1 und 2. Das Stück ist
**1000 mm** lang, der Wärmestrom in W ist also direkt der Wärmeverlust je Meter
Rohr. Maße und Werte stehen in der Skizze der [Aufgabe](../Fernwaermerohr.md).

??? tip "Wie in Praktikum 1: Material"
    1. In der Toolbox links `Doppelklick Steady-State Thermal`
    2. In **Engineering Data** `Rechtsklick Structural Steel → Delete`, dann **Erdreich** mit **1** und **Daemmung** mit **0,027** W m⁻¹ C⁻¹ anlegen (`Isotropic Thermal Conductivity`)

## Geometrie: zwei Körper aus einer Skizze

??? tip "Wie in Praktikum 2: Skizze und zwei Körper"
    1. `Rechtsklick Geometry → New SpaceClaim Geometry...`
    2. Mit `Circle` zwei Kreise um den Ursprung: Ø **193,6** mm und Ø **114,3** mm
    3. Vom Ursprung mit `Line` eine Hilfslinie **600 mm** nach unten, an ihrem Ende `Rectangle` mit **Define rectangle from center**: **6000 × 3000** mm. Die Hilfslinie vor dem Beenden der Skizze löschen
    4. `End Sketch Editing`, die Fläche im kleinen Kreis anklicken und mit `Entf` löschen: Stahlrohr und Wasser sind nicht im Modell
    5. Das Erdreich mit `Pull` **1000 mm** ziehen
    6. Den Ring mit `Pull` und **No merge** ebenfalls **1000 mm** ziehen, in dieselbe Richtung (sonst **−1000** mm)
    7. Die Körper umbenennen: **Erdreich** und **Daemmung**. `Design1` anklicken, bei **Share Topology** `Share` wählen

!!! check "Checkpoint"
    Im Strukturbaum stehen genau **zwei** Körper, beide 1000 mm lang. In
    Mechanical gibt es unter `Connections` keine Kontakte.

## Randbedingungen und Lösen

Das Netz bleibt erst einmal, wie Mechanical es vorschlägt. Wie man es einstellt,
zeigt die [Netzstudie](netzstudie.md).

??? tip "Wie in Praktikum 1: Material zuweisen, Randbedingungen, Lösen"
    1. Körper **Erdreich** mit **Erdreich**, Körper **Daemmung** mit **Daemmung**
    2. Auswahlfilter `Face`, die **Innenfläche** der Dämmung (Zylinder Ø 114,3 mm) anklicken, `Rechtsklick Steady-State Thermal (A5) → Insert → Temperature`, **80** °C
    3. Genauso die **Oberseite** des Erdreichs mit **10** °C
    4. `Rechtsklick Solution (A6) → Solve`, dann `Rechtsklick Solution (A6) → Insert → Probe → Reaction`, bei **Boundary Condition** die Temperatur 80 °C wählen, `Rechtsklick → Retrieve This Result`

Alle anderen Flächen bleiben ohne Randbedingung, also adiabat, auch die beiden
**Stirnflächen** des Stücks: Das Rohr ist in Längsrichtung überall gleich, über
die Schnitte fließt keine Wärme.

<!-- Sollwert eigener Löser (tools/sollwerte/p3_3d_vergleich.py): 19,43 W/m; ANSYS-Wert fehlt noch -->
!!! check "Checkpoint"
    Die Reaktion an der Temperatur 80 °C ist der Wärmeverlust je Meter Rohr:
    rund **+19,5 W**.

Weiter mit der [Netzstudie](netzstudie.md): Ist das Netz fein genug?
