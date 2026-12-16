---
title: "Beispiel: Zeitschritt und Netz an der Betonwand"
icon: material/help-box
---

# Beispiel: Zeitschritt und Netz an der Betonwand

Dieselbe Wand wie im [ersten Beispiel](Betonwand.md). Dort waren Netz 5 mm und
Zeitschritt 20 s vorgegeben. Hier zeigt sich, was passiert, wenn beide nicht
zusammenpassen, und woher das Netz 5 mm kommt.

## 1 · Kleinster Zeitschritt von Hand

Zuerst ohne ANSYS: Die Temperaturleitfähigkeit des Betons ist

$$
a = \frac{\lambda}{\rho\, c} = \frac{0{,}72}{2300 \cdot 780}\ \mathrm{\tfrac{m^2}{s}} = 4{,}01 \cdot 10^{-7}\ \mathrm{\tfrac{m^2}{s}}
$$

mit $\lambda$: Wärmeleitfähigkeit, $\rho$: Dichte, $c$: spezifische Wärmekapazität.

### Kleinster Zeitschritt für ein Netz mit 15 mm in s

<div class="numeric-question" data-answer="140" data-tolerance="2" data-points="5" data-attempts="5" data-hints="Δt_min = Δx² / (4 a); Δx in m einsetzen: 0,015 m">
</div>

## 2 · Unterschwingen in ANSYS zeigen

Jetzt absichtlich falsch: grobes Netz und sehr kleine Zeitschritte, nur für die erste Minute.

!!! danger "Neu: Analyse kopieren und drei Werte ändern"
    1. Im Projektmenü die Analyse aus dem ersten Beispiel duplizieren (`Rechtsklick` auf die Kopfzeile → `Duplicate`)
    2. In der Kopie: im `Sizing` der langen Kanten **Element Size** **15 mm** (0,015 m), also 20 Elemente über die Wanddicke
    3. `Analysis Settings`: **Step End Time** **60** s, **Time Step** **0,6** s. Das ist der Zeitschritt, mit dem ANSYS bei 60 s Endzeit von selbst beginnen würde
    4. Ergebnis `Temperature` für den ganzen Körper einfügen und lösen
    5. Ergebnis anklicken, im `Detailfenster` unter **Minimum Value Over Time** bei **Minimum** ablesen: der kleinste Wert über alle Zeitschritte

<!-- Sollwert aus tools/sollwerte/p4_wand.py: Netz 15 mm, Δt 0,6 s, 60 s: kleinste Temperatur aller Zeitschritte 19,8833 °C (bei 6 s 19,8928 °C im äußersten Element, Mittelknoten bei x = 292,5 mm); mit diagonaler Wärmekapazitätsmatrix wären es 19,9696 °C. ANSYS (Journal tools/ansys/p4, Felix 04.12.2026, SANSYS3): kleinste Temperatur 19,883 °C bei 9 s, außen 21,091 °C nach 6 s und 24,584 °C nach 60 s, wie der eigene Löser -->

### Kleinste Temperatur im Modell in den ersten 60 s in °C

<div class="numeric-question" data-answer="19.883" data-tolerance="0.005" data-points="5" data-attempts="5" data-hints="Detailfenster, Minimum Value Over Time, Zeile Minimum; nicht der Wert bei Display Time Last; Ergebnis Temperature auf dem ganzen Körper, nicht nur auf einer Kante; Netz 15 mm und Time Step 0,6 s?">
</div>

## 3 · Netz passend zum Zeitschritt wählen

Für 4 h Sonne soll der Zeitschritt 20 s betragen.

### Größte Elementgröße für den Zeitschritt 20 s in mm

<div class="numeric-question" data-answer="5.67" data-tolerance="0.05" data-points="5" data-attempts="5" data-hints="Δx_max = √(4 a Δt); Ergebnis von m in mm umrechnen">
</div>

### Zum Nachdenken: Die Rechnung zeigt Unterschwingen. Was hilft?

<div class="multiple-choice-question" data-correct="C" data-points="5" data-attempts="1">
  <div class="mc-options">
    <div class="mc-option" data-value="A">
      <input type="radio" id="p4usa" name="p4us">
      <label for="p4usa">Den Zeitschritt weiter verkleinern, dann wird die Rechnung genauer</label>
    </div>
    <div class="mc-option" data-value="B">
      <input type="radio" id="p4usb" name="p4us">
      <label for="p4usb">Das Netz vergröbern, dann rechnet ANSYS stabiler</label>
    </div>
    <div class="mc-option" data-value="C">
      <input type="radio" id="p4usc" name="p4us">
      <label for="p4usc">Das Netz an der beheizten Fläche verfeinern oder den Zeitschritt vergrößern</label>
    </div>
  </div>
</div>

<div class="solution-images" markdown="1">

### Lösung

- **Netz 15 mm:** $\Delta t_\mathrm{min} = 0{,}015^2 / (4 \cdot 4{,}01 \cdot 10^{-7})\ \mathrm{s} =$ **140 s**. Der Zeitschritt 0,6 s ist mehr als 200-mal kleiner
- **Unterschwingen:** Die kleinste Temperatur fällt auf **19,883 °C** (nach 9 s), obwohl die Wand nur erwärmt wird. Der Fehler sitzt im äußersten Element, direkt hinter der beheizten Fläche
- **Zeitschritt 20 s:** $\Delta x_\mathrm{max} = \sqrt{4 \cdot 4{,}01 \cdot 10^{-7} \cdot 20}\ \mathrm{m} =$ **5,67 mm**. Das nächste glatte Maß darunter ist 5 mm: So kommen die Werte aus dem ersten Beispiel zustande. Dort bleibt die kleinste Temperatur bei 20 °C
- **Was hilft:** feineres Netz oder größerer Zeitschritt. Ein kleinerer Zeitschritt allein macht es schlimmer
- **Reicht 5 mm mit 20 s?** Mit halbem Netz (2,5 mm) und passendem Zeitschritt (5 s) ändert sich die Außentemperatur nach 10 min um 0,04 K, nach 4 h um 0,001 K. Die Rechnung ist fein genug

</div>

Weiter mit [Übung 1](../03_Selbsttests/Uebung-1.md).
