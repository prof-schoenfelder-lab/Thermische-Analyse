---
title: "Übung 3: Wie lange zählt der Start?"
---

# Übung 3: Wie lange zählt der Start?

Oft ist der Anfangszustand bekannt, dann reicht eine Rechnung. Hier geht es um
den anderen Fall: Wenn man ihn nicht kennt und sich die Randbedingungen
wiederholen, rechnet man mehrere Tage und sieht nach, ab wann sich der Verlauf
wiederholt. Hier an der Betonwand mit drei
gleichen Tagen und zwei verschiedenen Starts.

## Gegeben

1. **Material** <span class="ort-label">Engineering Data</span> Beton, die Wand aus dem [Beispiel zum Tagesverlauf](../02_Vorzeigebeispiel/Betonwand_Tagesverlauf.md#gegeben)
2. **Geometrie** <span class="ort-label">Geometry</span> wie dort, Streifen 300 × 50 mm
3. **Netz** <span class="ort-label">Mesh</span> wie dort, 5 mm in Richtung des Wärmestroms, ein Element über die Höhe
4. **Startbedingung** <span class="ort-label">Initial Temperature</span> zwei Rechnungen, einmal überall **20 °C** und einmal überall **12 °C**
5. **Zeit** <span class="ort-label">Analysis Settings</span>
    - `Step End Time` (Dauer): 72 h (259 200 s)
    - `Auto Time Stepping`: Off (fester Zeitschritt)
    - `Time Step` (Zeitschritt): 60 s
6. **Randbedingungen** <span class="ort-label">Transient Thermal</span> innen wie dort; außen der Tagesverlauf dreimal hintereinander (Tabelle)

| Zeit | Sonne in W/m² | Außenluft in °C |
|---|---|---|
| 0 s | 0 | 12 |
| 21 600 s (6 h) | 700 | 20 |
| 43 200 s (12 h) | 0 | 12 |
| 86 400 s (24 h) | 0 | 12 |
| 108 000 s (30 h) | 700 | 20 |
| 129 600 s (36 h) | 0 | 12 |
| 172 800 s (48 h) | 0 | 12 |
| 194 400 s (54 h) | 700 | 20 |
| 216 000 s (60 h) | 0 | 12 |
| 259 200 s (72 h) | 0 | 12 |

!!! tip "Rechenzeit"
    Jede der beiden Rechnungen hat 4320 Zeitschritte und braucht einige Minuten. Die zweite Analyse als Kopie der ersten anlegen und nur die Anfangstemperatur ändern.

<!-- Sollwerte aus tools/sollwerte/p4_wand.py, Funktion stufen_2_und_3 (Netz 5 mm, Δt 60 s). Start 20 °C: innen 6 h 19,976, 24 h 19,907, 48 h 19,745, 72 h 19,725 °C; außen 6 h 37,140, 72 h 12,954 °C. Start 12 °C: innen 6 h 16,790, 24 h 19,239, 48 h 19,664, 72 h 19,716 °C; außen 6 h 36,054 °C. Unterschied innen 6 h 3,19, 24 h 0,67, 48 h 0,08, 72 h 0,01 K. ANSYS (Journal p4_stufen23.wbjn, Felix 08.12.2026, SANSYS3, noch mit 600 Elementen): alle elf Werte beider Rechnungen auf drei Nachkommastellen gleich, je 380 s Rechenzeit -->

## Gesucht

### a) Start 20 °C: Temperatur der Innenoberfläche nach 72 h in °C

<div class="numeric-question" data-answer="19.73" data-tolerance="0.05" data-points="5" data-attempts="5" data-hints="Display Time Last (Ende der Rechnung); Tabellen mit zehn Zeilen bis 259200 s?; Step End Time 259200 s?">
</div>

### b) Start 12 °C: Temperatur der Innenoberfläche nach 6 h (21 600 s) in °C

<div class="numeric-question" data-answer="16.79" data-tolerance="0.1" data-points="5" data-attempts="5" data-hints="Initial Temperature Value 12 °C in der Kopie; Display Time 21600 s">
</div>

### c) Start 12 °C: Temperatur der Innenoberfläche nach 72 h in °C

<div class="numeric-question" data-answer="19.72" data-tolerance="0.05" data-points="5" data-attempts="5" data-hints="Display Time Last (Ende der Rechnung) in der zweiten Analyse">
</div>

### d) Ab wann unterscheiden sich die beiden Rechnungen innen um weniger als 0,1 K?

<div class="multiple-choice-question" data-correct="B" data-points="5" data-attempts="1">
  <div class="mc-options">
    <div class="mc-option" data-value="A">
      <input type="radio" id="p4sta" name="p4st">
      <label for="p4sta">Schon nach dem ersten Tag</label>
    </div>
    <div class="mc-option" data-value="B">
      <input type="radio" id="p4stb" name="p4st">
      <label for="p4stb">Nach zwei Tagen</label>
    </div>
    <div class="mc-option" data-value="C">
      <input type="radio" id="p4stc" name="p4st">
      <label for="p4stc">Auch nach drei Tagen noch nicht</label>
    </div>
  </div>
</div>

<div class="solution-images" markdown="1">

### Lösung

| Zeit | Start 20 °C, innen | Start 12 °C, innen | Unterschied |
|---|---|---|---|
| 6 h | 20,0 °C | **16,8 °C** | 3,2 K |
| 24 h | 19,9 °C | 19,2 °C | 0,7 K |
| 48 h | 19,75 °C | 19,66 °C | 0,08 K |
| 72 h | **19,73 °C** | **19,72 °C** | 0,01 K |

- **Nach zwei Tagen** liegt der Unterschied unter 0,1 K: Der Start ist bei dieser Wand vergessen. Wer nur den ersten Tag auswertet, bekommt je nach Start ein anderes Ergebnis
- **Vorgehen für eigene Modelle mit wiederkehrenden Randbedingungen:** so viele Tage rechnen, bis sich der Verlauf wiederholt, und erst den letzten Tag auswerten
- **Das gilt für diese Wand:** Ein dickeres oder besser gedämmtes Bauteil braucht länger

</div>
