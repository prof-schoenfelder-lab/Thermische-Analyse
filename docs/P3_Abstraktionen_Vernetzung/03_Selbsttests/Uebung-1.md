---
title: "Übung 1: Vor- und Rücklauf im Erdreich"
---

# Übung 1: Vor- und Rücklauf im Erdreich

Fernwärme fließt im Kreis: Im **Vorlauf** kommt das heiße Wasser zu den Häusern,
im **Rücklauf** fließt es abgekühlt zurück zum Heizwerk. Beide Rohre liegen
nebeneinander im selben Graben. Wie viel Wärme verliert das Rohrpaar, und darf
man es als Halbmodell rechnen?


## Gegeben

<figure style="text-align:center;">
  <img src="../../images/p3_vor_ruecklauf.excalidraw.png" alt="Bodenblock 6000 mm mal 3000 mm mit zwei Rohren 900 mm unter der Oberfläche, rechts vergrößert Vorlauf 80 °C und Rücklauf 50 °C mit 300 mm Achsabstand" class="no-lightbox">
</figure>

- **Eben (2D)** wie im [Beispiel eben](../02_Vorzeigebeispiel/Fernwaermerohr_2D.md), mit den [drei Schritten für 2D](../01_Grundlagen/Abstraktionen.md#2d-in-ansys-drei-schritte): Skizze in der x-y-Ebene, Analysis Type 2D, Plane Stress mit **Thickness 1000 mm**. Das Ergebnis gilt je Meter
- **Netz** global 50 mm

## Hinweise

??? tip "Hilfe: Geometrie erstellen"
    ![Skizze in SpaceClaim in der x-y-Ebene: Rechteck 6000 × 3000 vom Mittelpunkt am Ursprung, Hilfslinie 900 mm von der Mitte der Oberkante nach unten, von dort je 150 mm nach links und rechts zu den Rohrachsen mit je zwei Kreisen; im Ausschnitt um die Rohre die Hilfslinien löschen, die Kreise in der Mitte entfernen und beide Kreisringe mit Cut und Paste zur eigenen Fläche machen](../../images/p3_u1_geometrie.excalidraw.png){ .no-lightbox .off-glb }

    1. `Rectangle` mit Option: **vom Mittelpunkt** (`Define rectangle from center`) am Ursprung ansetzen: **6000 × 3000** mm
    2. Mit `Line` von der Mitte der Oberkante eine Hilfslinie **900 mm** nach unten: Ihr Ende liegt in der Mitte zwischen den Rohren
    3. Von dort je eine Hilfslinie **150 mm** nach links und nach rechts, an ihren Enden je zwei Kreise Ø **193,6** und Ø **114,3** mm
    4. Alle Hilfslinien löschen, dann `End Sketch Editing`
    5. Beide Kreise in der Mitte mit `Strg` anklicken, `Rechtsklick → Delete`
    6. Beide Kreisringe mit `Strg` anklicken, `Rechtsklick → Cut`, ins Leere `Rechtsklick → Paste`: eigene Fläche wie im Beispiel eben
    7. `Design1` anklicken, bei **Share Topology** `Share`

<!-- ANSYS 2025 R2 (Felix, 01.12.2026, Geometrie nach der neuen Hilfe): Vorlauf 18,553 W, Rücklauf 9,4558 W je Meter (Betrag), zusammen 28,01 W/m; eigener Löser (tools/sollwerte/p3_vor_ruecklauf.py, Mantelrohre 100 mm Abstand, Achsabstand 300 mm) 18,55 und 9,45 W/m -->

## Gesucht

Am Vorlauf und am Rücklauf geht die Wärme ins Modell, ANSYS zeigt die Reaktion dort positiv.

### a) Vorlauf: Wärmeverlust in W/m

<div class="numeric-question" data-answer="18.55" data-tolerance="0.4" data-points="5" data-attempts="5" data-hints="Reaction Probe der Temperatur am Vorlauf ablesen; Dicke 1000 mm bei allen drei Flächen?; Vorlauf links mit 80 °C, Rücklauf rechts mit 50 °C, Oberfläche 10 °C?">
</div>

### a) Rücklauf: Wärmeverlust in W/m

<div class="numeric-question" data-answer="9.46" data-tolerance="0.25" data-points="5" data-attempts="5" data-hints="Reaction Probe der Temperatur am Rücklauf ablesen; 50 °C an der Innenkante des rechten Rohrs?">
</div>

### Darf man das Rohrpaar als Halbmodell rechnen, mit der Symmetrielinie in der Mitte zwischen den Rohren?

<div class="multiple-choice-question" data-correct="B" data-points="5" data-attempts="1">
  <div class="mc-options">
    <div class="mc-option" data-value="A">
      <input type="radio" id="p3u1a" name="p3u1">
      <label for="p3u1a">Ja, Geometrie und Material sind spiegelbildlich</label>
    </div>
    <div class="mc-option" data-value="B">
      <input type="radio" id="p3u1b" name="p3u1">
      <label for="p3u1b">Nein, die beiden Rohre haben verschiedene Temperaturen</label>
    </div>
    <div class="mc-option" data-value="C">
      <input type="radio" id="p3u1c" name="p3u1">
      <label for="p3u1c">Ja, wenn man den Wärmeverlust des Halbmodells danach verdoppelt</label>
    </div>
  </div>
</div>

### b) Um wie viel Prozent verliert das Rohrpaar weniger als die beiden Rohre allein?

<figure style="text-align:center;">
  <img src="../../images/p3_u1_vergleich.excalidraw.png" alt="Links dieselben zwei Rohre jedes allein im Erdreich, weit auseinander: Vorlauf 80 °C verliert 19,5 W/m, Rücklauf 50 °C 11,1 W/m, zusammen 30,6 W/m; rechts beide nebeneinander als Rohrpaar wie in a), zusammen die Summe aus a)" class="no-lightbox">
</figure>

- **Jedes Rohr allein:** Der Vorlauf verliert 19,5 W/m wie im Beispiel eben. Der Rücklauf verliert weniger, weil der Verlust mit der Differenz zur Oberflächentemperatur 10 °C wächst: 19,5 W/m · 40 K / 70 K = 11,1 W/m. Zusammen 30,6 W/m
- **Als Rohrpaar:** Vorlauf und Rücklauf aus a) zusammen

<div class="numeric-question" data-answer="8.5" data-tolerance="0.4" data-points="5" data-attempts="5" data-hints="Rohrpaar: Vorlauf plus Rücklauf aus a); (30,6 W/m − Rohrpaar) / 30,6 W/m · 100 %">
</div>

<div class="solution-images" markdown="1">

### Lösung

- a) Vorlauf **18,6 W/m**, Rücklauf **9,5 W/m**, zusammen 28,0 W/m. Eine Handrechnung für Rohrpaare nach EN 13941 ergibt 28,5 W/m
- **Kein Halbmodell:** Symmetrie verlangt spiegelbildliche Geometrie, Material **und** Randbedingungen. Hier hat das rechte Rohr 50 statt 80 °C
- Ein Halbmodell mit dem Vorlauf würde zwei Vorläufe nebeneinander rechnen: 2 · 17,8 = 35,6 W/m, 27 % zu viel
- b) Allein verlieren beide Rohre zusammen 19,5 + 11,1 = 30,6 W/m, als Paar 28,0 W/m: **8,5 % weniger**. Jedes Rohr wärmt das Erdreich um das andere an. Der Vorlauf verliert 18,6 statt 19,5 W/m, der Rücklauf 9,5 statt 11,1 W/m

[In Wandschnitt 2D nachrechnen](../../werkzeuge/wandschnitt.md#vorlage=vor-ruecklauf){ target=_blank }

</div>
