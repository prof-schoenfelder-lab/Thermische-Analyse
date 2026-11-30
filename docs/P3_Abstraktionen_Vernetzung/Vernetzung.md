---
title: Vernetzung
---

# Vernetzung: Wann ist das Netz fein genug?

## Das Netz bestimmt das Ergebnis

<figure style="text-align:center;">
  <img src="../images/p3_netz_halbieren.excalidraw.png" alt="Querschnitt um das Fernwärmerohr, vernetzt mit 40, 20 und 10 mm; darunter nähern sich Wärmeverlust und Wärmestromdichte mit jeder Halbierung einem Grenzwert, die Wärmestromdichte langsamer" class="no-lightbox">
</figure>

- **Je kleiner die Elemente, desto genauer:** Das Ergebnis nähert sich einem Grenzwert
- **Die Wärmestromdichte braucht das feinere Netz:** Die FEM rechnet die Temperatur an den Knoten. Die Wärmestromdichte kommt aus dem Gefälle der Temperatur, also aus ihrer Ableitung, und die ist ungenauer als die Temperatur selbst
- **Summen sind gutmütig:** Der Wärmeverlust ist eine Summe über den ganzen Rand und ändert sich schon im groben Netz kaum

## Fein, wo sich die Temperatur stark ändert

<figure style="text-align:center;">
  <img src="../images/p3_netz_gradient.excalidraw.png" alt="Temperatur auf dem Weg von der Rohrwand senkrecht nach oben bis zur Oberfläche: im 40 mm dicken Dämmring fällt sie um rund 60 K, im Erdreich auf 800 mm nur um rund 9 K" class="no-lightbox">
</figure>

Am feinsten muss das Netz dort sein, wo sich die Temperatur auf kurzer Strecke
stark ändert (großer Gradient). Beim Fernwärmerohr ist das der Dämmring.

## Netz einstellen: global oder lokal

<figure style="text-align:center;">
  <img src="../images/p3_netz_global_lokal.excalidraw.png" alt="Links global überall 50 mm, rechts lokal 10 mm im Dämmring und im Boden gröber" class="no-lightbox">
</figure>

Lokal ist das Netz im Dämmring sogar feiner und hat trotzdem viel weniger
Elemente.

??? tip "Kurzanleitung: global"
    `Strukturbaum Mesh` anklicken, im `Detailfenster` bei **Element Size** den Wert eintragen

??? tip "Kurzanleitung: lokal"
    1. Auswahlfilter `Body` (für eine Fläche `Face`, für eine Kante `Edge`), die Auswahl anklicken
    2. `Rechtsklick Mesh → Insert → Sizing`, im `Detailfenster` bei **Element Size** den Wert eintragen

## Netzstudie: halbieren, bis sich nichts mehr ändert

Die Netzstudie (auch Konvergenzstudie) rechnet dasselbe Modell mit immer
kleineren Elementen:

<figure style="text-align:center;">
  <img src="../images/p3_netzstudie_ablauf.excalidraw.png" alt="Schleife: Modell mit Startnetz rechnen, Elementgröße halbieren und rechnen, bis sich das Ergebnis um weniger als 1 % ändert, erst überall, dann im Dämmring" class="no-lightbox">
</figure>

$$
\Delta = \left|\frac{x_\mathrm{neu} - x_\mathrm{alt}}{x_\mathrm{neu}}\right| \cdot 100\ \%
$$

- $\Delta$: Änderung in %
- $x_\mathrm{neu}$: Ergebnis mit der halbierten Elementgröße
- $x_\mathrm{alt}$: Ergebnis mit der Elementgröße davor

Jede Halbierung kostet: in 2D etwa 4-mal, in 3D etwa 8-mal so viele Elemente.

**Selbst rechnen:** am [Fernwärmerohr](02_Vorzeigebeispiel/Fernwaermerohr.md) als 3D-Stück.
