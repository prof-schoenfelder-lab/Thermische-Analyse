---
title: Netzstudie
---

# Netzstudie: Wann ist das Netz fein genug?

<div class="task-banner" data-tabs="Aufgabe=../|3D-Modell=../3d-modell/|Netzstudie=../netzstudie/|2D-Halbmodell=../01-modell/" markdown>
🎯 **Jetzt:** am 3D-Stück die Netzgröße einstellen und halbieren, bis sich das Ergebnis um weniger als 1 % ändert
</div>

Wie fein das Netz sein muss, hängt davon ab, **welche Größe** man auswertet.
Wir verfolgen am [3D-Stück](3d-modell.md) zwei Größen:

- den **Wärmeverlust** je Meter, die Reaktion an der Temperatur 80 °C
- die **größte Wärmestromdichte** an der Innenfläche der Dämmung

## Netzgrößen einstellen

Global gilt eine Elementgröße für das ganze Modell, lokal nur für eine Auswahl
(siehe [Vernetzung](../../01_Grundlagen/Vernetzung.md#global-oder-lokal-verfeinern)).

??? tip "Kurzanleitung: global"
    1. `Strukturbaum Mesh` anklicken, im `Detailfenster` bei **Element Size** den Wert eintragen
    2. Nach dem Lösen steht unter `Mesh → Statistics` die Zahl der **Elements**, die Rechenzeit unter `Solution Information`

??? tip "Kurzanleitung: lokal, nur im Dämmring"
    1. Auswahlfilter `Body`, den Körper **Daemmung** anklicken
    2. `Rechtsklick Mesh → Insert → Sizing`, im `Detailfenster` bei **Element Size** den Wert eintragen

??? tip "Kurzanleitung: Wärmestromdichte an der Innenfläche"
    1. Auswahlfilter `Face`, die **Innenfläche** der Dämmung anklicken
    2. `Rechtsklick Solution (A6) → Insert → Thermal → Total Heat Flux`: Das Ergebnis gilt nur für diese Fläche
    3. Nach dem Lösen steht der größte Wert als **Maximum** im Detailfenster

!!! info "Kontrolle von Hand"
    Verteilt man den Wärmeverlust gleichmäßig auf den Umfang der Innenfläche,
    ergibt das

    $$
    \dot q = \frac{\dot Q'}{2\pi\,r_i} = \frac{19{,}5\ \mathrm{W/m}}{2\pi \cdot 0{,}05715\ \mathrm{m}} \approx 54\ \mathrm{W/m^2}
    $$

    - $\dot q$: Wärmestromdichte an der Innenfläche, im Mittel über den Umfang
    - $\dot Q'$: Wärmeverlust je Meter Rohr
    - $r_i$: Innenradius der Dämmung, 57,15 mm

    Oben, wo der Weg zur Oberfläche kürzer ist, liegt der Höchstwert etwas darüber.

## Die richtige Netzgröße finden

Die Elementgröße halbieren, lösen und vergleichen, bis sich das Ergebnis um
weniger als 1 % ändert:

<figure style="text-align:center;">
  <img src="../../../images/p3_netzstudie_ablauf.excalidraw.png" alt="Schleife: Modell mit Startnetz rechnen, Elementgröße halbieren und rechnen, bis sich das Ergebnis um weniger als 1 % ändert, erst überall, dann im Dämmring" class="no-lightbox">
</figure>

### Schritt 1: überall halbieren

| Elementgröße global | Elemente | Rechenzeit | Wärmeverlust in W/m | Wärmestromdichte innen max. in W/m² | Änderung |
|---|---|---|---|---|---|
| 200 mm | | | | | |
| 100 mm | | | | | |
| 50 mm | | | | | |

!!! warning "Bei 50 mm aufhören"
    Halbiert man die Elementgröße, werden die Elemente in 3D etwa **achtmal** so
    viele, in jede Richtung doppelt so viele. Mit 25 mm würde die Rechnung zu
    lange dauern.

### Schritt 2: nur im Dämmring verfeinern

Die Temperatur fällt fast ganz im 40 mm dicken Dämmring ab. Dort braucht das
Netz kleine Elemente, im Erdreich nicht: Global wieder **200 mm**, dazu die
lokale Elementgröße im Dämmring.

| Elementgröße im Dämmring | Elemente | Rechenzeit | Wärmeverlust in W/m | Wärmestromdichte innen max. in W/m² | Änderung |
|---|---|---|---|---|---|
| 40 mm | | | | | |
| 20 mm | | | | | |
| 10 mm | | | | | |

<!-- Tabellen nach dem Klicktest mit den ANSYS-Werten (3D) als Lösung füllen; eigener 2D-Löser (tools/sollwerte/p3_netzstudie.py): Wärmeverlust überall innerhalb 0,2 %, Wärmestromdichte grob 8 % zu hoch, im Dämmring unter 1 % zwischen 20 und 10 mm; 3D-Vergleich (p3_3d_vergleich.py): 61 341 Tetraeder bei 8 mm am Rohr -->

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

- Der **Wärmeverlust** ändert sich schon im groben Netz kaum. Er ist eine Summe über die ganze Innenfläche
- Die **Wärmestromdichte** ist ein Wert an einer Stelle und kommt aus der Steigung der Temperatur. Sie ändert sich erst in einem feinen Netz kaum noch
- Wenn das Netz nur im Dämmring verfeinert wird, erreicht die Wärmestromdichte dieselbe Genauigkeit mit einem Bruchteil der Elemente
- Auch dann hat das 3D-Stück viele Elemente. Teil 2 zeigt, wie es mit viel weniger geht

</div>

Weiter mit Teil 2: dasselbe Rohr [in 2D](01-modell.md).
