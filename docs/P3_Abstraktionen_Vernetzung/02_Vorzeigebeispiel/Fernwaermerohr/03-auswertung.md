---
title: 3 · Lösen und Auswerten
---

# 3 · Lösen und Auswerten <small>(Mechanical)</small>

<div class="task-banner" markdown>
🎯 **Jetzt:** lösen, das Temperaturfeld ansehen und den **Wärmeverlust je Meter** aus der Reaktion ablesen
</div>

## Lösen

??? tip "Lösen"
    1. `Rechtsklick Solution → Solve`
    2. `Rechtsklick Solution → Insert → Thermal → Temperature`, dann `Rechtsklick Solution → Evaluate All Results`

## Wärmeverlust aus der Reaktion

Wie viel Wärme über eine feste Temperatur fließt, zeigt die **Reaction Probe**
(Praktikum 2). Mit der Dicke 1000 mm ist der Wärmestrom in W der Wert je Meter
Rohr, allerdings nur für die Hälfte: Der Wärmeverlust des ganzen Rohrs ist der
**doppelte** Wert.

??? tip "Wie in Praktikum 2: Reaction Probe"
    1. `Rechtsklick Solution (A6) → Insert → Probe → Reaction`
    2. Im `Detailfenster` bei **Boundary Condition** die Temperatur am Vorlauf (80 °C) wählen
    3. `Rechtsklick → Retrieve This Result`, den Wärmestrom (**Heat**) ablesen
    4. Genauso eine zweite Reaction Probe für die Temperatur an der Oberfläche (10 °C)

- **Vorzeichen:** Am Vorlauf ist die Reaktion positiv, dort geht die Wärme in
  das Modell hinein. An der Oberfläche ist sie negativ, dort verlässt die
  Wärme das Modell.
- **Bilanz:** Beide Reaktionen zusammen ergeben null. Was das Rohr abgibt,
  kommt an der Oberfläche an.

<!-- ANSYS 2025 R2 (Felix, SANSYS2, 30.11.2026): Netz 50 mm, 3 601 Elemente, 11 046 Knoten, Reaktion ±9,7401 W. Global 50 mm mit lokal 10 mm im Dämmring (Felix, 01.12.2026): Reaktion −9,7318 W (Vollmodell 19,4636 W/m), Wärmestromdichte max. an der Innenfläche 54,386 W/m²; 3D-Stück lokal 10 mm: 19,464 W und 54,44 W/m². Eigener Löser (tools/sollwerte/p3_fernwaermerohr.py): 9,73 W, Vollmodell 19,46 W/m. Bild des Temperaturfelds fehlt noch -->
!!! check "Checkpoint: Diese Werte sollten herauskommen"
    | Größe | Wert |
    |---|---|
    | Temperatur | 10 bis 80 °C |
    | Reaktion am Vorlauf (80 °C) | +9,74 W |
    | Reaktion an der Oberfläche (10 °C) | −9,74 W |
    | Wärmeverlust je Meter Rohr | 2 · 9,74 = 19,5 W/m |

## Was die Zahlen zeigen

- **Wärmeverlust:** rund **19,5 W je Meter** Rohr. Auf 1 km Vorlauf sind das
  19,5 kW, Tag und Nacht.
- **2D gegen 3D:** Vergleichen Sie mit dem 3D-Stück aus dem
  [Beispiel](../Fernwaermerohr.md) zur Vernetzung: derselbe Wärmeverlust, aber
  ein Bruchteil der Elemente. Das Halbmodell hier hat mit 50 mm rund
  3 600 Elemente, die Symmetrie halbiert sie noch einmal. Mit lokal 10 mm im
  Dämmring wie im Beispiel kommen 2 · 9,732 = 19,46 W/m und an der Innenfläche
  höchstens 54,39 W/m² heraus, im 3D-Stück 19,46 W und 54,44 W/m².
- **Handrechnung:** 19,6 W/m, 0,6 % mehr. Sie nimmt das Erdreich unendlich
  ausgedehnt an, unser Block ist 6 m × 3 m groß.
- **Hersteller:** 19,0 W/m, also 0,271 W/(m·K) je Meter mal 70 K, unter etwas
  anderen Bedingungen (Überdeckung 0,6 m statt 0,8 m, Dämmung bei 50 °C
  gemessen).
- **Die Dämmung trägt fast alles:** Der Temperaturabfall liegt fast ganz im
  40 mm dicken PUR-Ring, das Erdreich trägt nur 13 % des Widerstands.

??? info "Zum Nachrechnen: Wärmeverlust von Hand"
    Die Dämmung ist ein Hohlzylinder, das Erdreich ein Zylinder unter einer
    Oberfläche mit fester Temperatur. Beide liegen wie Widerstände in Reihe
    (siehe [Theorie](../../01_Grundlagen/Abstraktionen.md#schichten-weglassen)):

    $$
    R_\mathrm{PUR} = \frac{\ln(96{,}8/57{,}15)}{2\pi \cdot 0{,}027}\ \mathrm{\tfrac{m\,K}{W}} = 3{,}106\ \mathrm{\tfrac{m\,K}{W}}
    \qquad
    R_\mathrm{Erdreich} = \frac{\operatorname{arcosh}(2 \cdot 900/193{,}6)}{2\pi \cdot 1{,}0}\ \mathrm{\tfrac{m\,K}{W}} = 0{,}465\ \mathrm{\tfrac{m\,K}{W}}
    $$

    $$
    \dot Q' = \frac{T_V - T_O}{R_\mathrm{PUR} + R_\mathrm{Erdreich}}
    = \frac{70\ \mathrm{K}}{3{,}571\ \mathrm{m\,K/W}} = 19{,}6\ \mathrm{W/m}
    $$

    mit

    - $R_\mathrm{PUR}$, $R_\mathrm{Erdreich}$: Wärmewiderstand von Dämmung und Erdreich je Meter Rohr
    - 57,15 mm und 96,8 mm: Innen- und Außenradius der Dämmung
    - 900 mm: Tiefe der Rohrachse, 193,6 mm: Außendurchmesser der Dämmung
    - $\dot Q'$: Wärmeverlust je Meter Rohr
    - $T_V = 80\ \mathrm{°C}$: Vorlauf, $T_O = 10\ \mathrm{°C}$: Oberfläche

### Zum Nachdenken: Warum nicht einfach den PE-Mantel zur Dämmung zählen?

Im Modell fehlen Stahlrohr und PE-Mantel. Ein naheliegender Gedanke wäre, den
3,2 mm dicken PE-Mantel der Dämmung zuzuschlagen, also den Ring bis Ø 200 mm
zu zeichnen.

<div class="multiple-choice-question" data-correct="A" data-points="5" data-attempts="1">
  <div class="mc-options">
    <div class="mc-option" data-value="A">
      <input type="radio" id="p3pea" name="p3pe">
      <label for="p3pea">Dann wird die Dämmung 3,2 mm dicker, und der Wärmeverlust fällt rund 5 % zu klein aus</label>
    </div>
    <div class="mc-option" data-value="B">
      <input type="radio" id="p3peb" name="p3pe">
      <label for="p3peb">PE dämmt besser als PUR, der Wärmeverlust fällt zu groß aus</label>
    </div>
    <div class="mc-option" data-value="C">
      <input type="radio" id="p3pec" name="p3pe">
      <label for="p3pec">Das ändert nichts, der PE-Mantel trägt ja nur 0,4 % zum Widerstand bei</label>
    </div>
  </div>
</div>

<div class="solution-images" markdown="1">

### Lösung

- Der PE-Mantel ist dünn und leitet mit λ = 0,4 W/(m·K) fast 15-mal besser als PUR
- Rechnet man ihn als PUR, wird aus 3,2 mm gut leitendem Kunststoff 3,2 mm Dämmung: Der Wärmeverlust sinkt auf 18,5 W/m, rund 5 % zu wenig
- Weglassen heißt deshalb: Den Platz der Schicht übernimmt das Nachbarmaterial, das ihr in der Wärmeleitfähigkeit näher kommt, hier das Erdreich

</div>

Weiter mit dem [Pufferspeicher](../Pufferspeicher.md): rotationssymmetrisch.
