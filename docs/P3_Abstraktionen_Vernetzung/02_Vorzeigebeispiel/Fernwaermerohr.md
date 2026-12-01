---
title: "Beispiel: Netzstudie am Fernwärmerohr"
icon: material/help-box
---

# Beispiel: Netzstudie am Fernwärmerohr

Ein Fernwärmerohr liegt im Erdreich. Wie fein muss das Netz sein, damit
Wärmeverlust und Wärmestromdichte stimmen?

## Gegeben

<figure style="text-align:center;">
  <img src="../../images/p3_fernwaermerohr.excalidraw.png" alt="Bodenblock 6 m mal 3 m mit dem Fernwärmerohr 0,9 m unter der Oberfläche, rechts das Rohr im Modell vergrößert" class="no-lightbox">
</figure>

- **3D-Stück** 1000 mm lang: Der Wärmestrom in W ist der Wärmeverlust je Meter Rohr

## Aufgabe

1. **Einmal:** das 3D-Stück aufbauen, die Randbedingungen setzen und lösen (Hilfen unten)
2. **Für jedes Netz im Checkpoint, vom groben zum feinen:** das Netz einstellen, neu lösen und zwei Ergebnisse ablesen und vergleichen:
    - **Wärmeverlust** in W/m: die Reaktion an der Temperatur 80 °C
    - **Wärmestromdichte innen** in W/m²: das Maximum an der Innenfläche der Dämmung
3. **Zum Schluss:** lokal 5 mm, dazu die Kanten längs in 5 Teilen. Diese beiden Werte fragen die Fragen unten ab

??? tip "Hilfe: Geometrie erstellen"
    ![Zwei Skizzen in SpaceClaim: Skizze 1 Erdreich mit dem Kreis Ø 193,6 um den Ursprung, einer Hilfslinie 600 mm nach unten und dem Rechteck 6000 × 3000 vom Mittelpunkt, die Fläche im Kreis wird gelöscht; Skizze 2 Dämmring mit beiden Kreisen, die Fläche im kleinen Kreis wird gelöscht, der Ring mit Pull und No merge gezogen](../../images/p3_3d_geometrie.excalidraw.png){ .no-lightbox .off-glb }

    1. `Rechtsklick Geometry → New SpaceClaim Geometry...`, dann Skizze 1 und Skizze 2 wie im Bild, beide in derselben Ebene
    2. Die Körper umbenennen in **Erdreich** und **Daemmung**, `Design1` anklicken, bei **Share Topology** `Share`

??? tip "Hilfe: Material, Randbedingungen und Ergebnisse"
    1. Material **Erdreich** mit **1** und **Daemmung** mit **0,027** W m⁻¹ C⁻¹ anlegen und den Körpern zuweisen
    2. Die **Innenfläche** der Dämmung mit **80** °C, die **Oberseite** des Erdreichs mit **10** °C. Alle anderen Flächen bleiben adiabat, auch die Stirnflächen: Längs fließt keine Wärme
    3. `Rechtsklick Solution (A6) → Insert → Probe → Reaction` an der Temperatur 80 °C
    4. Auswahlfilter `Face`, die **Innenfläche** der Dämmung anklicken, `Rechtsklick Solution (A6) → Insert → Thermal → Total Heat Flux`. Nach dem Lösen steht der größte Wert als **Maximum** im Detailfenster

## Netz einstellen

<div class="steps" markdown="1" data-anleitung="nein">

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Global: 200, 100, 50 mm</p>
    <ul>
      <li><code>Strukturbaum Mesh</code> anklicken, im <code>Detailfenster</code> bei <strong>Element Size</strong> 200 mm (0,2 m) eintragen</li>
      <li><code>Rechtsklick Solution (A6) → Solve</code>: Mechanical vernetzt neu und rechnet</li>
      <li>Für die nächsten Netze nur den Wert ändern: 100 mm (0,1 m), dann 50 mm (0,05 m)</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Lokal im Dämmring: 25, 10, 5 mm</p>
    <ul>
      <li>Global bleibt 50 mm</li>
      <li>Auswahlfilter <code>Body</code>, den Körper <strong>Daemmung</strong> anklicken, <code>Rechtsklick Mesh → Insert → Sizing</code></li>
      <li>Im <code>Detailfenster</code> bei <strong>Element Size</strong> 25 mm (0,025 m) eintragen und lösen, dann 10 mm und 5 mm</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Kanten längs: 5 Teile</p>
    <ul>
      <li>Lokal 5 mm bleibt</li>
      <li>Auswahlfilter <code>Edge</code>, die vier Kanten des Erdreichs in Längsrichtung (je 1000 mm) mit <code>Strg</code> anklicken, <code>Rechtsklick Mesh → Insert → Sizing</code></li>
      <li>Bei <strong>Type</strong> <code>Number of Divisions</code> wählen, 5 Teile, bei <strong>Behavior</strong> <code>Hard</code>, dann lösen</li>
    </ul>
  </div>

</div>

<!-- Checkpoint (Felix 01.12.: selbst rechnen, Ergebnis zur Kontrolle anzeigen, am Ende den letzten Wert abfragen): Werte aus Felix' Klicktest in ANSYS 2025 R2 (3D) eintragen, Δ jeweils zum Netz davor in Prozent; bis dahin stehen Auslassungspunkte -->
!!! check "Checkpoint: Diese Werte sollten herauskommen"
    Δ ist die Änderung zum Netz davor (siehe [Theorie](../Vernetzung.md#netzstudie-halbieren-bis-sich-nichts-mehr-andert)).

    | Netz | Wärmeverlust in W/m | Δ | Wärmestromdichte innen max. in W/m² | Δ |
    |---|---|---|---|---|
    | global 200 mm | … | | … | |
    | global 100 mm | … | … | … | … |
    | global 50 mm | … | … | … | … |
    | lokal 25 mm | … | … | … | … |
    | lokal 10 mm | … | … | … | … |
    | lokal 5 mm | … | … | … | … |

    Die Werte mit längs 5 Teilen fragen die Fragen unten ab.

## Gesucht

<!-- Sollwerte eigener 2D-Löser (Vollmodell, P2-Dreiecke bis 0,5 mm am Rohr): 19,46 W/m, Wärmestromdichte innen max. 54,6 W/m² (oben, Mittel 54,2, unten 53,7); nach dem Klicktest durch die ANSYS-Werte (3D, lokal 5 mm mit längs 5 Teilen) ersetzen. Lokal 5 mm im Klicktest auf Elementzahl und Rechenzeit prüfen -->
<!-- Klicktest Längs-Einteilung (Felix 30.11.): Edge Sizing, Number of Divisions 5, Behavior Hard auf den vier Längskanten des Erdreichs. Übernehmen beide Körper die 5 Lagen (Sweep)? Wie viele Lagen hat lokal 5 mm ohne Einteilung (Sweep oder Tetraeder)? Laut Hilfe 2025 R2 ist beim Sweepen von Körpern mit gemeinsamer Fläche Number of Divisions eine harte, Element Size eine weiche Vorgabe; klappt es nicht, Method → Sweep auf beiden Körpern mit Number of Divisions 5. Warnungen zum Seitenverhältnis (Elemente 5 × 200 mm)? Lösung und Bild in der Theorie danach mit den ANSYS-Lagen belegen -->

### Lokal 5 mm mit längs 5 Teilen: Wärmeverlust in W/m

<div class="numeric-question" data-answer="19.46" data-tolerance="0.2" data-points="5" data-attempts="5" data-hints="Reaction Probe an der Temperatur 80 °C ablesen; Stück 1000 mm lang, beide Körper gleich lang?; Nur Innenfläche 80 °C und Oberseite 10 °C, alle anderen Flächen ohne Randbedingung?">
</div>

### Lokal 5 mm mit längs 5 Teilen: Wärmestromdichte innen max. in W/m²

<div class="numeric-question" data-answer="54.6" data-tolerance="1.1" data-points="5" data-attempts="5" data-hints="Total Heat Flux nur auf der Innenfläche der Dämmung auswerten; Das Maximum im Detailfenster ablesen; Lokal 5 mm im Körper Daemmung, global 50 mm, die vier Längskanten mit 5 Teilen?">
</div>

### Welche Größe braucht das feinere Netz?

<div class="multiple-choice-question" data-correct="B" data-points="5" data-attempts="1">
  <div class="mc-options">
    <div class="mc-option" data-value="A">
      <input type="radio" id="p3nsa" name="p3ns">
      <label for="p3nsa">Der Wärmeverlust je Meter</label>
    </div>
    <div class="mc-option" data-value="B">
      <input type="radio" id="p3nsb" name="p3ns">
      <label for="p3nsb">Die größte Wärmestromdichte an der Innenfläche</label>
    </div>
    <div class="mc-option" data-value="C">
      <input type="radio" id="p3nsc" name="p3ns">
      <label for="p3nsc">Beide brauchen dasselbe Netz</label>
    </div>
  </div>
</div>

<div class="solution-images" markdown="1">

### Lösung

<!-- Nach dem Klicktest mit den ANSYS-Werten je Netz belegen -->
- **Wärmeverlust 19,5 W/m:** Er ändert sich schon im groben Netz kaum, denn er ist eine Summe über die ganze Innenfläche
- **Wärmestromdichte innen 54,6 W/m²:** Sie braucht die kleinen Elemente im Dämmring, wo sich die Temperatur am stärksten ändert. Lokal verfeinert reicht dafür ein Bruchteil der Elemente
- **Längs 5 Teile:** Beide Ergebnisse bleiben wie mit lokal 5 mm, das Netz hat aber nur noch 5 statt 200 Lagen (`Mesh → Statistics`). Längs ändert sich die Temperatur nicht, dort reichen wenige Elemente. Und reicht längs ein Element, kann man gleich in 2D rechnen: Teil 2
- **Kontrolle von Hand:** $\dot q = \dot Q' / (2\pi\,r_i) = 19{,}5 / (2\pi \cdot 0{,}05715) \approx 54\ \mathrm{W/m^2}$, gleichmäßig auf den Umfang verteilt. Oben, wo der Weg zur Oberfläche kürzer ist, liegt der Höchstwert etwas darüber
    - $\dot q$: Wärmestromdichte an der Innenfläche in W/m²
    - $\dot Q'$: Wärmeverlust je Meter Rohr in W/m
    - $r_i$: Innenradius der Dämmung in m

</div>

Weiter mit Teil 2: Dasselbe Rohr geht [in 2D](Fernwaermerohr/01-modell.md) mit
viel weniger Elementen.
