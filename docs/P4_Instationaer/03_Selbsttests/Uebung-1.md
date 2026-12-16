---
title: "Übung 1: Fußbodenheizung heizt auf"
---

# Übung 1: Fußbodenheizung heizt auf

Die Fußbodenheizung aus [Praktikum 1, Übung 3](../../P1_Einfuehrung/03_Selbsttests/Uebung-3.md)
war aus, der Estrich hat überall 20 °C. Jetzt strömt Wasser mit 35 °C durch
die Rohre. Wie lange dauert es, bis der Boden warm ist?

## Gegeben

<figure style="text-align:center;">
  <img src="../../images/p4_fussbodenheizung.excalidraw.png" alt="Halbmodell der Fußbodenheizung: Zementestrich 75 mm breit und 65 mm hoch mit ρ = 2000 kg/m³, λ = 1,4 W/(m·K), c = 1000 J/(kg·K), Start überall 20 °C; halbes Rohr Ø 16 mm auf der linken Symmetrielinie, Mitte 20 mm über der Dämmung, Wasser 35 °C mit α = 1000 W/(m²·K); oben Raumluft 20 °C mit α = 10,8 W/(m²·K); links und rechts Symmetrie, unten Dämmung, alle drei adiabat; Punkt A an der Oberfläche über dem Rohr, Punkt B an der Oberfläche zwischen den Rohren" class="no-lightbox">
</figure>

1. **Material** <span class="ort-label">Engineering Data</span> Zementestrich mit ρ = 2000 kg/m³, λ = 1,4 W/(m·K), c = 1000 J/(kg·K)
2. **Geometrie** <span class="ort-label">Geometry</span> eben (2D) mit Symmetrie, halbes Rohr und halber Rohrabstand. Estrich 75 × 65 mm, Rohr Ø 16 mm, Mitte 20 mm über der Dämmung
3. **Netz** <span class="ort-label">Mesh</span> global 2 mm (in Mechanical 0,002 m)
4. **Startbedingung** <span class="ort-label">Initial Temperature</span> überall 20 °C
5. **Zeit** <span class="ort-label">Analysis Settings</span>
    - `Step End Time` (Dauer): 4 h (14 400 s)
    - `Auto Time Stepping`: Off (fester Zeitschritt)
    - `Time Step` (Zeitschritt): **30 s**
6. **Randbedingungen** <span class="ort-label">Transient Thermal</span>
    - Rohr: Wasser 35 °C, α = 1000 W/(m²·K)
    - oben: Raumluft 20 °C, α = 10,8 W/(m²·K)
    - links und rechts (Symmetrie) und unten (Dämmung): adiabat

Zum Vergleich der stationäre Zustand aus Praktikum 1: A **29,87 °C**, B **28,78 °C**.

## Hinweise

??? tip "Hilfe: Temperatur an einem Punkt über die Zeit"
    - `Rechtsklick Solution → Insert → Thermal → Temperature`
    - Auswahlfilter `Vertex`, den Eckpunkt A anklicken, im `Detailfenster` bei **Geometry** `Apply`
    - Genauso für B
    - Nach dem Lösen zeigt **Graph** den Verlauf. Werte zu einer bestimmten Zeit über **Display Time** wie im [ersten Beispiel](../02_Vorzeigebeispiel/Betonwand.md#2-zeitverlauf-auswerten)

<!-- Sollwerte aus tools/sollwerte/p4_fussbodenheizung.py (quadratische Dreiecke, Netz 2 mm, Δt 30 s): A 3600 s 27,444, 7200 s 29,067, 14400 s 29,778 °C; B 3600 s 24,849, 7200 s 27,476 °C; stationär A 29,865, B 28,774 °C. Mit Netz 1 mm weichen die Werte höchstens 0,008 K ab, mit Δt 10 s höchstens 0,02 K. Δt_min bei 2 mm: 1,43 s. ANSYS (Journal tools/ansys/p4, Felix 04.12.2026, SANSYS3): A 27,455 / 29,076 / 29,784 °C nach 1 / 2 / 4 h, B 24,857 / 27,484 °C nach 1 / 2 h (3854 Knoten, 1237 Elemente), 0,006 bis 0,011 K über dem eigenen Löser. Mit Axisymmetric statt eben (data-erkannt): eigener Löser A 22,852 / 24,113 °C nach 1 / 2 h, B 21,592 °C nach 1 h; ANSYS (Felix 16.12.2026) A 22,865 °C nach 1 h -->

## Gesucht

### a) Temperatur in A (über dem Rohr) nach 1 h in °C

<div class="numeric-question" data-answer="27.44" data-tolerance="0.1" data-erkannt="22.86;0.1;Der Wert passt zu 2D Behavior Axisymmetric. Damit dreht ANSYS den Querschnitt um die linke Kante, und aus dem Rohr wird eine Kugel; In Mechanical bei Geometry 2D Behavior auf Plane Stress stellen und neu lösen" data-points="5" data-attempts="5" data-hints="Display Time 3600 s; Initial Temperature Value 20 °C?; Konvektion im Rohr 1000 W/(m²·°C) mit 35 °C auf dem Halbkreis?; Dichte 2000 kg/m³ und Wärmekapazität 1000 J/(kg·K)?; Time Step 30 s?">
</div>

### b) Temperatur in A nach 2 h in °C

<div class="numeric-question" data-answer="29.07" data-tolerance="0.1" data-erkannt="24.12;0.1;Der Wert passt zu 2D Behavior Axisymmetric. Damit dreht ANSYS den Querschnitt um die linke Kante, und aus dem Rohr wird eine Kugel; In Mechanical bei Geometry 2D Behavior auf Plane Stress stellen und neu lösen" data-points="5" data-attempts="5" data-hints="Display Time 7200 s">
</div>

### c) Temperatur in B (zwischen den Rohren) nach 1 h in °C

<div class="numeric-question" data-answer="24.85" data-tolerance="0.1" data-erkannt="21.60;0.1;Der Wert passt zu 2D Behavior Axisymmetric. Damit dreht ANSYS den Querschnitt um die linke Kante, und aus dem Rohr wird eine Kugel; In Mechanical bei Geometry 2D Behavior auf Plane Stress stellen und neu lösen" data-points="5" data-attempts="5" data-hints="Ergebnis Temperature am Eckpunkt B, Display Time 3600 s; Symmetrielinien links und rechts ohne Randbedingung?">
</div>

### d) Ist der Zeitschritt 30 s für das Netz 2 mm zu klein?

<div class="multiple-choice-question" data-correct="B" data-points="5" data-attempts="1">
  <div class="mc-options">
    <div class="mc-option" data-value="A">
      <input type="radio" id="p4fba" name="p4fb">
      <label for="p4fba">Er ist zu groß: Für 2 mm sind höchstens 1,4 s erlaubt</label>
    </div>
    <div class="mc-option" data-value="B">
      <input type="radio" id="p4fbb" name="p4fb">
      <label for="p4fbb">Nein, der kleinste passende Zeitschritt ist 1,4 s, und 30 s liegen darüber</label>
    </div>
    <div class="mc-option" data-value="C">
      <input type="radio" id="p4fbc" name="p4fb">
      <label for="p4fbc">Das lässt sich ohne Rechnung in ANSYS nicht sagen</label>
    </div>
  </div>
</div>

<div class="solution-images" markdown="1">

### Lösung

- a) Nach 1 h **27,4 °C** über dem Rohr
- b) Nach 2 h **29,1 °C**: Der Grenzwert von 29 °C aus Praktikum 1 ist nach rund 2 h überschritten
- c) Nach 1 h **24,9 °C** zwischen den Rohren, 2,6 K weniger als über dem Rohr. Nach 2 h sind es 27,5 °C
- d) $a = 1{,}4 / (2000 \cdot 1000) = 7 \cdot 10^{-7}$ m²/s, $\Delta t_\mathrm{min} = 0{,}002^2 / (4 \cdot 7 \cdot 10^{-7})\ \mathrm{s} = 1{,}4$ s. Das ist die **untere** Grenze, 30 s liegen darüber
- **Sind 30 s auch fein genug?** Das beantwortet die Grenze nicht. Mit 10 s statt 30 s ändern sich die Temperaturen zu den gefragten Zeiten um höchstens 0,02 K, 30 s lösen den Verlauf also gut genug auf
- **Wie träge ist die Heizung?** Die Wärmeabgabe an den Raum erreicht nach 1 h 65 %, nach 2 h 89 % und nach 4 h 99 % des stationären Werts von 100 W/m². Eine Fußbodenheizung im Estrich braucht also Stunden, bis sie voll heizt

</div>
