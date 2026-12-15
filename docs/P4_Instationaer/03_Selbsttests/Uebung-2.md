---
title: "Übung 2: Gedämmte Außenwand im Tagesverlauf"
---

# Übung 2: Gedämmte Außenwand im Tagesverlauf

Die Außenwand aus [Praktikum 1](../../P1_Einfuehrung/02_Vorzeigebeispiel/Aussenwand/index.md)
hat die Dämmung außen. Wie reagiert sie auf denselben Tagesverlauf wie die
Betonwand? Die Wärmeübergangskoeffizienten sind die aus dem Beispiel (Bild),
nicht die aus Praktikum 1.

## Gegeben

<figure style="text-align:center;">
  <img src="../../images/p4_aussenwand_tag.excalidraw.png" alt="Schnitt durch die Außenwand, innen links, außen rechts: Kalksandstein 175 mm mit λ = 0,99 W/(m·K), ρ = 1800 kg/m³, c = 1000 J/(kg·K) und EPS 140 mm mit λ = 0,035 W/(m·K), ρ = 20 kg/m³, c = 1450 J/(kg·K); Start überall 20 °C; innen Raumluft 20 °C mit α = 8 W/(m²·K); außen Sonne und Außenluft nach dem Tagesverlauf, α = 30 W/(m²·K)" class="no-lightbox">
</figure>

1. **Material** <span class="ort-label">Engineering Data</span>
    - Kalksandstein: λ = 0,99 W/(m·K), ρ = 1800 kg/m³, c = 1000 J/(kg·K)
    - EPS: λ = 0,035 W/(m·K), ρ = 20 kg/m³, c = 1450 J/(kg·K)
2. **Geometrie** <span class="ort-label">Geometry</span> eben (2D), zwei Streifen nebeneinander: innen Kalksandstein 175 × 50 mm, außen EPS 140 × 50 mm
3. **Netz** <span class="ort-label">Mesh</span> wie im [ersten Beispiel](../02_Vorzeigebeispiel/Betonwand.md#1-modell-aufbauen), 5 mm in Richtung des Wärmestroms in beiden Schichten, ein Element über die Höhe
4. **Startbedingung** <span class="ort-label">Initial Temperature</span> überall 20 °C
5. **Zeit** <span class="ort-label">Analysis Settings</span>
    - `Step End Time` (Dauer): 24 h (86 400 s)
    - `Auto Time Stepping`: Off (fester Zeitschritt)
    - `Time Step` (Zeitschritt): 60 s
6. **Randbedingungen** <span class="ort-label">Transient Thermal</span>
    - innen: Raumluft 20 °C, α = 8 W/(m²·K)
    - außen: Sonne und Außenluft nach dem Tagesverlauf aus dem [Beispiel](../02_Vorzeigebeispiel/Betonwand_Tagesverlauf.md#gegeben) (dieselben zwei Tabellen), α = 30 W/(m²·K)
    - oben und unten: adiabat

!!! warning "Annahme im Modell"
    **Kein Putz:** Die Sonne trifft direkt auf die Dämmung. Ein Außenputz speichert etwas Wärme, die Oberfläche wird dann langsamer warm

## Hinweise

??? tip "Hilfe: zwei Materialien in 2D"
    - Zwei Rechtecke nebeneinander, **175 × 50** und **140 × 50** mm. Nach `End Sketch Editing` das zweite Rechteck mit `Cut` und `Paste` zur eigenen Fläche machen wie in [Praktikum 3](../../P3_Abstraktionen_Vernetzung/02_Vorzeigebeispiel/Fernwaermerohr_2D.md), dann **Share Topology** `Share`
    - Beide Materialien brauchen Dichte und Wärmekapazität
    - Netz: `Sizing` mit 5 mm auf den vier langen Kanten, `Number of Divisions` 1 auf den drei kurzen Kanten (innen, Trennfuge, außen), `Face Meshing` auf beiden Flächen

<!-- Sollwerte aus tools/sollwerte/p4_wand.py, Funktion stufen_2_und_3 (Netz 5 mm, Δt 60 s): außen 3 h 27,539, 6 h 43,078 (ohne Tabellen 43,145, deshalb fragt c nach 3 h: ohne Sonnen-Tabelle rund 43, ohne Luft-Tabelle rund 4 K daneben), 9 h 27,671, 12 h 12,133 °C; innen 12 h 20,134 °C (max 20,135 bei 12,5 h); Trennfuge 6 h 20,290, 9 h 20,438, 12 h 20,258 °C. Δt_min bei 5 mm: Kalksandstein 11,36 s, EPS 5,18 s. ANSYS (Journal p4_stufen23.wbjn, Felix 08.12.2026, SANSYS3, noch mit 600 Elementen): alle acht Werte auf drei Nachkommastellen gleich (dort mit Kontakt statt Share Topology), Trennfuge höchstens 20,446 °C -->

## Gesucht

### a) Kleinster Zeitschritt für das Netz 5 mm im Kalksandstein in s

<div class="numeric-question" data-answer="11.4" data-tolerance="0.2" data-points="5" data-attempts="5" data-hints="a = λ / (ρ c) für Kalksandstein; Δt_min = Δx² / (4 a) mit Δx = 0,005 m">
</div>

### b) Kleinster Zeitschritt für das Netz 5 mm im EPS in s

<div class="numeric-question" data-answer="5.2" data-tolerance="0.1" data-points="5" data-attempts="5" data-hints="a = λ / (ρ c) für EPS; Δt_min = Δx² / (4 a) mit Δx = 0,005 m">
</div>

### c) Temperatur der Außenoberfläche nach 3 h (10 800 s) in °C

<div class="numeric-question" data-answer="27.54" data-tolerance="0.1" data-points="5" data-attempts="5" data-hints="Display Time 10800 s; beide Tabellen wie im Beispiel?; Wärmestromdichte und Konvektion auf der Außenkante der Dämmung?; Dichte und Wärmekapazität bei beiden Materialien?">
</div>

### d) Temperatur der Innenoberfläche nach 12 h (43 200 s) in °C

<div class="numeric-question" data-answer="20.13" data-tolerance="0.03" data-points="5" data-attempts="5" data-hints="Ergebnis Temperature auf der Innenkante, Display Time 43200 s; Konvektion innen 8 W/(m²·°C) mit 20 °C?">
</div>

### e) Nach 6 h ist diese Wand außen deutlich wärmer als die Betonwand im selben Tagesverlauf (dort 37 °C). Warum?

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
      <label for="p4awc">Die Dämmung nimmt mehr Sonnenleistung auf als Beton</label>
    </div>
  </div>
</div>

<div class="solution-images" markdown="1">

### Lösung

- a) Kalksandstein: $a = 0{,}99 / (1800 \cdot 1000) = 5{,}5 \cdot 10^{-7}$ m²/s, $\Delta t_\mathrm{min} =$ **11,4 s**
- b) EPS: $a = 0{,}035 / (20 \cdot 1450) = 1{,}21 \cdot 10^{-6}$ m²/s, $\Delta t_\mathrm{min} =$ **5,2 s**. Der Zeitschritt 60 s ist für beide Materialien groß genug
- c) Nach 3 h **27,5 °C**, nach 6 h 43,1 °C, genau zum höchsten Sonnenstand. Die Oberfläche der Dämmung folgt den Randbedingungen fast ohne Verzug, nachts liegt sie bei 12,1 °C wie die Luft
- d) Nach 12 h **20,1 °C**. Innen kommt vom Tagesverlauf fast nichts an, bei der Betonwand waren es 20,9 °C
- e) EPS leitet schlecht und speichert kaum: Die Sonnenleistung staut sich an der Oberfläche und geht fast ganz an die Außenluft zurück. Beton leitet sie nach innen weiter und speichert sie
- **Zu Antwort B:** EPS hat tatsächlich die größere Temperaturleitfähigkeit (b). Sie sagt nur, wie schnell sich eine Temperaturänderung ausbreitet. Wie viel Wärme dabei fließt, bestimmen Wärmeleitfähigkeit und Wärmekapazität zusammen, und beide sind bei EPS winzig
- **Der Unterschied zur Betonwand:** Außen ist die gedämmte Wand immer nah am stationären Zustand der jeweiligen Stunde, innen passiert fast nichts. Die Zahlen aus dem Beispiel lassen sich also nicht auf diese Wand übertragen

</div>
