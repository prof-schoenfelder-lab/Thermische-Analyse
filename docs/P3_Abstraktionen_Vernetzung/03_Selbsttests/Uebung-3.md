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

- **Rotationssymmetrisch (2D)** wie im [Beispiel rotationssymmetrisch](../02_Vorzeigebeispiel/Pufferspeicher.md), mit den [drei Schritten für 2D](../01_Grundlagen/Abstraktionen.md#2d-in-ansys-drei-schritte): 2D Behavior `Axisymmetric`
- **Symmetrie** in der Mitte des Flanschpaars: Gerechnet wird ein Flansch mit 1000 mm Rohr
- **Netz** global 5 mm (in Mechanical 0,005 m)

!!! warning "Annahmen im Modell"
    - **Flansch als Scheibe:** Schrauben und Dichtung weggelassen, sie sind nicht rundum gleich
    - **Wasser 80 °C direkt an der Innenwand** des Rohrs, wie beim Fernwärmerohr
    - **α = 10 W/(m²·K) überall:** Konvektion und Strahlung zusammen
    - **Schnitt nach 1000 mm adiabat:** So weit vom Flansch fließt die Wärme nur noch radial

## Hinweise

??? tip "Hilfe: Geometrie erstellen"
    ![Skizze in SpaceClaim in der x-y-Ebene, nicht maßstäblich: Drehachse ist die y-Achse, Ursprung in der Symmetrieebene; 1 Rohrwand, 2 Flansch, 3 Dämmung, die mit 4 Cut und Paste eine eigene Fläche wird; gestrichelt die Kappe für e)](../../images/p3_u3_geometrie.excalidraw.png){ .no-lightbox .off-glb }

    Skizze in der x-y-Ebene, der Ursprung liegt auf der Drehachse in der Symmetrieebene: x ist der Radius, y zeigt längs des Rohrs. Das Rohr Ø 60,3 × 2,9 hat außen den Radius 30,15 mm, die Wand reicht nach innen bis 27,25 mm. Rechtecke als Breite × Höhe in mm ab der linken unteren Ecke:

    1. Rohrwand **2,9 × 1000** ab (27,25; 0)
    2. Flansch **52,35 × 20** ab (30,15; 0)
    3. Dämmung **50 × 930** ab (30,15; 70)
    4. `End Sketch Editing`, die Dämmung anklicken, `Rechtsklick → Cut`, ins Leere `Rechtsklick → Paste`: eigene Fläche. Rohrwand und Flansch bleiben eine Fläche, beide sind Stahl
    5. `Design1` anklicken, bei **Share Topology** `Share`

??? tip "Hilfe: Material, Randbedingungen und Ergebnis"
    1. In Mechanical bei `Geometry` **2D Behavior** `Axisymmetric` wählen
    2. Materialien **Stahl** (50 W m⁻¹ C⁻¹) und **Mineralwolle** (0,035 W m⁻¹ C⁻¹) zuweisen, Netz global **5 mm** (0,005 m)
    3. Innenkante des Rohrs (x = 27,25 mm): `Temperature` **80** °C
    4. Die fünf Außenkanten: `Convection`, **10** W/(m²·°C), **20** °C. Das sind Flanschfläche, Flanschrand, blankes Rohr sowie Stirnseite und Außenseite der Dämmung
    5. Symmetrieebene (y = 0) und Schnitt (y = 1000 mm) bekommen keine Randbedingung
    6. Reaction Probe an der Temperatur: Sie gilt für den ganzen Umfang (360°), aber nur für die obere Hälfte des Flanschpaars

??? tip "Hilfe: e) Dämmkappe"
    1. Die Analyse duplizieren, in der Kopie zwei Rechtecke ergänzen, in der Skizze gestrichelt: **102,35 × 50** ab (30,15; 20) und **50 × 20** ab (82,5; 0). Beide sind Mineralwolle
    2. Wieder **Share Topology** `Share`, die Konvektion nur auf den Außenkanten von Kappe und Dämmung

<!-- Klicktest Übung 3 (Felix 01.12.): Skizze aus drei Rechtecken (Rohrwand und Flansch eine Fläche?), Cut und Paste der Dämmung, Axisymmetric, Reaktion für 360° wie beim Pufferspeicher, Kappe mit zwei Rechtecken. Sollwerte aus tools/sollwerte/p3_flansch.py (eigener Löser, netzunabhängig ab 10 mm): ohne Flansch 12,92 W/m (= Handrechnung), mit Flansch 35,03 W, Zusatz 44,2 W = 3,42 m Rohr, mit Kappe 1,71 W (96 % weniger); mit Structural Steel (60,5 statt 50) 35,13 W und 3,44 m. Durch die ANSYS-Werte ersetzen -->

## Gesucht

Wärmeströme als Betrag eingeben: An der Temperatur 80 °C zeigt ANSYS die Reaktion mit Minus.

### a) Zum Vergleich: gedämmtes Rohr ohne Flansch, Wärmeverlust je Meter von Hand in W/m

Weit weg vom Flansch ist das Rohr ungestört, die Wärme fließt nur radial nach außen. Diesen Wert für 1 m Rohr braucht c) zum Vergleich. Gerechnet wird von Hand, kein ANSYS-Modell: Dämmung als Hohlzylinder und außen die Konvektion in Reihe, wie beim Wärmeverlust von Hand im [Beispiel eben](../02_Vorzeigebeispiel/Fernwaermerohr_2D.md).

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
