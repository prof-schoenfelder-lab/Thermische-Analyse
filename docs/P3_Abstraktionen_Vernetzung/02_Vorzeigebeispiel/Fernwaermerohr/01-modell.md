---
title: 1 · Modell
---

# 1 · Modell aufbauen <small>(Workbench, SpaceClaim, Mechanical)</small>

<div class="task-banner" data-tabs="Aufgabe=../|a) Halbmodell=../01-modell/|b) Netzstudie=../b-netzstudie/|c) Pufferspeicher=../c-pufferspeicher/" markdown>
🎯 **Jetzt:** Material anlegen, die rechte Hälfte des Querschnitts als 2D-Skizze zeichnen, die Dicke 1000 mm setzen und vernetzen
</div>

Material und Netz kennen Sie aus Praktikum 1 und 2. Neu sind das **2D-Modell**
und die **Symmetrie**: Die Geometrie ist eine Fläche statt eines Körpers,
Workbench wird vor dem Zeichnen auf 2D umgestellt, und gerechnet wird nur die
rechte Hälfte.

## Warum die Hälfte reicht

Das Rohr liegt mittig im Block. Geometrie, Material und Randbedingungen sind
spiegelbildlich zur senkrechten Linie durch die Rohrachse. Wenn alle drei
spiegelbildlich sind, reicht die rechte Hälfte (siehe
[Abstraktionen](../../01_Grundlagen/Abstraktionen.md#symmetrie)).

<figure style="text-align:center;">
  <img src="../../../images/p3_halbmodell.excalidraw.png" alt="Rechte Hälfte des Bodenblocks mit halbem Rohr, die Symmetrielinie durch die Rohrachse ist adiabat, die linke Hälfte ist weggelassen" class="no-lightbox">
</figure>

- **Halber Wärmestrom:** ANSYS rechnet nur die Hälfte. Der Wärmeverlust des
  ganzen Rohrs ist der **doppelte** Wert
- **Symmetrielinie ohne Randbedingung:** Über sie fließt keine Wärme, sie ist
  adiabat
- **Vorher prüfen:** Ob wirklich alles spiegelbildlich ist, ist vor jedem
  Halbmodell zu prüfen, siehe [Übung 1](../../03_Selbsttests/Uebung-1.md)

<!-- Klickanleitungen nach dem Klicktest (23. bis 29.11.) einfügen: <tutorial slug="p3-…"></tutorial> -->

## Material

--8<-- "P3_Abstraktionen_Vernetzung/02_Vorzeigebeispiel/Fernwaermerohr/index.md:Material"

??? tip "Kurzanleitung: Material"
    1. In der Toolbox links `Doppelklick Steady-State Thermal`, Analyse umbenennen in **a) Halbmodell**, Projekt speichern (`File → Save As...`, Ordner `Dokumente`)
    2. `Doppelklick Engineering Data`, `Rechtsklick Structural Steel → Delete`
    3. In die leere Zeile **PUR** eintragen, in der Toolbox **Thermal** aufklappen, `Doppelklick Isotropic Thermal Conductivity`, Wert **0,027** W m⁻¹ C⁻¹
    4. Genauso **Erdreich** mit **1** W m⁻¹ C⁻¹ anlegen
    5. Oben `Project` anklicken

## 2D einstellen

Workbench muss wissen, dass die Geometrie zweidimensional ist, **bevor**
SpaceClaim geöffnet wird.

??? tip "Kurzanleitung: Analysis Type 2D"
    1. Im Projektmenü `Rechtsklick Geometry → Properties`
    2. Im Fenster **Properties** bei **Analysis Type** `2D` wählen

## Geometrie

--8<-- "P3_Abstraktionen_Vernetzung/02_Vorzeigebeispiel/Fernwaermerohr/index.md:Geometrie"

Der Ursprung liegt in der Rohrachse. Die Oberfläche liegt dann bei
y = 900 mm, die Unterkante bei y = −2100 mm, die Mitte des Blocks also
600 mm unter der Rohrachse.

<div class="steps" markdown="1" data-anleitung="nein">

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Zwei Kreise, ein Rechteck und die Symmetrielinie</p>
    <ul>
      <li><code>Rechtsklick Geometry → New SpaceClaim Geometry...</code>, die Skizze liegt in der <strong>x-y-Ebene</strong></li>
      <li>Mit <code>Circle</code> zwei Kreise um den Ursprung: Ø <strong>114,3</strong> und <strong>193,6</strong> mm</li>
      <li>Vom Ursprung mit <code>Line</code> eine Hilfslinie <strong>600 mm</strong> nach unten</li>
      <li>An ihrem Ende <code>Rectangle</code> mit <strong>Define rectangle from center</strong> (links unter <code>Options</code>): <strong>6000 × 3000</strong> mm</li>
      <li>Die Hilfslinie löschen, sie hat nur das Rechteck platziert</li>
      <li>Mit <code>Line</code> die <strong>Symmetrielinie</strong> ziehen: senkrecht durch den Ursprung, von der Mitte der Oberkante bis zur Mitte der Unterkante</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Linke Hälfte und Rohrinneres entfernen</p>
    <ul>
      <li>Skizze beenden (<code>Pull</code>, Taste <code>P</code>), aus der Skizze werden Flächen. Die Symmetrielinie teilt jede Fläche in eine linke und eine rechte Hälfte</li>
      <li>Alle Flächen <strong>links</strong> der Linie mit <code>Strg</code> anklicken und mit <code>Entf</code> löschen</li>
      <li>Die Fläche im kleinen <strong>Halbkreis</strong> rechts ebenso löschen: Stahlrohr und Wasser sind nicht im Modell</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Share Topology und Namen</p>
    <ul>
      <li><code>Rechtsklick Design1 → Properties</code>, unter <strong>Analysis</strong> bei <strong>Share Topology</strong> den Wert <strong>Share</strong> wählen</li>
      <li>Im Strukturbaum die beiden Flächen umbenennen: <strong>Erdreich</strong> und <strong>Daemmung</strong></li>
    </ul>
  </div>

</div>

!!! check "Checkpoint"
    Im Strukturbaum von SpaceClaim stehen genau **zwei** Flächen (Surface): der
    halbe Ring und das halbe Erdreich mit der Aussparung. Links der
    Symmetrielinie und im kleinen Halbkreis ist nichts.

## Dicke

Das 2D-Modell steht für eine Scheibe. Mit der Dicke 1000 mm ist jeder
Wärmestrom der Wert **je Meter** Rohr, hier für die halbe Scheibe, siehe
[Abstraktionen](../../01_Grundlagen/Abstraktionen.md#von-3d-zu-2d).

??? tip "Kurzanleitung: Dicke 1000 mm"
    1. Im Projektmenü `Rechtsklick Model → Edit...`, unten rechts das Einheitensystem **Metric (m, kg, N, s, V, A)** mit Temperatur in **Celsius** prüfen
    2. `Strukturbaum Geometry` anklicken: Im `Detailfenster` steht **2D Behavior** `Plane Stress`, so lassen
    3. Fläche **Erdreich** anklicken, im `Detailfenster` bei **Thickness** **1** m eintragen (= 1000 mm)
    4. Genauso bei der Fläche **Daemmung**

## Zuweisung und Netz

--8<-- "P3_Abstraktionen_Vernetzung/02_Vorzeigebeispiel/Fernwaermerohr/index.md:Vernetzung"

??? tip "Kurzanleitung: Zuweisung und Netz"
    1. Fläche **Erdreich** anklicken, im `Detailfenster` bei **Assignment** **Erdreich** wählen, Fläche **Daemmung** mit **PUR**
    2. `Strukturbaum Mesh` anklicken, im `Detailfenster` bei **Element Size** **0,05** m eintragen (= 50 mm)
    3. `Rechtsklick Mesh → Generate Mesh`

!!! check "Checkpoint"
    Unter `Connections` gibt es **keine** Kontakte (dank Share Topology). Steht
    dort doch ein Kontakt, wurde in SpaceClaim Share Topology nicht auf
    *Share* gestellt.

Weiter mit den [Randbedingungen](02-randbedingungen.md).
