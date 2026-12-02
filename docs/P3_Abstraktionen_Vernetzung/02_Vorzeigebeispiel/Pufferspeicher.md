---
title: "Beispiel rotationssymmetrisch: Pufferspeicher"
icon: material/help-box
---

# Beispiel rotationssymmetrisch: Pufferspeicher

Ein Pufferspeicher hält heißes Wasser für die Heizung vor. Über die Dämmung
verliert er laufend Wärme an den Raum. Der Speicher ist ein Zylinder: Alles,
was ihn ausmacht, liegt im **Halbschnitt** von der Achse bis zum Rand (siehe
[Theorie](../01_Grundlagen/Abstraktionen.md#rotationssymmetrie)). Wie viel
Wärme verliert er, und hält er die Grenze der EU ein?

## Gegeben

<figure style="text-align:center;">
  <img src="../../images/p3_pufferspeicher.excalidraw.png" alt="Halbschnitt eines Pufferspeichers rechts der Drehachse: Wasser 65 °C, Dämmung an Deckel, Mantel und Boden, an Deckel und Mantel Raumluft, unten steht der Speicher auf dem Fußboden (adiabat)" class="no-lightbox">
</figure>

Vorbild ist ein Speicher mit 800 l aus dem Katalog eines Herstellers (Wolf
BSH-800).

!!! warning "Annahmen im Modell"
    - **Stahlwand weggelassen:** Sie leitet gut und ist dünn, wie das Stahlrohr beim Fernwärmerohr
    - **65 °C an der Behälterwand:** wie bei der Prüfung des Herstellers
    - **α = 8 W/(m²·K) an Deckel und Mantel:** Konvektion und Strahlung zusammen
    - **Unten adiabat:** Der Speicher steht auf dem Fußboden, dort strömt keine Luft. Was in den Fußboden geht, ist vernachlässigt
    - **Ebene Böden:** Der echte Speicher hat gewölbte Böden. Das Modell hat dasselbe Volumen
    - **Ohne Anschlüsse:** Die sitzen an einzelnen Stellen des Umfangs und lassen sich rotationssymmetrisch nicht abbilden
    - **Dämmung am Boden 100 mm:** Der Hersteller nennt keine Dicke, angenommen

- **Drehachse** ohne Randbedingung, **Netz** global 10 mm

## 1 · Modell aufbauen

Fast alles geht wie im [Beispiel eben](Fernwaermerohr_2D.md). Neu sind die
Drehachse und Schritt 3:

!!! danger "Wichtig: 2D in drei Schritten, rotationssymmetrisch"
    ![Drei Schritte für 2D in ANSYS: 1 Skizze in der x-y-Ebene, eben ein Querschnitt, rotationssymmetrisch ein Halbschnitt rechts der y-Achse als Drehachse, SpaceClaim beginnt in der x-z-Ebene; 2 im Projektmenü bei Geometry unter Properties Analysis Type 2D, vor dem ersten Öffnen von Mechanical; 3 in Mechanical bei Geometry 2D Behavior, eben Plane Stress mit Thickness 1000 mm je Fläche, rotationssymmetrisch Axisymmetric ohne Dicke](../../images/p3_2d_ablauf.excalidraw.png){ .no-lightbox .off-glb }

    1. **Skizze in der x-y-Ebene** wie im Beispiel eben. **Neu:** ANSYS dreht den Halbschnitt um die **y-Achse**. Er muss deshalb rechts von ihr liegen (x ≥ 0), x ist der Radius
    2. **Analysis Type 2D** im Projektmenü wie im Beispiel eben
    3. **Neu:** in Mechanical bei `Geometry` **2D Behavior** auf `Axisymmetric` stellen. Eine Dicke gibt es dann nicht

<!-- Klickanleitung nach dem Klicktest einfügen: <tutorial slug="p3-pufferspeicher"></tutorial> -->

??? tip "Hilfe: Geometrie erstellen"
    ![Skizze in SpaceClaim in der x-y-Ebene: Rechteck 515 × 1832 mm vom Ursprung unten links auf der Drehachse, zwei waagerechte Linien über die ganze Breite 100 mm über der Unterkante und 100 mm unter der Oberkante, dazwischen eine senkrechte Linie 120 mm links der rechten Kante; so entstehen vier Flächen: Deckel, Mantel, Boden und das Wasser, das entfernt wird](../../images/p3_puffer_geometrie.excalidraw.png){ .no-lightbox .off-glb }

    1. Neue Analyse, in SpaceClaim die Skizze in die x-y-Ebene legen
    2. `Rectangle` am Ursprung ansetzen und nach rechts oben aufziehen: **515 × 1832** mm
    3. Mit `Line` zwei waagerechte Linien über die ganze Breite: **100 mm** über der Unterkante (Boden) und **100 mm** unter der Oberkante (Deckel)
    4. Eine senkrechte Linie **120 mm** links der rechten Kante, von Linie zu Linie (Mantel), dann `End Sketch Editing`: vier Flächen
    5. Die Fläche **Wasser** anklicken, `Rechtsklick → Delete`. Deckel, Mantel und Boden bleiben eine Fläche, sie mit `F2` umbenennen in **Daemmung**

??? tip "Hilfe: Material, Randbedingungen und Ergebnis"
    1. In **Engineering Data** das Material **Vlies** mit **0,038** W m⁻¹ C⁻¹ anlegen
    2. Fläche **Daemmung** mit **Vlies**, Netz global **10 mm** (0,01 m)
    3. Auswahlfilter `Edge`, mit `Strg` die drei Kanten zum Wasser anklicken (Deckel, Mantel, Boden): `Insert → Temperature` **65** °C
    4. Die vier Außenkanten oben und rechts (rechts in drei Teilen): `Insert → Convection`, **Film Coefficient** **8** W/(m²·°C), **Ambient Temperature** **20** °C. Die Unterkante bleibt frei: Dort steht der Speicher auf dem Fußboden (adiabat)
    5. Lösen, Reaction Probe an der Temperatur 65 °C. **Neu:** Die Reaktion ist der Wärmeverlust des **ganzen** Speichers (360°), ANSYS zeigt sie positiv: Die Wärme geht dort ins Modell

<!-- Vorzeichen (Felix 02.12. mit den Studierenden geprüft): Plus heißt, Wärme geht über die Randbedingung ins Modell, Minus, sie geht hinaus; an der Temperatur 65 °C also +77,275 W, die −77,275 W vom 01.12. waren vermutlich an der Konvektion abgelesen. ANSYS 2025 R2 (Felix 01.12., unten adiabat, Netz 10 mm): Reaktion −77,275 W; eigener Löser (tools/sollwerte/p3_pufferspeicher.py) 77,277 W bei 10 mm, mit Konvektion auch unten wären es 84,94 W. Felix 01.12. versehentlich mit außen 395 × 1632 mm (Wasser 275 × 1432 mm) und Konvektion auch unten: ANSYS 52,475 W, eigener Löser 52,474 W, ANSYS gibt die Reaktion also für 360° aus. Geometrie nach Felix' Bild vom 01.12.: Rechteck 515 × 1832 mm vom Ursprung, Linien bei y = 100 und y = 1732 mm über die ganze Breite und bei x = 395 mm dazwischen, Wasser entfernt (gleiches Modell wie im Sollwert-Skript, Wasser 395 × 1632 mm) -->
!!! check "Checkpoint: Dieser Wert sollte herauskommen"
    | Größe | Wert |
    |---|---|
    | Reaktion an der Temperatur 65 °C (Wärmeverlust) | 77,275 W |

## 2 · Mit Hersteller und Ökodesign-Grenze vergleichen

Der Hersteller gibt den **Bereitschaftswärmeaufwand** an: 2,32 kWh in 24 h.
Als Leistung ist das der Warmhalteverlust $S$ = 2320 Wh / 24 h = 97 W. Für
Speicher bis 2000 l schreibt die Ökodesign-Verordnung der EU (814/2013) eine
Grenze vor:

$$
S < 16{,}66 + 8{,}33 \cdot V^{0{,}4} = 16{,}66 + 8{,}33 \cdot 800^{0{,}4} = 137\ \mathrm{W}
$$

- $S$: Warmhalteverlust des Speichers in W (gemessen bei 65 °C Wasser und 20 °C Raum)
- $V$: Speichervolumen in l

Im Vergleich:

- **Modell gegen Hersteller:** Das Modell liegt rund 20 % unter dem
  Herstellerwert. Die Anschlüsse fehlen im Modell, und nach unten geht im
  Modell keine Wärme verloren. Über beides verliert der echte Speicher
  zusätzlich Wärme.
- **Gegen die Grenze:** Der Speicher liegt weit darunter.

### Bleibt der Speicher mit 60 mm Dämmung im Modell unter der Grenze?

Die Dämmung kostet Geld und Platz. Rechnen Sie den Speicher mit **60 mm
Dämmung überall** (Mantel, Deckel und Boden): Rechteck dann **455 × 1752** mm,
die drei Linien je **60 mm** von Unterkante, Oberkante und rechter Kante.
Dazu im Projektmenü die Analyse duplizieren (`Rechtsklick` auf die Kopfzeile →
`Duplicate`), in der Kopie die Skizze neu zeichnen und in Mechanical Temperatur
und Konvektion wieder auf die Kanten legen.

<div class="multiple-choice-question" data-correct="A" data-points="5" data-attempts="1">
  <div class="mc-options">
    <div class="mc-option" data-value="A">
      <input type="radio" id="p3psa" name="p3ps">
      <label for="p3psa">Ja, im Modell bleibt der Wärmeverlust unter 137 W</label>
    </div>
    <div class="mc-option" data-value="B">
      <input type="radio" id="p3psb" name="p3ps">
      <label for="p3psb">Nein, schon im Modell liegt er über 137 W</label>
    </div>
  </div>
</div>

<!-- ANSYS 2025 R2 (Felix 01.12.): 60 mm überall 133,93 W, eigener Löser 133,9 W -->
<div class="solution-images" markdown="1">

### Lösung

- Mit 60 mm Dämmung verliert der Speicher im Modell rund **134 W**, nur knapp weniger als die erlaubten 137 W. Im Modell erreicht er die Grenze bei rund 58 mm Dämmung überall
- **Für den Verkauf reicht das nicht:** Das Modell liegt rund 20 % unter dem Herstellerwert, weil Anschlüsse und Boden fehlen. Grob hochgerechnet verliert der echte Speicher mit 60 mm rund 170 W, mehr als erlaubt
- Der Hersteller nutzt 120 mm am Mantel und liegt damit weit unter der Grenze

</div>
