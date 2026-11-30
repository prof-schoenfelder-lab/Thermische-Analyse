---
title: Netzstudie
---

# Netzstudie am 3D-Stück

<div class="task-banner" data-tabs="Aufgabe=../|3D-Modell=../3d-modell/|Netzstudie=../netzstudie/|2D-Halbmodell=../01-modell/" markdown>
🎯 **Jetzt:** am 3D-Stück die Elementgröße halbieren, bis sich das Ergebnis um weniger als 1 % ändert
</div>

Vorgehen und Kurzanleitungen stehen unter [Vernetzung](../../Vernetzung.md).
Verfolgt werden zwei Größen:

- der **Wärmeverlust** je Meter: die Reaktion an der Temperatur 80 °C
- die **größte Wärmestromdichte** an der Innenfläche der Dämmung

??? tip "Kurzanleitung: Wärmestromdichte an der Innenfläche"
    1. Auswahlfilter `Face`, die **Innenfläche** der Dämmung anklicken
    2. `Rechtsklick Solution (A6) → Insert → Thermal → Total Heat Flux`: Das Ergebnis gilt nur für diese Fläche
    3. Nach dem Lösen steht der größte Wert als **Maximum** im Detailfenster

Die Zahl der Elemente steht unter `Mesh → Statistics`, die Rechenzeit am Ende
von `Solution Information`.

### Schritt 1: überall halbieren

| Elementgröße global | Elemente | Rechenzeit | Wärmeverlust in W/m | Δ | Wärmestromdichte innen max. in W/m² | Δ |
|---|---|---|---|---|---|---|
| 200 mm | | | | | | |
| 100 mm | | | | | | |
| 50 mm | | | | | | |

!!! warning "Bei 50 mm aufhören"
    In 3D gibt jede Halbierung etwa 8-mal so viele Elemente. Mit 25 mm würde die
    Rechnung zu lange dauern.

### Schritt 2: nur im Dämmring verfeinern

Global wieder **200 mm**, dazu lokal im Körper **Daemmung**:

| Elementgröße im Dämmring | Elemente | Rechenzeit | Wärmeverlust in W/m | Δ | Wärmestromdichte innen max. in W/m² | Δ |
|---|---|---|---|---|---|---|
| 40 mm | | | | | | |
| 20 mm | | | | | | |
| 10 mm | | | | | | |

<!-- Tabellen nach dem Klicktest mit den ANSYS-Werten (3D) als Lösung füllen; eigener 2D-Löser (tools/sollwerte/p3_netzstudie.py): Wärmeverlust überall innerhalb 0,2 %, Wärmestromdichte grob 8 % zu hoch, im Dämmring unter 1 % zwischen 20 und 10 mm; 3D-Vergleich (p3_3d_vergleich.py): 61 341 Tetraeder bei 8 mm am Rohr -->

??? info "Kontrolle von Hand"
    Verteilt man den Wärmeverlust gleichmäßig auf den Umfang der Innenfläche,
    ergibt das

    $$
    \dot q = \frac{\dot Q'}{2\pi\,r_i} = \frac{19{,}5\ \mathrm{W/m}}{2\pi \cdot 0{,}05715\ \mathrm{m}} \approx 54\ \mathrm{W/m^2}
    $$

    - $\dot q$: Wärmestromdichte an der Innenfläche, im Mittel über den Umfang
    - $\dot Q'$: Wärmeverlust je Meter Rohr
    - $r_i$: Innenradius der Dämmung, 57,15 mm

    Oben, wo der Weg zur Oberfläche kürzer ist, liegt der Höchstwert etwas darüber.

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
- **Wärmeverlust:** ändert sich schon im groben Netz um weniger als 1 %. Er ist eine Summe über die ganze Innenfläche
- **Wärmestromdichte:** erreicht die 1 % erst mit kleinen Elementen im Dämmring, wo der Gradient am größten ist. Lokal verfeinert braucht sie dafür nur einen Bruchteil der Elemente

</div>

Weiter mit Teil 2: Auch lokal verfeinert hat das 3D-Stück viele Elemente.
Dasselbe Rohr geht [in 2D](01-modell.md) mit viel weniger.
