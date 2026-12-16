---
title: "Beispiel: Start aus einer stationären Nacht"
icon: material/help-box
---

# Beispiel: Start aus einer stationären Nacht

Im [Beispiel zum Tagesverlauf](Betonwand_Tagesverlauf.md) hatte die Wand am
Morgen überall 20 °C. Nach einer kühlen Nacht ist sie außen kälter als innen.
Eine zweite naheliegende Annahme: Die Nacht war lang genug, dass die Wand
stationär ist. Hier kommt der Anfangszustand deshalb aus einer stationären
Rechnung der Nacht (Weg 2 aus der [Theorie](../Anfangszustand.md#so-gibt-man-den-anfangszustand-in-ansys-vor)).
Welche der beiden Annahmen näher an der Wirklichkeit liegt, zeigt die Lösung.

## Gegeben

<figure style="text-align:center;">
  <img src="../../images/p4_betonwand_nacht.excalidraw.png" alt="Betonwand 300 mm am Ende der Nacht, stationär: innen Raumluft 20 °C mit α = 8 W/(m²·K), außen Außenluft 12 °C mit α = 30 W/(m²·K), keine Sonne" class="no-lightbox">
</figure>

1. **Material** <span class="ort-label">Engineering Data</span> Beton wie im [ersten Beispiel](Betonwand.md#gegeben)
2. **Geometrie** <span class="ort-label">Geometry</span> wie im ersten Beispiel, Streifen 300 × 50 mm
3. **Netz** <span class="ort-label">Mesh</span> wie bisher, 5 mm in Richtung des Wärmestroms, ein Element über die Höhe
4. **Startbedingung** <span class="ort-label">Initial Temperature</span> das Ergebnis der stationären Rechnung der Nacht
5. **Zeit** <span class="ort-label">Analysis Settings</span>
    - `Step End Time` (Dauer): 24 h (86 400 s)
    - `Auto Time Stepping`: Off (fester Zeitschritt)
    - `Time Step` (Zeitschritt): 60 s
6. **Randbedingungen** <span class="ort-label">Steady-State Thermal und Transient Thermal</span>
    - Nacht (stationäre Rechnung): innen Raumluft 20 °C, α = 8 W/(m²·K); außen Außenluft 12 °C, α = 30 W/(m²·K), keine Sonne
    - Tag (instationäre Rechnung): derselbe Tagesverlauf wie im [Beispiel davor](Betonwand_Tagesverlauf.md#gegeben)

## 1 · Die Nacht stationär rechnen

!!! danger "Neu: stationäre Rechnung als Start"
    1. Im Projektmenü `Steady-State Thermal` aus der Toolbox auf die Zelle **Model** der Analyse aus dem [Beispiel zum Tagesverlauf](Betonwand_Tagesverlauf.md) ziehen: Material, Geometrie und Netz werden geteilt
    2. Das **Setup** der neuen Analyse öffnen und dort die Randbedingungen neu anlegen: Konvektion innen **8** W/(m²·°C) mit **20** °C, Konvektion außen **30** W/(m²·°C) mit **12** °C, keine Wärmestromdichte
    3. Lösen und die Temperatur der beiden Kanten ablesen

### Temperatur der Innenoberfläche in der stationären Nacht in °C

Zum Vergleich: Im Beispiel zum Tagesverlauf startete die Wand überall mit **20 °C**.

<div class="numeric-question" data-answer="18.26" data-tolerance="0.05" data-points="5" data-attempts="5" data-hints="Steady-State Thermal, Ergebnis Temperature auf der Innenkante; Konvektion außen mit 12 °C, keine Sonne?">
</div>

## 2 · Den Tag instationär anschließen

!!! danger "Neu: Lösung an die instationäre Rechnung übergeben"
    1. Im Projektmenü `Transient Thermal` aus der Toolbox auf die Zelle **Solution** der stationären Analyse ziehen
    2. Das **Setup** der neuen Analyse öffnen: Im Strukturbaum steht die `Transient Thermal` unter der `Steady-State Thermal`
    3. `Initial Temperature` anklicken: Dort steht jetzt `Non-Uniform Temperature` mit der stationären Analyse als Quelle
    4. In der neuen `Transient Thermal` alles neu anlegen wie im Beispiel zum Tagesverlauf, denn aus der stationären Analyse kommt nur die Anfangstemperatur: Konvektion innen, Konvektion außen und Wärmestromdichte mit den beiden Tabellen, `Analysis Settings` mit **Step End Time** **86400** s, **Auto Time Stepping** `Off`, **Time Step** **60** s, dazu die Temperatur-Ergebnisse für Außen- und Innenkante

<!-- Sollwerte aus tools/sollwerte/p4_wand.py, Funktion stufen_2_und_3: stationäre Nacht innen 18,261, außen 12,464 °C; danach Tagesverlauf (Netz 5 mm, Δt 60 s): außen 6 h 36,475, 12 h 16,095, 24 h 12,895 °C; innen 6 h 18,399, 12 h 19,834, 18 h 20,202, 24 h 19,543 °C; innen max 20,316 °C bei 15,75 h. ANSYS 08.12.2026: stationäre Nacht 18,261 und 12,464 °C bestätigt; ANSYS 14.12.2026 (Lauf 3, verknüpfte Analysen, Initial Temperature Non-Uniform Temperature, 60 Elemente): alle sieben Werte der instationären Rechnung auf drei Nachkommastellen bestätigt, Maxima außen 36,628 und innen 20,316 °C -->

### Temperatur der Außenoberfläche nach 6 h (21 600 s) in °C

Zum Vergleich: Mit Start überall 20 °C waren es **37,1 °C**.

<div class="numeric-question" data-answer="36.48" data-tolerance="0.1" data-points="5" data-attempts="5" data-hints="Display Time 21600 s in der instationären Analyse; Initial Temperature auf Non-Uniform Temperature?; beide Tabellen eingetragen?">
</div>

### Temperatur der Innenoberfläche nach 6 h in °C

Zum Vergleich: Mit Start überall 20 °C waren es **20,0 °C**.

<div class="numeric-question" data-answer="18.40" data-tolerance="0.05" data-points="5" data-attempts="5" data-hints="Ergebnis Temperature auf der Innenkante der instationären Analyse, Display Time 21600 s">
</div>

### Temperatur der Innenoberfläche nach 24 h (86 400 s) in °C

Zum Vergleich: Mit Start überall 20 °C waren es **19,9 °C**.

<div class="numeric-question" data-answer="19.54" data-tolerance="0.05" data-points="5" data-attempts="5" data-hints="Display Time Last (Ende der Rechnung)">
</div>

<div class="solution-images" markdown="1">

### Lösung

| | Start überall 20 °C | Start aus der Nacht | dritter Tag in Folge |
|---|---|---|---|
| Morgen innen / außen | 20,0 / 20,0 °C | **18,3** / 12,5 °C | 19,7 / 13,0 °C |
| außen nach 6 h | 37,1 °C | **36,5 °C** | 36,8 °C |
| innen nach 6 h | 20,0 °C | **18,4 °C** | 19,3 °C |
| innen nach 24 h | 19,9 °C | **19,5 °C** | 19,7 °C |

Die letzte Spalte ist der dritte Tag aus [Übung 3](../03_Selbsttests/Uebung-3.md) (Rechnung mit Start 20 °C): So verhält sich die Wand, wenn sich der Tagesverlauf wiederholt.

- **Außen** macht der Start am Mittag nur 0,7 K aus
- **Innen** sind es 1,6 K: Mit dem Start aus der Nacht bleibt die Innenseite bis in den Abend unter 20 °C und nimmt dem Raum Wärme weg, mit dem einheitlichen Start gibt sie schon ab dem Nachmittag Wärme ab
- **Keiner der beiden Starts ist richtig:** Gegen den dritten Tag in Folge trifft der Start aus der Nacht außen besser (am Morgen 12,5 °C, am dritten Tag 13,0 °C), innen aber schlechter (nach 6 h 18,4 °C, am dritten Tag 19,3 °C; der Start mit 20 °C liegt mit 20,0 °C näher)
- **Warum:** Die Nacht dauert nur 12 h. In dieser Zeit wird die Wand nicht stationär, innen steckt noch die Wärme des Vortags. Nach 24 h ist die Wand innen 19,5 °C warm, nicht 18,3 °C wie am Start

</div>

Weiter mit [Übung 3](../03_Selbsttests/Uebung-3.md).
