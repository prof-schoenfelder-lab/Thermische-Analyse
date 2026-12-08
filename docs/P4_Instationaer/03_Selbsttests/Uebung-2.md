---
title: "Übung 2: Gedämmte Außenwand in der Sonne"
---

# Übung 2: Gedämmte Außenwand in der Sonne

Die Außenwand aus [Praktikum 1](../../P1_Einfuehrung/02_Vorzeigebeispiel/Aussenwand/index.md)
hat die Dämmung außen. Was passiert, wenn die Sonne darauf scheint: Wie schnell
wird die Oberfläche warm, und was kommt im Mauerwerk an?

## Gegeben

<figure style="text-align:center;">
  <img src="../../images/p4_aussenwand.excalidraw.png" alt="Schnitt durch die Außenwand, innen links, außen rechts: Kalksandstein 175 mm mit λ = 0,99 W/(m·K), ρ = 1800 kg/m³, c = 1000 J/(kg·K) und EPS 140 mm mit λ = 0,035 W/(m·K), ρ = 20 kg/m³, c = 1450 J/(kg·K); Start überall 20 °C; innen Raumluft 20 °C mit α = 7,7 W/(m²·K); außen Sonne 400 W/m² und Außenluft 20 °C mit α = 25 W/(m²·K); Modell in 2D als Streifen 315 mm mal 50 mm" class="no-lightbox">
</figure>

- **Netz** global 5 mm (in Mechanical 0,005 m)
- **Zeit:** 2 h (7200 s), Zeitschritt **15 s**

!!! warning "Annahmen im Modell"
    - **Kein Putz:** Die Sonne trifft direkt auf die Dämmung. Ein Außenputz speichert etwas Wärme, die Oberfläche wird dann langsamer warm
    - **Sonne 400 W/m²** ist der aufgenommene Teil der Sonnenleistung

## Hinweise

??? tip "Hilfe: zwei Materialien in 2D"
    - Zwei Rechtecke nebeneinander, **175 × 50** und **140 × 50** mm. Nach `End Sketch Editing` das zweite Rechteck mit `Cut` und `Paste` zur eigenen Fläche machen wie in [Praktikum 3](../../P3_Abstraktionen_Vernetzung/02_Vorzeigebeispiel/Fernwaermerohr_2D.md), dann **Share Topology** `Share`
    - Beide Materialien brauchen jetzt Dichte und Wärmekapazität

<!-- Sollwerte aus tools/sollwerte/p4_wand.py (Netz 5 mm, Δt 15 s): außen 600 s 35,527, 7200 s 35,838 °C; Trennfuge 7200 s 20,212 °C; innen 7200 s 20,003 °C; stationär außen 35,853 °C. Δt_min bei 5 mm: Kalksandstein 11,36 s, EPS 5,18 s. Mit Δt 10 s oder 5 s und mit Netz 2,5 mm weichen die Werte bei 600 s höchstens 0,004 K ab. ANSYS (Journal tools/ansys/p4, Felix 04.12.2026, SANSYS3): außen 34,387 / 35,527 / 35,838 °C nach 60 / 600 / 7200 s, Trennfuge 20,212 °C, innen 20,003 °C, alle wie der eigene Löser (dort mit Kontakt statt Share Topology) -->

## Gesucht

### a) Kleinster Zeitschritt für das Netz 5 mm im Kalksandstein in s

<div class="numeric-question" data-answer="11.4" data-tolerance="0.2" data-points="5" data-attempts="5" data-hints="a = λ / (ρ c) für Kalksandstein; Δt_min = Δx² / (4 a) mit Δx = 0,005 m">
</div>

### b) Kleinster Zeitschritt für das Netz 5 mm im EPS in s

<div class="numeric-question" data-answer="5.2" data-tolerance="0.1" data-points="5" data-attempts="5" data-hints="a = λ / (ρ c) für EPS; Δt_min = Δx² / (4 a) mit Δx = 0,005 m">
</div>

### c) Temperatur der Außenoberfläche nach 10 min (600 s) in °C

<div class="numeric-question" data-answer="35.53" data-tolerance="0.1" data-points="5" data-attempts="5" data-hints="Initial Temperature Value 20 °C?; Dichte und Wärmekapazität bei beiden Materialien?; Heat Flux 400 W/m² und Konvektion 25 W/(m²·°C) auf der Außenkante der Dämmung?; Time Step 15 s?">
</div>

### d) Temperatur an der Trennfuge zwischen Dämmung und Kalksandstein nach 2 h in °C

<div class="numeric-question" data-answer="20.21" data-tolerance="0.05" data-points="5" data-attempts="5" data-hints="Ergebnis Temperature auf der Kante zwischen den beiden Flächen; letzte Zeile in Tabular Data (7200 s)">
</div>

### e) Die Betonwand aus dem Beispiel war nach 10 min außen 10,5 K wärmer als zu Beginn, diese Wand 15,5 K, bei kleinerer Sonnenleistung. Warum?

<div class="multiple-choice-question" data-correct="A" data-points="5" data-attempts="1">
  <div class="mc-options">
    <div class="mc-option" data-value="A">
      <input type="radio" id="p4awa" name="p4aw">
      <label for="p4awa">EPS leitet die Wärme kaum weiter und speichert fast nichts: Die Wärme staut sich an der Oberfläche</label>
    </div>
    <div class="mc-option" data-value="B">
      <input type="radio" id="p4awb" name="p4aw">
      <label for="p4awb">EPS hat die größere Temperaturleitfähigkeit, deshalb wird die ganze Wand schneller warm</label>
    </div>
    <div class="mc-option" data-value="C">
      <input type="radio" id="p4awc" name="p4aw">
      <label for="p4awc">Der Wärmeübergangskoeffizient außen ist kleiner, deshalb kühlt die Luft schlechter</label>
    </div>
  </div>
</div>

<div class="solution-images" markdown="1">

### Lösung

- a) Kalksandstein: $a = 0{,}99 / (1800 \cdot 1000) = 5{,}5 \cdot 10^{-7}$ m²/s, $\Delta t_\mathrm{min} =$ **11,4 s**
- b) EPS: $a = 0{,}035 / (20 \cdot 1450) = 1{,}21 \cdot 10^{-6}$ m²/s, $\Delta t_\mathrm{min} =$ **5,2 s**. Der Zeitschritt 15 s ist für beide Materialien groß genug
- c) Nach 10 min **35,5 °C**. Schon nach 1 min sind es 34,4 °C, der stationäre Wert liegt bei 35,9 °C: Die Oberfläche der Dämmung ist nach wenigen Minuten so warm, wie sie je wird
- d) Nach 2 h **20,2 °C** an der Trennfuge. Im Mauerwerk kommt fast nichts an, innen 20,0 °C
- e) EPS leitet schlecht und speichert kaum: Fast die ganze Sonnenleistung geht sofort wieder an die Außenluft (nach 10 min 388 von 400 W/m²). Beton leitet die Wärme nach innen weiter und speichert sie, seine Oberfläche bleibt kühler. Dafür wird die Betonwand über Stunden durch und durch warm

</div>
