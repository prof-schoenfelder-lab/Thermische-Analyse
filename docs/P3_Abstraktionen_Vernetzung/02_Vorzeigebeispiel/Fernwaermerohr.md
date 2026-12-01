---
title: "Beispiel: Netzstudie am Fernwärmerohr"
icon: material/help-box
---

# Beispiel: Netzstudie am Fernwärmerohr

Ein Fernwärmerohr liegt im Erdreich. Wie fein muss das Netz sein, damit
Wärmeverlust und Wärmestromdichte stimmen? Gerechnet wird Schritt für Schritt:
erst das Modell, dann drei Arten zu verfeinern, nach jeder die Kontrolle.

## Gegeben

<figure style="text-align:center;">
  <img src="../../images/p3_fernwaermerohr.excalidraw.png" alt="Bodenblock 6 m mal 3 m mit dem Fernwärmerohr 0,9 m unter der Oberfläche, rechts das Rohr im Modell vergrößert" class="no-lightbox">
</figure>

- **3D-Stück** 1000 mm lang: Der Wärmestrom in W ist der Wärmeverlust je Meter Rohr
- **Ergebnisse** je Netz, beide an der **Innenfläche der Dämmung** (Temperatur 80 °C):
    - **Wärmeverlust** in W: Betrag der Reaktion an dieser Temperatur (Reaction Probe)
    - **Wärmestromdichte** in W/m²: das Maximum auf dieser Fläche (Total Heat Flux)

## 1 · Modell aufbauen

Das 3D-Stück einmal aufbauen, die Randbedingungen setzen und lösen.

??? tip "Hilfe: Geometrie erstellen"
    ![Skizze in SpaceClaim: Rechteck 6000 × 3000 vom Mittelpunkt, Ursprung in seiner Mitte, Linie 900 mm von der Oberkante nach unten, an ihrem Ende zwei Kreise; im Ausschnitt um das Rohr der Kreisring noch einmal gezeichnet und der Kreis in der Mitte entfernt; zum Schluss Dämmung und Erdreich mit Pull und No merge ziehen](../../images/p3_3d_geometrie.excalidraw.png){ .no-lightbox .off-glb }

    1. `Rechtsklick Geometry → New SpaceClaim Geometry...`
    2. `Rectangle` mit Option: **vom Mittelpunkt** (`Define rectangle from center`) am Ursprung ansetzen: **6000 × 3000** mm
    3. Mit `Line` von der Mitte der Oberkante **900 mm** nach unten: Das Ende ist die Rohrachse
    4. Dort zwei Kreise, Ø **193,6** und Ø **114,3** mm, dann `End Sketch Editing`
    5. Den Kreisring noch einmal zeichnen, sonst fehlt er, und den Kreis in der Mitte entfernen
    6. Dämmung und Erdreich mit `Pull` **1000 mm** ziehen, mit Option: **No Merge**
    7. Die Körper umbenennen in **Erdreich** und **Daemmung**, `Design1` anklicken, bei **Share Topology** `Share`

??? tip "Hilfe: Material, Randbedingungen und Ergebnisse"
    1. Material **Erdreich** mit **1** und **Daemmung** mit **0,027** W m⁻¹ C⁻¹ anlegen und den Körpern zuweisen
    2. Die **Innenfläche** der Dämmung mit **80** °C, die **Oberseite** des Erdreichs mit **10** °C. Alle anderen Flächen bleiben adiabat, auch die Stirnflächen: Längs fließt keine Wärme
    3. `Rechtsklick Solution (A6) → Insert → Probe → Reaction` an der Temperatur 80 °C
    4. Auswahlfilter `Face`, die **Innenfläche** der Dämmung anklicken, `Rechtsklick Solution (A6) → Insert → Thermal → Total Heat Flux`. Nach dem Lösen steht der größte Wert als **Maximum** im Detailfenster

<!-- ANSYS 2025 R2, Felix 01.12.: global 200 mm Reaktion −19,461 W und Wärmestromdichte max. 54,703 W/m², global 100 mm −19,461 W und 54,355 W/m²; global 50 mm −19,461 W und 54,354 W/m² (dauert lange); global 100 mm mit lokal 20 mm im Dämmring −19,465 W und 54,204 W/m² (quadratische Elemente, alle Werte innerhalb 0,3 %). Checkpoints (Felix 01.12.: selbst rechnen, nach jeder Aufgabe gleich die Kontrolle, am Ende den letzten Wert abfragen): Werte aus Felix' Klicktest in ANSYS 2025 R2 (3D) eintragen, Δ jeweils zum Netz davor in Prozent, lokal 25 mm gegen global 50 mm; bis dahin stehen Auslassungspunkte -->

## 2 · Global verfeinern: 200 und 100 mm

- `Strukturbaum Mesh` anklicken, im `Detailfenster` bei **Element Size** **200 mm** (0,2 m) eintragen
- `Rechtsklick Solution (A6) → Solve`: Mechanical vernetzt neu und rechnet. Die beiden Ergebnisse ablesen
- Dasselbe mit **100 mm** (0,1 m)

!!! check "Checkpoint: Diese Werte sollten herauskommen"
    | Netz | Reaktion Innenfläche (80 °C) in W | Δ | Wärmestromdichte Innenfläche max. in W/m² | Δ |
    |---|---|---|---|---|
    | global 200 mm | 19,461 | | 54,703 | |
    | global 100 mm | 19,461 | 0,0 % | 54,355 | 0,6 % |
    | global 50 mm, nur zum Vergleich | 19,461 | 0,0 % | 54,354 | 0,0 % |

    Δ ist die Änderung zum Netz davor (siehe [Theorie](../Vernetzung.md#netzstudie-halbieren-bis-sich-nichts-mehr-andert)). ANSYS zeigt die Reaktion je nach Fläche mit Vorzeichen, hier steht der Betrag.

    Schon mit 200 mm ändert sich der Wärmeverlust nicht mehr, die Wärmestromdichte
    nur um 0,6 %. Global 50 mm rechnet lange und ändert nichts: Feiner geht es
    deshalb nur noch lokal.

## 3 · Lokal im Dämmring verfeinern: 20 mm

!!! danger "Wichtig: vor jeder lokalen Verfeinerung das Netz löschen"
    `Rechtsklick Mesh → Clear Generated Data`. Sonst baut Mechanical nur das
    Netz im Dämmring neu, und es wird nicht so fein wie eingestellt.

- Global bleibt **100 mm**
- `Rechtsklick Mesh → Clear Generated Data`
- Auswahlfilter `Body`, den Körper **Daemmung** anklicken, `Rechtsklick Mesh → Insert → Sizing`
- Im `Detailfenster` bei **Element Size** **20 mm** (0,02 m) eintragen, lösen und ablesen

!!! check "Checkpoint: Diese Werte sollten herauskommen"
    | Netz | Reaktion Innenfläche (80 °C) in W | Δ | Wärmestromdichte Innenfläche max. in W/m² | Δ |
    |---|---|---|---|---|
    | lokal 20 mm | 19,465 | 0,0 % | 54,204 | 0,3 % |
    | lokal 10 mm, nur zum Vergleich | 19,464 | 0,0 % | 54,44 | 0,4 % |

    Bei lokal 20 mm ist Δ die Änderung gegen global 100 mm. Lokal 10 mm rechnet
    sehr lange. Wie es trotzdem schnell geht, zeigt der nächste Schritt.

## 4 · Kanten längs einteilen: lokal 10 mm in 5 Teilen längs

Längs ändert sich die Temperatur nicht, dort reichen wenige Elemente. Damit
rechnet auch lokal 10 mm schnell.

- `Rechtsklick Mesh → Clear Generated Data` wie in 3.
- Im Sizing des Dämmrings **10 mm** (0,01 m) eintragen
- Auswahlfilter `Edge`, die vier Kanten des Erdreichs in Längsrichtung (je 1000 mm) mit `Strg` anklicken, `Rechtsklick Mesh → Insert → Sizing`
- Bei **Type** `Number of Divisions` wählen, **5** Teile, bei **Behavior** `Hard`, dann lösen

<!-- Sollwerte eigener 2D-Löser (Vollmodell, P2-Dreiecke bis 0,5 mm am Rohr): 19,46 W/m, Wärmestromdichte innen max. 54,6 W/m² (oben, Mittel 54,2, unten 53,7); nach dem Klicktest durch die ANSYS-Werte (3D, lokal 10 mm mit längs 5 Teilen) ersetzen; lokal 10 mm ohne Einteilung (Felix 01.12.): 19,464 W und 54,44 W/m², rechnet sehr lange, lokal 5 mm entfällt. Zu prüfen: rechnet lokal 10 mm mit längs 5 Teilen schnell? -->
<!-- Klicktest Längs-Einteilung (Felix 30.11.): Edge Sizing, Number of Divisions 5, Behavior Hard auf den vier Längskanten des Erdreichs. Übernehmen beide Körper die 5 Lagen (Sweep)? Wie viele Lagen hat lokal 5 mm ohne Einteilung (Sweep oder Tetraeder)? Laut Hilfe 2025 R2 ist beim Sweepen von Körpern mit gemeinsamer Fläche Number of Divisions eine harte, Element Size eine weiche Vorgabe; klappt es nicht, Method → Sweep auf beiden Körpern mit Number of Divisions 5. Warnungen zum Seitenverhältnis (Elemente 5 × 200 mm)? Lösung und Bild in der Theorie danach mit den ANSYS-Lagen belegen -->

### Betrag der Reaktion an der Innenfläche (80 °C) in W

<div class="numeric-question" data-answer="19.46" data-tolerance="0.2" data-points="5" data-attempts="5" data-hints="Reaction Probe an der Temperatur 80 °C ablesen, den Betrag eingeben; Stück 1000 mm lang, beide Körper gleich lang?; Nur Innenfläche 80 °C und Oberseite 10 °C, alle anderen Flächen ohne Randbedingung?">
</div>

### Wärmestromdichte max. an der Innenfläche in W/m²

<div class="numeric-question" data-answer="54.6" data-tolerance="1.1" data-points="5" data-attempts="5" data-hints="Total Heat Flux nur auf der Innenfläche der Dämmung auswerten; Das Maximum im Detailfenster ablesen; Lokal 10 mm im Körper Daemmung, global 100 mm, die vier Längskanten mit 5 Teilen?">
</div>

### Zum Nachdenken: Welche Größe braucht das feinere Netz?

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

<!-- Nach dem Klicktest mit den ANSYS-Werten belegen -->
- **Wärmeverlust 19,5 W/m:** Er ändert sich zwischen den Netzen gar nicht, denn er ist eine Summe über die ganze Innenfläche
- **Wärmestromdichte innen rund 54 W/m²:** Sie ändert sich von 200 auf 100 mm um 0,6 %, danach kaum noch. Hier reicht also schon das grobe Netz: ANSYS vernetzt den gekrümmten Dämmring von selbst feiner, und die Elemente mit Mittelknoten treffen das Temperaturfeld im Ring gut. Erst die Netzstudie zeigt, dass es reicht
- **Längs 5 Teile:** Beide Ergebnisse bleiben wie mit lokal 10 mm, das Netz hat aber nur noch 5 statt 100 Lagen (`Mesh → Statistics`) und rechnet viel schneller. Längs ändert sich die Temperatur nicht, dort reichen wenige Elemente. Und reicht längs ein Element, kann man gleich in 2D rechnen: Teil 2
- **Kontrolle von Hand:** $\dot q = \dot Q' / (2\pi\,r_i) = 19{,}5 / (2\pi \cdot 0{,}05715) \approx 54\ \mathrm{W/m^2}$, gleichmäßig auf den Umfang verteilt. Oben, wo der Weg zur Oberfläche kürzer ist, liegt der Höchstwert etwas darüber
    - $\dot q$: Wärmestromdichte an der Innenfläche in W/m²
    - $\dot Q'$: Wärmeverlust je Meter Rohr in W/m
    - $r_i$: Innenradius der Dämmung in m

</div>

Weiter mit Teil 2: Dasselbe Rohr geht [in 2D](Fernwaermerohr/01-modell.md) mit
viel weniger Elementen.
