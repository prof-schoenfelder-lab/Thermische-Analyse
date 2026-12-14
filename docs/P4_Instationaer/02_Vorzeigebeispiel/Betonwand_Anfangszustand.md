---
title: "Beispiel: Start aus einer stationären Nacht"
icon: material/help-box
---

# Beispiel: Start aus einer stationären Nacht

Im [Beispiel zum Tagesverlauf](Betonwand_Tagesverlauf.md) hatte die Wand am
Morgen überall 20 °C. Nach einer kühlen Nacht ist sie außen kälter als innen.
Hier kommt der Anfangszustand deshalb aus einer stationären Rechnung der Nacht
(Weg 2 aus der [Theorie](../Anfangszustand.md#so-gibt-man-den-anfangszustand-in-ansys-vor)).

## Gegeben

<figure style="text-align:center;">
  <img src="../../images/p4_betonwand_nacht.excalidraw.png" alt="Betonwand 300 mm am Ende der Nacht, stationär: innen Raumluft 20 °C mit α = 8 W/(m²·K), außen Außenluft 12 °C mit α = 30 W/(m²·K), keine Sonne" class="no-lightbox">
</figure>

- **Nacht:** stationär mit den Werten im Bild
- **Tag:** derselbe Tagesverlauf über 24 h wie im [Beispiel davor](Betonwand_Tagesverlauf.md#gegeben), Netz wie bisher, Zeitschritt 60 s

## 1 · Die Nacht stationär rechnen

!!! danger "Neu: stationäre Rechnung als Start"
    1. Im Projektmenü eine `Steady-State Thermal` anlegen, mit demselben Material und derselben Geometrie wie bisher
    2. Netz wie im [ersten Beispiel](Betonwand.md#1-modell-aufbauen), Konvektion innen **8** W/(m²·°C) mit **20** °C, Konvektion außen **30** W/(m²·°C) mit **12** °C, keine Wärmestromdichte
    3. Lösen und die Temperatur der beiden Kanten ablesen

### Temperatur der Innenoberfläche am Ende der Nacht in °C

<div class="numeric-question" data-answer="18.26" data-tolerance="0.05" data-points="5" data-attempts="5" data-hints="Steady-State Thermal, Ergebnis Temperature auf der Innenkante; Konvektion außen mit 12 °C, keine Sonne?">
</div>

## 2 · Den Tag instationär anschließen

!!! danger "Neu: Lösung an die instationäre Rechnung übergeben"
    1. Im Projektmenü `Rechtsklick Solution` der stationären Analyse `→ Transfer Data To New → Transient Thermal`
    2. Das **Setup** der neuen Analyse öffnen: Im Strukturbaum steht die `Transient Thermal` unter der `Steady-State Thermal`
    3. `Initial Temperature` anklicken: Dort steht jetzt `Non-Uniform Temperature` mit der stationären Analyse als Quelle
    4. Randbedingungen und `Analysis Settings` wie im Beispiel zum Tagesverlauf: beide Tabellen, **Step End Time** **86400** s, **Time Step** **60** s

<!-- Sollwerte aus tools/sollwerte/p4_wand.py, Funktion stufen_2_und_3: stationäre Nacht innen 18,261, außen 12,464 °C; danach Tagesverlauf (Netz 5 mm, Δt 60 s): außen 6 h 36,475, 12 h 16,095, 24 h 12,895 °C; innen 6 h 18,399, 12 h 19,834, 18 h 20,202, 24 h 19,543 °C; innen max 20,316 °C bei 15,75 h. ANSYS 08.12.2026: stationäre Nacht 18,261 und 12,464 °C bestätigt; ANSYS 14.12.2026 (Lauf 3, verknüpfte Analysen, Initial Temperature Non-Uniform Temperature, 60 Elemente): alle sieben Werte der instationären Rechnung auf drei Nachkommastellen bestätigt, Maxima außen 36,628 und innen 20,316 °C -->

### Temperatur der Außenoberfläche nach 6 h (21 600 s) in °C

<div class="numeric-question" data-answer="36.48" data-tolerance="0.1" data-points="5" data-attempts="5" data-hints="Zeile 21600 s der instationären Analyse; Initial Temperature auf Non-Uniform Temperature?; beide Tabellen eingetragen?">
</div>

### Temperatur der Innenoberfläche nach 6 h in °C

<div class="numeric-question" data-answer="18.40" data-tolerance="0.05" data-points="5" data-attempts="5" data-hints="Ergebnis Temperature auf der Innenkante der instationären Analyse, Zeile 21600 s">
</div>

### Temperatur der Innenoberfläche nach 24 h (86 400 s) in °C

<div class="numeric-question" data-answer="19.54" data-tolerance="0.05" data-points="5" data-attempts="5" data-hints="Letzte Zeile in Tabular Data">
</div>

<div class="solution-images" markdown="1">

### Lösung

| | Start überall 20 °C | Start aus der Nacht |
|---|---|---|
| Start innen / außen | 20,0 / 20,0 °C | **18,3** / 12,5 °C |
| außen nach 6 h | 37,1 °C | **36,5 °C** |
| innen nach 6 h | 20,0 °C | **18,4 °C** |
| innen nach 24 h | 19,9 °C | **19,5 °C** |

- **Außen** macht der Start am Mittag nur 0,7 K aus
- **Innen** sind es 1,6 K: Mit dem Start aus der Nacht bleibt die Innenseite bis in den Abend unter 20 °C und nimmt dem Raum Wärme weg, mit dem einheitlichen Start gibt sie schon ab dem Nachmittag Wärme ab
- **Auch dieser Start ist eine Näherung:** Am Ende der gerechneten Nacht ist die Wand innen 19,5 °C warm, nicht 18,3 °C wie am Start. Die echte Wand war am Morgen nicht stationär

</div>

Weiter mit [Übung 3](../03_Selbsttests/Uebung-3.md).
