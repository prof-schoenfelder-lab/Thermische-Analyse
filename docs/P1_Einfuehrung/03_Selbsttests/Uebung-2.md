---
title: "Übung 2: Außenecke"
---

# Übung 2: Außenecke

Die Wand aus dem Vorzeigebeispiel bildet jetzt eine **Gebäudeecke**. Für die
ebene Wand gibt es eine Handrechnung, für die Ecke nicht: Innen steht dort
wenig warme Fläche einer großen kalten Außenfläche gegenüber. Die Ecke ist eine
**geometrische Wärmebrücke**. Wie kalt wird sie, und droht dort Schimmel?

<figure style="text-align:center;">
  <img src="../../images/p1_uebung2.excalidraw.png" alt="Außenecke in der Draufsicht" class="no-lightbox">
</figure>

!!! info "Schimmelnachweis kurz erklärt"
    - Raumluft enthält Wasserdampf. Kühlt sie an einer kalten Wand ab, steigt
      dort die **relative Luftfeuchte**.
    - Ab etwa **80 %** relativer Feuchte an der Oberfläche kann Schimmel wachsen,
      auch ohne sichtbares Tauwasser.
    - Bei normaler Raumluft (20 °C, 50 % Feuchte) ist das bei einer
      Oberflächentemperatur von etwa **12,6 °C** erreicht. Die kälteste Stelle
      innen muss also wärmer sein.
    - DIN 4108-2 prüft das mit dem **Temperaturfaktor**: Er sagt, welcher Anteil
      des Temperaturunterschieds innen an der Oberfläche noch ankommt
      (1 = so warm wie die Raumluft, 0 = so kalt wie draußen):

        $$f_{Rsi} = \frac{T_{si} - T_e}{T_i - T_e} \ge 0{,}70$$

      $T_i$ und $T_e$ sind die **Lufttemperaturen** innen (Raum) und außen,
      $T_{si}$ ist die Temperatur der **Wandoberfläche** innen (s für surface).

    - Bei 20 °C innen und −5 °C außen heißt das: $T_{si} \ge 12{,}5\ \mathrm{°C}$
      (0,70 ist gerundet, daher 12,5 statt 12,6 °C).

    In den Normen heißen Temperaturen in °C $\theta$ statt $T$.

## Gegeben

**Material** (wie im Vorzeigebeispiel)

- Kalksandstein: Wärmeleitfähigkeit $\lambda = 0{,}99\ \mathrm{W/(m\,K)}$
- EPS: $\lambda = 0{,}035\ \mathrm{W/(m\,K)}$

**Geometrie**

- Gebäudeecke: Kalksandstein innen **175 mm**, EPS außen **140 mm**
- Beide Schenkel **1000 mm** lang (außen gemessen), Höhe des Ausschnitts **1000 mm**

**Netz**

- Netzgröße global **20 mm** (die Schenkel sind 1 m lang, dafür reicht ein gröberes Netz als in der ebenen Wand)

**Randbedingungen** (Mindestwärmeschutz nach DIN 4108-2)

- innen: Raumluft $T_i = 20\ \mathrm{°C}$, Wärmeübergangskoeffizient $\alpha_i = 4\ \mathrm{W/(m^2\,K)}$ (entspricht dem Wärmeübergangswiderstand $R_{si} = 0{,}25\ \mathrm{m^2\,K/W}$)
- außen: Außenluft $T_e = -5\ \mathrm{°C}$, $\alpha_e = 25\ \mathrm{W/(m^2\,K)}$
- Schnittenden der Schenkel, Ober- und Unterseite: adiabat (keine Randbedingung)

!!! info "Warum andere Randbedingungen als im Vorzeigebeispiel?"
    Für den Nachweis gegen Schimmel rechnet man innen mit einem kleineren
    Wärmeübergang ($R_{si} = 0{,}25$ statt $0{,}13$): In Ecken und hinter Möbeln
    zirkuliert die Raumluft schlechter. Die Außentemperatur ist auf −5 °C
    festgelegt.

## Hinweise

<div class="steps" markdown="1" data-anleitung="nein">

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Rechtecke in der Draufsicht</p>
    <ul>
      <li>Anders als im Vorzeigebeispiel ist die Skizze hier der <strong>Grundriss</strong>: <code>Pull</code> gibt danach die Höhe</li>
      <li>Mehrere Rechtecke übereinander zeichnen (Ursprung = äußere Ecke, Maße mit <code>Tab</code>)</li>
      <li>SpaceClaim teilt die Skizze an den Linien in Teilflächen für Kalksandstein und EPS</li>
      <li>Zum Beispiel (x × y in mm, jeweils ab dem genannten Startpunkt):<ul><li>EPS 1000 × 140 ab (0, 0)</li><li>EPS 140 × 860 ab (0, 140)</li><li>Kalksandstein 860 × 175 ab (140, 140)</li><li>Kalksandstein 175 × 685 ab (140, 315)</li></ul></li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Körper erzeugen</p>
    <ul>
      <li>Alle Kalksandstein-Flächen mit <code>Strg</code> markieren und gemeinsam mit <code>Pull</code> 1000 mm hochziehen</li>
      <li>Dann alle übrigen Flächen (EPS) mit <code>Strg</code> markieren und mit <code>Pull</code> und <code>No merge</code> ebenfalls 1000 mm ziehen: So entstehen zwei Körper</li>
      <li>Share Topology nicht vergessen: wie im Vorzeigebeispiel <code>Rechtsklick Design1 → Properties</code></li>
      <li>Bei <strong>Share Topology</strong> den Wert <strong>Share</strong> wählen</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Material und Randbedingungen</p>
    <ul>
      <li>Jedem Körper das richtige Material zuweisen</li>
      <li>Die beiden Außenflächen gemeinsam auswählen (<code>Strg</code> gedrückt halten) und eine <code>Convection</code> anbringen</li>
      <li>Ebenso die beiden Innenflächen</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Auswerten</p>
    <ul>
      <li>Die kälteste Stelle innen liegt an der Innenkante der Ecke</li>
      <li>Oben <code>Vertex</code> anklicken (Punkte auswählen)</li>
      <li>Einen Eckpunkt dieser Kante anklicken (oben oder unten, über die Höhe ist die Temperatur gleich)</li>
      <li>Dann <code>Rechtsklick Strukturbaum Solution → Insert → Thermal → Temperature</code>: Das Ergebnis gilt nur für diesen Punkt</li>
    </ul>
    <p class="hinweis-bilder"><img src="../../images/p1_uebung2_vertex.png" alt="Eckpunkt an der Innenkante gewählt, Insert, Thermal, Temperature"></p>
  </div>

</div>


## Gesucht

### Oberflächentemperatur innen in der Ecke $T_{si}$ in °C

<div class="numeric-question" data-answer="17.39" data-tolerance="0.1" data-points="5" data-attempts="5" data-hints="Temperatur im Eckpunkt an der Innenkante der Ecke (Vertex auswählen); Innen α = 4 und 20 °C, außen α = 25 und −5 °C?; Beide Körper mit Material und Share Topology?">
</div>

### Temperaturfaktor $f_{Rsi} = \dfrac{T_{si} - T_e}{T_i - T_e}$ in der Ecke

<div class="numeric-question" data-answer="0.896" data-tolerance="0.005" data-points="5" data-attempts="5" data-hints="Zähler: T_si − (−5 °C) = T_si + 5 K; Nenner: 20 °C − (−5 °C) = 25 K">
</div>

### Erfüllt die Ecke den Mindestwärmeschutz ($f_{Rsi} \ge 0{,}70$)?

<div class="multiple-choice-question" data-correct="A" data-points="5" data-attempts="2">
  <div class="mc-options">
    <div class="mc-option" data-value="A">
      <input type="radio" id="u2a" name="u2">
      <label for="u2a">Ja, deutlich</label>
    </div>
    <div class="mc-option" data-value="B">
      <input type="radio" id="u2b" name="u2">
      <label for="u2b">Nur knapp</label>
    </div>
    <div class="mc-option" data-value="C">
      <input type="radio" id="u2c" name="u2">
      <label for="u2c">Nein</label>
    </div>
  </div>
</div>

<div class="solution-images" markdown="1">

### Lösung

- Ebene Wand mit denselben Randbedingungen (Handrechnung): $T_{si} = 18{,}60\ \mathrm{°C}$
- Ecke (FEM): $T_{si} = 17{,}39\ \mathrm{°C}$, also **1,2 K kälter** als die ebene Wand
- $f_{Rsi} = (17{,}39 + 5)/25 = 0{,}896 \ge 0{,}70$: Mit 14 cm Dämmung ist die Ecke unkritisch. Bei einem ungedämmten Altbau sieht das anders aus
- Die Störung durch die Ecke reicht weit: Am Ende der 1 m langen Schenkel liegt die Innenoberfläche noch 0,1 K unter dem Wert der ebenen Wand, weil der Kalksandstein die Wärme gut entlang der Wand leitet

[In Wandschnitt 2D nachrechnen](../../werkzeuge/wandschnitt.md#vorlage=aussenecke){ target=_blank }

</div>
