---
title: "Beispiel: Betonwand im Tagesverlauf"
icon: material/help-box
---

# Beispiel: Betonwand im Tagesverlauf

Dieselbe Wand wie im [ersten Beispiel](Betonwand.md), aber Sonne und
Außenluft ändern sich über den Tag. Wann wird die Wand außen am wärmsten, und
wann innen?

## Gegeben

<figure style="text-align:center;">
  <img src="../../images/p4_betonwand_tag.excalidraw.png" alt="Betonwand 300 mm wie im ersten Beispiel, Start überall 20 °C, innen Raumluft 20 °C mit α = 8 W/(m²·K); außen Sonne und Außenluft nach dem Tagesverlauf, α = 30 W/(m²·K)" class="no-lightbox">
</figure>

1. **Material** <span class="ort-label">Engineering Data</span> Beton wie im [ersten Beispiel](Betonwand.md#gegeben)
2. **Geometrie** <span class="ort-label">Geometry</span> wie im ersten Beispiel, Streifen 300 × 50 mm
3. **Netz** <span class="ort-label">Mesh</span> wie im ersten Beispiel, 5 mm in Richtung des Wärmestroms, ein Element über die Höhe
4. **Startbedingung** <span class="ort-label">Initial Temperature</span> überall 20 °C
5. **Zeit** <span class="ort-label">Analysis Settings</span>
    - `Step End Time` (Dauer): 24 h (86 400 s)
    - `Auto Time Stepping`: Off (fester Zeitschritt)
    - `Time Step` (Zeitschritt): 60 s
6. **Randbedingungen** <span class="ort-label">Transient Thermal</span>
    - innen: Raumluft 20 °C, α = 8 W/(m²·K)
    - außen: Sonne und Außenluft nach der Tabelle, α = 30 W/(m²·K). Zwischen den Zeilen verläuft der Wert linear (Bild in der [Theorie](../Tagesverlauf.md))
    - oben und unten: adiabat

| Zeit | Sonne in W/m² | Außenluft in °C |
|---|---|---|
| 0 s | 0 | 12 |
| 21 600 s (6 h) | 700 | 20 |
| 43 200 s (12 h) | 0 | 12 |
| 86 400 s (24 h) | 0 | 12 |

!!! warning "Annahme im Modell"
    **Start überall 20 °C:** Was diese Annahme ausmacht, zeigt [Stufe 3](../Anfangszustand.md)

## 1 · Modell aufbauen

!!! danger "Neu: Randbedingungen als Tabelle"
    1. Im Projektmenü die Analyse aus dem ersten Beispiel duplizieren (`Rechtsklick` auf die Kopfzeile → `Duplicate`)
    2. `Analysis Settings`: **Step End Time** **86400** s, **Time Step** **60** s
    3. Wärmestromdichte (`Heat Flux`) anklicken, bei **Magnitude** auf `Tabular` stellen und in **Tabular Data** die vier Zeilen für die Sonne eintragen
    4. Konvektion außen anklicken, bei **Ambient Temperature** auf `Tabular` stellen und die vier Zeilen für die Außenluft eintragen
    5. Die Konvektion innen bleibt bei 20 °C

<!-- Sollwerte aus tools/sollwerte/p4_wand.py, Funktion stufen_2_und_3 (Netz 5 mm, Δt 60 s): außen 3 h 24,459, 6 h 37,140, 9 h 28,803, 12 h 16,440, 18 h 13,502, 24 h 13,012 °C; innen 6 h 19,976, 12 h 20,863, 18 h 20,818, 24 h 19,907 °C; außen max 37,282 °C bei 6,13 h, innen max 21,101 °C bei 14,7 h. Mit Netz 2,5 mm und Δt 5 s höchstens 0,006 K anders. ANSYS (Journal p4_stufen23.wbjn, Felix 08.12.2026, SANSYS3, noch mit 600 Elementen): alle neun Werte auf drei Nachkommastellen gleich, höchster Wert außen 37,282 °C, innen 21,101 °C -->

## 2 · Verlauf auswerten

### Temperatur der Außenoberfläche nach 6 h (21 600 s) in °C

<div class="numeric-question" data-answer="37.14" data-tolerance="0.1" data-points="5" data-attempts="5" data-hints="In Tabular Data des Ergebnisses die Zeile 21600 s suchen; Tabelle der Sonne mit vier Zeilen, Wert bei 21600 s gleich 700?; Tabelle der Außenluft an der Konvektion außen, nicht innen?; Time Step 60 s?">
</div>

### Temperatur der Außenoberfläche nach 12 h (43 200 s) in °C

<div class="numeric-question" data-answer="16.44" data-tolerance="0.1" data-points="5" data-attempts="5" data-hints="Zeile 43200 s; Sonne ab 43200 s gleich 0, Außenluft 12 °C?">
</div>

### Temperatur der Innenoberfläche nach 12 h in °C

<div class="numeric-question" data-answer="20.86" data-tolerance="0.05" data-points="5" data-attempts="5" data-hints="Ergebnis Temperature auf der Innenkante, Zeile 43200 s">
</div>

### Zum Nachdenken: Wann ist die Innenoberfläche am wärmsten?

<div class="multiple-choice-question" data-correct="C" data-points="5" data-attempts="1">
  <div class="mc-options">
    <div class="mc-option" data-value="A">
      <input type="radio" id="p4tva" name="p4tv">
      <label for="p4tva">Zum höchsten Sonnenstand nach 6 Stunden</label>
    </div>
    <div class="mc-option" data-value="B">
      <input type="radio" id="p4tvb" name="p4tv">
      <label for="p4tvb">Bei Sonnenuntergang nach 12 Stunden</label>
    </div>
    <div class="mc-option" data-value="C">
      <input type="radio" id="p4tvc" name="p4tv">
      <label for="p4tvc">Erst in der Nacht, rund 9 Stunden nach dem höchsten Sonnenstand</label>
    </div>
  </div>
</div>

<div class="solution-images" markdown="1">

### Lösung

- **Außen:** nach 6 h **37,1 °C**, das Maximum von 37,3 °C folgt 8 Minuten später. Nach 12 h sind es noch **16,4 °C**
- **Innen:** nach 12 h **20,9 °C** und weiter steigend. Das Maximum von 21,1 °C kommt nach knapp 15 Stunden, rund 9 Stunden nach dem höchsten Sonnenstand
- **Stationär bei voller Sonne** wären es außen 42,0 °C und innen 25,1 °C (aus dem ersten Beispiel). Beide Werte werden nie erreicht
- **Am Ende der Nacht** ist die Wand außen 13,0 °C und innen 19,9 °C warm, also nicht mehr überall 20 °C wie am Start

</div>

Weiter mit [Übung 2](../03_Selbsttests/Uebung-2.md).
