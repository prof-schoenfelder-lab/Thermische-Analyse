---
title: "Beispiel eben: Fernwärmerohr"
icon: material/help-box
---

# Beispiel eben: Fernwärmerohr

Dasselbe Rohr wie im [Beispiel zur Vernetzung](Fernwaermerohr.md), aber nur
der Querschnitt und davon nur die rechte Hälfte. Wie viel Wärme verliert das
Rohr je Meter, und stimmt das mit dem 3D-Stück überein?

## Gegeben

<figure style="text-align:center;">
  <img src="../../images/p3_halbmodell.excalidraw.png" alt="Rechte Hälfte des Bodenblocks mit halbem Rohr, die Symmetrielinie durch die Rohrachse ist adiabat, die linke Hälfte ist weggelassen" class="no-lightbox">
</figure>

- **Eben:** Das Rohr ist lang und überall gleich, also reicht der Querschnitt (siehe [Theorie](../01_Grundlagen/Abstraktionen.md#eben-von-3d-zu-2d))
- **Nur die rechte Hälfte:** Alles ist spiegelbildlich zur senkrechten Linie durch die Rohrachse (siehe [Theorie](../01_Grundlagen/Abstraktionen.md#symmetrie)). Die Symmetrielinie bekommt keine Randbedingung, über sie fließt keine Wärme
- **Dicke 1000 mm:** Der Wärmestrom in W gilt je Meter Rohr, aber nur für die Hälfte
- **Material und Temperaturen** wie im 3D-Stück, **Netz** global 50 mm

## 1 · Modell aufbauen

!!! danger "Wichtig: 2D in drei Schritten"
    ![Drei Schritte für 2D in ANSYS: 1 Skizze in der x-y-Ebene, eben ein Querschnitt, rotationssymmetrisch ein Halbschnitt rechts der y-Achse als Drehachse, SpaceClaim beginnt in der x-z-Ebene; 2 im Projektmenü bei Geometry unter Properties Analysis Type 2D, vor dem ersten Öffnen von Mechanical; 3 in Mechanical bei Geometry 2D Behavior, eben Plane Stress mit Thickness 1000 mm je Fläche, rotationssymmetrisch Axisymmetric ohne Dicke](../../images/p3_2d_ablauf.excalidraw.png){ .no-lightbox .off-glb }

    1. **Skizze in der x-y-Ebene:** ANSYS rechnet 2D nur mit Flächen in der x-y-Ebene, SpaceClaim beginnt die Skizze aber in der **x-z-Ebene**. Deshalb vor dem ersten Strich wechseln: unter dem Grafikfenster `Select New Sketch Plane`, am Ursprung die blaue **z-Achse** anklicken, dann `Plan View`
    2. **Analysis Type 2D:** im Projektmenü `Rechtsklick Geometry → Properties`, unter **Advanced Geometry Options** bei **Analysis Type** `2D` wählen, spätestens bevor Mechanical zum ersten Mal öffnet
    3. **Eben:** in Mechanical bei `Geometry` prüfen, dass **2D Behavior** auf `Plane Stress` steht, und bei jeder Fläche **Thickness** **1000 mm**

??? tip "Hilfe: Geometrie erstellen"
    ![Skizze in SpaceClaim in der x-y-Ebene: Rechteck 3000 × 3000 vom Ursprung oben links, Linie 900 mm vom Ursprung nach unten auf der linken Kante, an ihrem Ende zwei Kreise; im Ausschnitt um das Rohr den linken Teil des Kreisrings und den Kreis in der Mitte entfernen, dann den halben Kreisring mit Cut und Paste zur eigenen Fläche machen](../../images/p3_2d_geometrie.excalidraw.png){ .no-lightbox .off-glb }

    1. `Rechtsklick Geometry → New SpaceClaim Geometry...`, die Skizze in die x-y-Ebene legen
    2. `Rectangle` am Ursprung ansetzen und nach rechts unten aufziehen: **3000 × 3000** mm
    3. Mit `Line` vom Ursprung **900 mm** nach unten: Das Ende ist die Rohrachse
    4. Dort zwei Kreise, Ø **193,6** und Ø **114,3** mm, dann `End Sketch Editing`
    5. Die Kreisteile links des Rechtecks und die Fläche im kleinen Halbkreis mit `Strg` anklicken, `Rechtsklick → Delete`
    6. **Neu:** den halben Kreisring mit Cut und Paste zur eigenen Fläche machen (roter Kasten unten)
    7. Die beiden Flächen mit `F2` umbenennen in **Erdreich** und **Daemmung**, `Design1` anklicken, bei **Share Topology** `Share`

!!! danger "Neu: Die Dämmung mit Cut und Paste zur eigenen Fläche machen"
    Nach `End Sketch Editing` steht im Strukturbaum nur **eine** Fläche:
    Erdreich und Dämmung sind Teilflächen davon und bekämen dasselbe Material. Deshalb den
    halben Kreisring anklicken, `Rechtsklick → Cut` und ins Leere
    `Rechtsklick → Paste`. Danach stehen im Strukturbaum **zwei** Flächen.

??? tip "Hilfe: Material, Randbedingungen und Ergebnis"
    1. Material **Erdreich** mit **1** und **Daemmung** mit **0,027** W m⁻¹ C⁻¹ anlegen und den Flächen zuweisen
    2. Netz global **50 mm** (0,05 m)
    3. Die Randbedingungen sitzen auf **Kanten**: Auswahlfilter `Edge`, die **Oberkante** mit **10** °C, die **Innenkante** der Dämmung (Halbkreis) mit **80** °C
    4. Lösen, `Rechtsklick Solution (A6) → Insert → Probe → Reaction` an der Temperatur 80 °C

<!-- ANSYS 2025 R2 (Felix, SANSYS2, 30.11.2026): Netz 50 mm, 3 601 Elemente, 11 046 Knoten, Reaktion ±9,7401 W, ganzes Rohr 19,48 W/m. Global 50 mm mit lokal 10 mm im Dämmring (Felix, 01.12.2026): Reaktion −9,7318 W (Vollmodell 19,4636 W/m), Wärmestromdichte max. an der Innenfläche 54,386 W/m²; 3D-Stück lokal 10 mm: 19,464 W und 54,44 W/m² (aus bcdcdb1 übernommen). Eigener Löser (tools/sollwerte/p3_fernwaermerohr.py): 9,73 W, Vollmodell 19,46 W/m. Toleranz 0,1: Die Handrechnung (19,60 W/m) gilt nicht als ANSYS-Ergebnis -->

## 2 · Wärmeverlust bestimmen

Die Reaktion an der Temperatur 80 °C ist der Wärmestrom durch die halbe
Scheibe mit 1000 mm Dicke. ANSYS zeigt sie mit Minus: den Wärmeverlust als
Betrag eingeben.

### Wärmeverlust des ganzen Rohrs je Meter in W/m

<div class="numeric-question" data-answer="19.48" data-tolerance="0.1" data-points="5" data-attempts="5" data-hints="Reaction Probe an der Temperatur 80 °C ablesen, den Betrag nehmen; Das Modell ist nur die rechte Hälfte des Rohrs; Thickness 1000 mm bei beiden Flächen?">
</div>

### Zum Nachdenken: Warum nicht einfach den PE-Mantel zur Dämmung zählen?

Im Modell fehlen Stahlrohr und PE-Mantel. Ein naheliegender Gedanke wäre, den
3,2 mm dicken PE-Mantel (λ = 0,4 W/(m·K), PUR 0,027 W/(m·K)) der Dämmung
zuzuschlagen, also den Ring bis Ø 200 mm zu zeichnen.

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

- **Reaktion an der Innenkante:** −9,74 W, der Betrag gilt für die halbe Scheibe mit 1000 mm Dicke
- **Wärmeverlust:** 2 · 9,74 = **19,5 W/m**, derselbe Wert wie im 3D-Stück (19,46 W). Das Halbmodell braucht dafür mit 50 mm nur rund 3 600 Elemente. Mit lokal 10 mm im Dämmring wie im Beispiel zur Vernetzung kommen 2 · 9,732 = 19,46 W/m und an der Innenkante höchstens 54,39 W/m² heraus, im 3D-Stück 19,46 W und 54,44 W/m²
- **Handrechnung:** 19,6 W/m, 0,6 % mehr. Sie nimmt das Erdreich unendlich ausgedehnt an, das Modell ist 6000 × 3000 mm groß (Rechnung unten)
- **PE-Mantel:** Er ist dünn und leitet mit λ = 0,4 W/(m·K) fast 15-mal besser als PUR. Als PUR gerechnet, wird aus 3,2 mm gut leitendem Kunststoff 3,2 mm Dämmung: Der Wärmeverlust sinkt auf 18,5 W/m, rund 5 % zu wenig. Den Platz einer weggelassenen Schicht übernimmt deshalb das Nachbarmaterial, das ihr in der Wärmeleitfähigkeit näher kommt, hier das Erdreich

</div>

??? info "Zum Nachrechnen: Wärmeverlust von Hand"
    Die Dämmung ist ein Hohlzylinder, das Erdreich ein Zylinder unter einer
    Oberfläche mit fester Temperatur. Beide liegen wie Widerstände in Reihe
    (siehe [Theorie](../01_Grundlagen/Abstraktionen.md#schichten-weglassen)):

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

Weiter mit dem [Beispiel rotationssymmetrisch: Pufferspeicher](Pufferspeicher.md).
