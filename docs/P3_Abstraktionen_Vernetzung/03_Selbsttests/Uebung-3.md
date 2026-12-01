---
title: "Übung 3: Flansch am gedämmten Rohr"
---

# Übung 3: Flansch am gedämmten Rohr

Ein Heizungsrohr ist gut gedämmt, nur am Flanschpaar fehlt die Dämmung: Dort
muss man an die Schrauben kommen. Wie viel Wärme verliert so ein Flanschpaar,
und was bringt eine Dämmkappe?

## Gegeben

<figure style="text-align:center;">
  <img src="../../images/p3_flansch.excalidraw.png" alt="Längsschnitt durch ein Flanschpaar an einem gedämmten Heizungsrohr: Rohr Ø 60,3 × 2,9 mm aus Stahl, Flansch Ø 165 × 20 mm, Dämmung 50 mm Mineralwolle, die 50 mm vor dem Flansch endet; innen 80 °C, außen Raumluft 20 °C mit α = 10 W/(m²·K); gerechnet wird das Viertel rechts der Drehachse und oberhalb der Symmetrieebene, 1000 mm lang, der Schnitt oben adiabat; gestrichelt die Dämmkappe für e)" class="no-lightbox">
</figure>

- **Rotationssymmetrisch** wie der [Pufferspeicher](../02_Vorzeigebeispiel/Pufferspeicher.md), dazu **Symmetrie** in der Mitte des Flanschpaars: Gerechnet wird ein Flansch mit 1000 mm Rohr
- **Netz** global 5 mm (in Mechanical 0,005 m)

!!! warning "Annahmen im Modell"
    - **Flansch als Scheibe:** Schrauben und Dichtung weggelassen, sie sind nicht rundum gleich
    - **Wasser 80 °C direkt an der Innenwand** des Rohrs, wie beim Fernwärmerohr
    - **α = 10 W/(m²·K) überall:** Konvektion und Strahlung zusammen
    - **Schnitt nach 1000 mm adiabat:** So weit vom Flansch fließt die Wärme nur noch radial

## Hinweise

<div class="steps" markdown="1" data-anleitung="nein">

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Drei Rechtecke rechts der y-Achse</p>
    <ul>
      <li>Neue Analyse wie beim Pufferspeicher: Materialien <strong>Stahl</strong> und <strong>Mineralwolle</strong>, Skizze in der <strong>x-y-Ebene</strong>, <strong>Analysis Type</strong> <code>2D</code></li>
      <li>Der Ursprung liegt auf der Drehachse in der Symmetrieebene, x ist der Radius, y zeigt längs des Rohrs</li>
      <li>Rechtecke, Breite × Höhe in mm ab der linken unteren Ecke:<ul><li>Rohrwand 2,9 × 1000 ab (27,25; 0)</li><li>Flansch 52,35 × 20 ab (30,15; 0)</li><li>Dämmung 50 × 930 ab (30,15; 70)</li></ul></li>
      <li><code>End Sketch Editing</code>, dann die Dämmung als eigene Fläche: anklicken, <code>Rechtsklick → Cut</code>, ins Leere <code>Rechtsklick → Paste</code>. Rohrwand und Flansch bleiben eine Fläche, beide sind Stahl. Dann bei <strong>Share Topology</strong> <code>Share</code></li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Rotationssymmetrisch rechnen</p>
    <ul>
      <li>In Mechanical bei <code>Geometry</code> <strong>2D Behavior</strong> <code>Axisymmetric</code> wählen</li>
      <li>Innenkante des Rohrs (x = 27,25 mm): <code>Temperature</code> 80 °C</li>
      <li>Die fünf Außenkanten: <code>Convection</code>, 10 W/(m²·°C), 20 °C. Das sind Flanschfläche, Flanschrand, blankes Rohr sowie Stirnseite und Außenseite der Dämmung</li>
      <li>Symmetrieebene (y = 0) und Schnitt (y = 1000 mm) bekommen keine Randbedingung</li>
      <li>Die Reaktion an der Temperatur gilt für den ganzen Umfang (360°), aber nur für die obere Hälfte des Flanschpaars</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">e) Dämmkappe</p>
    <ul>
      <li>Die Analyse duplizieren, in der Kopie zwei Rechtecke ergänzen: 102,35 × 50 ab (30,15; 20) und 50 × 20 ab (82,5; 0). Beide sind Mineralwolle</li>
      <li>Wieder <strong>Share Topology</strong> <code>Share</code>, die Konvektion nur auf den Außenkanten von Kappe und Dämmung</li>
    </ul>
  </div>

</div>

<!-- Klicktest Übung 3 (Felix 01.12.): Skizze aus drei Rechtecken (Rohrwand und Flansch eine Fläche?), Cut und Paste der Dämmung, Axisymmetric, Reaktion für 360° wie beim Pufferspeicher, Kappe mit zwei Rechtecken. Sollwerte aus tools/sollwerte/p3_flansch.py (eigener Löser, netzunabhängig ab 10 mm): ohne Flansch 12,92 W/m (= Handrechnung), mit Flansch 35,03 W, Zusatz 44,2 W = 3,42 m Rohr, mit Kappe 1,71 W (96 % weniger); mit Structural Steel (60,5 statt 50) 35,13 W und 3,44 m. Durch die ANSYS-Werte ersetzen -->

## Gesucht

Wärmeströme als Betrag eingeben: An der Temperatur 80 °C zeigt ANSYS die Reaktion mit Minus.

### a) Gedämmtes Rohr ohne Flansch: Wärmeverlust je Meter von Hand in W/m

<div class="numeric-question" data-answer="12.92" data-tolerance="0.2" data-points="5" data-attempts="5" data-hints="Dämmung als Hohlzylinder: ln(r_a/r_i)/(2π λ) mit r_a = 0,08015 m und r_i = 0,03015 m; außen: 1/(α · 2π r_a); 60 K durch die Summe der Widerstände teilen, das Stahlrohr trägt nichts bei">
</div>

### b) Mit ungedämmtem Flansch: Betrag der Reaktion an der Temperatur 80 °C in W

<div class="numeric-question" data-answer="35.03" data-tolerance="0.5" data-points="5" data-attempts="5" data-hints="Reaction Probe der Temperatur ablesen; 2D Behavior Axisymmetric?; Konvektion auf allen fünf Außenkanten, Symmetrieebene und Schnitt ohne Randbedingung?">
</div>

### c) Zusätzlicher Wärmeverlust des Flanschpaars in W

<div class="numeric-question" data-answer="44.2" data-tolerance="1.0" data-points="5" data-attempts="5" data-hints="Das Modell enthält einen der beiden Flansche und 1000 mm Rohr; ohne Flansch hätte dieselbe Länge den Wert aus a) mal 1 m verloren; die Differenz mal 2 für beide Flansche">
</div>

### d) Wie viele Meter gedämmtes Rohr verlieren so viel Wärme wie das Flanschpaar?

<div class="numeric-question" data-answer="3.42" data-tolerance="0.1" data-points="5" data-attempts="5" data-hints="Zusatzverlust aus c) durch den Wärmeverlust je Meter aus a)">
</div>

### e) Optional: Um wie viel Prozent sinkt der Zusatzverlust mit der Dämmkappe?

<div class="numeric-question" data-answer="96" data-tolerance="2" data-points="5" data-attempts="5" data-hints="Mit Kappe neu rechnen, den Zusatzverlust wie in c) bestimmen; mit dem Zusatzverlust ohne Kappe vergleichen">
</div>

<div class="solution-images" markdown="1">

### Lösung

- a) Dämmung 4,45 m·K/W und außen 0,20 m·K/W, zusammen 4,64 m·K/W: 60 K / 4,64 = **12,9 W/m**. Das Stahlrohr trägt mit 0,0003 m·K/W nichts bei
- b) **35,0 W** für einen Flansch mit 1000 mm Rohr, für den ganzen Umfang
- c) 2 · (35,03 − 12,92) = **44,2 W**: Ohne Flansch hätten die 1000 mm Rohr 12,9 W verloren, der Rest kommt vom Flansch, und das Modell enthält nur einen der beiden
- d) 44,2 / 12,92 = **3,4 m**: Ein ungedämmtes Flanschpaar verliert so viel Wärme wie 3,4 m gedämmtes Rohr
- e) Mit Kappe sind es 1,7 W statt 44,2 W, **96 %** weniger: Mit Kappe verliert der Flansch kaum mehr als das gedämmte Rohr
- Rotationssymmetrie und Symmetrie zusammen: Gerechnet wird nur ein Viertel des Längsschnitts, das Ergebnis gilt für das ganze Flanschpaar

</div>
