---
title: "Übung 2: Balkonplatte als Wärmebrücke"
---

# Übung 2: Balkonplatte als Wärmebrücke

Eine Balkonplatte aus Stahlbeton geht durch die gedämmte Außenwand nach
draußen. Beton leitet die Wärme rund 66-mal besser als die Dämmung: Die Platte
führt Wärme aus dem Haus ab wie die Rippe eines Kühlkörpers
([Praktikum 2, Übung 2](../../P2_Randbedingungen/03_Selbsttests/Uebung-2.md)).
Sie ist eine konstruktive [Wärmebrücke](../01_Grundlagen/Waermebruecken.md).
Wie viel Wärme verliert das Haus durch sie zusätzlich, und was bringt eine
thermische Trennung?

## Gegeben

<figure style="text-align:center;">
  <img src="../../images/p3_balkonplatte.excalidraw.png" alt="2D-Schnitt: Außenwand aus Kalksandstein 175 mm und EPS 140 mm, 1000 mm über und unter der Platte geschnitten; Stahlbetonplatte 200 mm dick, kragt 1500 mm aus und reicht 1000 mm in den Raum; in der Dämmebene der Dämmkörper 80 mm für Teil c; außen −5 °C, innen 20 °C" class="no-lightbox">
</figure>

- **Eben (2D)** wie im [Beispiel eben](../02_Vorzeigebeispiel/Fernwaermerohr_2D.md), mit den [drei Schritten für 2D](../01_Grundlagen/Abstraktionen.md#2d-in-ansys-drei-schritte): Skizze in der x-y-Ebene, Analysis Type 2D, Plane Stress mit **Thickness 1000 mm**. Das Ergebnis gilt je Meter Wand
- **Netz** global 25 mm (in Mechanical 0,025 m)
- **Dämmkörper** nur in c) mit $\lambda_{eq}$, in a), b), d) und e) aus Stahlbeton: Die Platte geht dann ungetrennt durch die Wand
- **Für ψ** (b und c): $U = 0{,}230\ \mathrm{W/(m^2\,K)}$ der ungestörten Wand aus der Handrechnung in [Praktikum 1](../../P1_Einfuehrung/02_Vorzeigebeispiel/Aussenwand/analytische-loesung.md), $l = 2{,}2\ \mathrm{m}$ die Höhe der Wand im Modell, außen gemessen ([Außenmaß](../01_Grundlagen/Waermebruecken.md#langenbezogener-warmedurchgangskoeffizient))

!!! warning "Annahmen im Modell"
    - **Schnitte** nach DIN EN ISO 10211 im Abstand 1000 mm, adiabat
    - **Innen überall** $R_{si} = 0{,}13\ \mathrm{m^2\,K/W}$, auch am Fußboden und an der Decke. Nach DIN EN ISO 6946 wären es dort 0,17 (Wärmestrom nach unten) und 0,10 m²·K/W (nach oben)

## Hinweise

??? tip "Hilfe: Geometrie erstellen"
    ![Skizze in SpaceClaim in der x-y-Ebene, nicht maßstäblich: Ursprung an der Außenfläche der Wand am unteren Schnitt; 1 EPS und 2 Kalksandstein je über und unter der Platte, 3 die Platte, 4 der Dämmkörper; Skizze beenden, sieben Teilflächen, jede mit Cut und Paste als eigene Fläche, dann Share Topology](../../images/p3_u2_geometrie.excalidraw.png){ .no-lightbox .off-glb }

    Skizze in der x-y-Ebene, der Ursprung liegt an der Außenfläche der Wand am unteren Schnitt: x zeigt in den Raum, y nach oben. Rechtecke als Breite × Höhe in mm ab der linken unteren Ecke:

    1. EPS **140 × 1000** ab (0; 0) und ab (0; 1200)
    2. Kalksandstein **175 × 1000** ab (140; 0) und ab (140; 1200)
    3. Platte **2815 × 200** ab (−1500; 1000)
    4. Dämmkörper **80 × 200** ab (60; 1000)
    5. `End Sketch Editing`: Es entstehen **sieben** Teilflächen, aber alle in **einer** Fläche im Strukturbaum und damit mit einem Material
    6. Jede Teilfläche einzeln anklicken, `Rechtsklick → Cut`, ins Leere `Rechtsklick → Paste`, bis im Strukturbaum **sieben** Flächen stehen
    7. `Design1` anklicken, bei **Share Topology** `Share`

??? tip "Hilfe: Dicke, Material und Randbedingungen"
    1. In Mechanical alle sieben Flächen im Strukturbaum markieren (die erste anklicken, die letzte mit `Umschalt`) und im Detailfenster **Thickness** 1000 mm (1 m) eintragen: Das gilt für alle markierten Flächen
    2. Das Material je Fläche zuweisen, die angeklickte Fläche leuchtet in der Grafik auf. In a), b) und d) bekommt auch der Dämmkörper **Stahlbeton**
    3. **Innen:** Auswahlfilter `Edge`, mit `Strg` die **vier** Kanten zum Raum anklicken (die Wand über und unter der Platte, Ober- und Unterseite der Platte im Raum), `Insert → Convection` mit **7,7** W/(m²·°C) und **20** °C
    4. **Außen:** genauso die **fünf** Kanten zur Außenluft (die Wand über und unter der Platte, Ober-, Unter- und Stirnseite der Balkonplatte), `Convection` mit **25** W/(m²·°C) und **−5** °C
    5. Die drei Schnitte bekommen keine Randbedingung

??? tip "Hilfe: Auswerten"
    1. Die Konvektion **innen** auf **Solution** ziehen (Reaction Probe): Mit der Dicke 1000 mm ist der Wärmestrom (**Heat**) der Wert je Meter Wand
    2. Für c) und d) die Analyse ohne Trennung duplizieren (`Rechtsklick` auf die Kopfzeile der Analyse → `Duplicate`). In der Kopie nur ändern, was die Frage verlangt
    3. Tiefste Temperatur innen: `Rechtsklick Solution → Insert → Thermal → Temperature`, als **Geometry** die vier Kanten zum Raum. Im Detailfenster steht dann das **Minimum**

<!-- Klicktest: Skizze aus sechs Rechtecken (entstehen sieben Flächen?), Cut und Paste je Fläche (sieben eigene Flächen? mehrere auf einmal?), Thickness und Assignment für mehrere Flächen auf einmal, Reaction Probe der Konvektion innen (Vorzeichen), Temperatur auf den vier Kanten zum Raum mit Minimum; Sollwerte seit 01.12. die ANSYS-Werte (vorher eigener Löser tools/sollwerte/p3_balkonplatte.py: 35,86; 0,928; 13,67; 0,747). Das Vollmodell nach der Hilfe ist in ANSYS noch nicht geklickt. ANSYS 2025 R2 (Felix 01.12.2026): a) 2 · 17,96 = 35,92 W/m (eigener Löser 35,91 W/m bei 25 mm, 35,86 bei 12,5 mm), damit ψ_e 0,931; c) mit Trennung 2 · 9,2512 = 18,50 W/m, damit ψ_e 0,234 (jeweils Halbmodell mit Symmetrie in der Plattenmitte, mal 2); d) mit innen 4 W/(m²·°C) T_si 13,656 °C, f_Rsi 0,746 (mit 7,7 wären es 15,298 °C) -->

## Gesucht

An der Konvektion innen geht die Wärme ins Modell, ANSYS zeigt die Reaktion dort positiv.

### a) Ohne Trennung: Betrag der Reaktion an der Konvektion innen in W/m

Das ist der Wärmestrom, der vom Raum durch Wand und Platte nach außen fließt, je Meter Wand.

<div class="numeric-question" data-answer="35.92" data-tolerance="0.7" data-points="5" data-attempts="5" data-hints="Reaction Probe der Konvektion innen ablesen; Konvektion innen auf vier Kanten, außen auf fünf, die Schnitte ohne Randbedingung?; Dämmkörper in a) aus Stahlbeton?; Thickness 1000 mm bei allen sieben Flächen?">
</div>

### b) Ohne Trennung: längenbezogener Wärmedurchgangskoeffizient $\psi_e$ in W/(m·K)

$\psi_e$ ist der Zuschlag der Wärmebrücke zur ungestörten Wand (siehe
[Wärmebrücken](../01_Grundlagen/Waermebruecken.md#langenbezogener-warmedurchgangskoeffizient)):

<figure style="text-align:center;">
  <img src="../../images/p3_psi_prinzip.excalidraw.png" alt="Links das 2D-Modell mit Balkonplatte, durch die zusätzlich Wärme fließt, rechts die ungestörte Wand mit derselben Höhe l außen gemessen; psi ist der Leitwert des 2D-Modells minus U mal l" class="no-lightbox">
</figure>

$$
\psi_e = \frac{\dot Q'}{T_i - T_e} - U\,l
$$

mit

- $\psi_e$: längenbezogener Wärmedurchgangskoeffizient, Längen außen gemessen, in W/(m·K)
- $\dot Q'$: Wärmestrom aus a) in W/m, die Reaktion an der Konvektion innen
- $T_i$, $T_e$: Lufttemperatur innen und außen in °C
- $U$: Wärmedurchgangskoeffizient der ungestörten Wand in W/(m²·K)
- $l$: Höhe der Wand im Modell, außen gemessen, in m

<div class="numeric-question" data-answer="0.931" data-tolerance="0.03" data-points="5" data-attempts="5" data-hints="Temperaturdifferenz 20 °C − (−5 °C) = 25 K; Wärmestrom aus a) durch 25 K teilen; Davon U · l = 0,230 · 2,2 abziehen">
</div>

### c) Mit Trennung: $\psi_e$ in W/(m·K)

Bei einer thermischen Trennung trägt ein **Kragplattenanschluss** die Platte:
Stahlstäbe führen durch einen Dämmkörper, der den Beton in der Dämmebene
ersetzt. Im Modell wird er ein
[Ersatzmaterial](../01_Grundlagen/Abstraktionen.md#ersatzmaterial): Nur der
Dämmkörper bekommt $\lambda_{eq} = 0{,}15\ \mathrm{W/(m\,K)}$, alles andere
bleibt wie in a).

<div class="numeric-question" data-answer="0.234" data-tolerance="0.02" data-points="5" data-attempts="5" data-hints="In der Kopie nur dem Dämmkörper das neue Material zuweisen; Reaktion an der Konvektion innen neu ablesen; ψ_e wie in b), U und l bleiben gleich">
</div>

### d) Optional: tiefste Temperatur der Innenoberfläche $T_{si}$ ohne Trennung in °C

Wie in [Praktikum 1, Übung 2](../../P1_Einfuehrung/03_Selbsttests/Uebung-2.md)
prüft DIN 4108-2 den Mindestwärmeschutz an der kältesten Stelle innen.

!!! warning "Neu rechnen: innen 4 statt 7,7 W/(m²·°C)"
    Für diesen Nachweis gilt innen $R_{si} = 0{,}25\ \mathrm{m^2\,K/W}$ statt 0,13, also
    $\alpha_i = 4\ \mathrm{W/(m^2\,K)}$. Die Analyse ohne Trennung duplizieren, in der Kopie
    bei der Konvektion innen **Film Coefficient 4** eintragen, lösen und dann die tiefste
    Temperatur auf den vier Kanten zum Raum ablesen.

<div class="numeric-question" data-answer="13.66" data-tolerance="0.15" data-points="5" data-attempts="5" data-hints="Kopie der Analyse ohne Trennung, bei der Konvektion innen 4 statt 7,7; Temperatur nur auf den vier Kanten zum Raum auswerten, das Minimum ablesen; Die kälteste Stelle liegt in der Ecke zwischen Wand und Platte">
</div>

### e) Optional: Temperaturfaktor $f_{Rsi}$ ohne Trennung

Mit $T_{si}$ aus d) wird der Mindestwärmeschutz mit dem Temperaturfaktor bewertet:

$$
f_{Rsi} = \frac{T_{si} - T_e}{T_i - T_e} \ge 0{,}70
$$

mit

- $f_{Rsi}$: Temperaturfaktor (1 = so warm wie die Raumluft, 0 = so kalt wie draußen)
- $T_{si}$: tiefste Temperatur der Innenoberfläche in °C
- $T_i$, $T_e$: Lufttemperatur innen und außen in °C

<div class="numeric-question" data-answer="0.746" data-tolerance="0.007" data-points="5" data-attempts="5" data-hints="Zähler: T_si − (−5 °C) = T_si + 5 K; Nenner: 20 °C − (−5 °C) = 25 K">
</div>

<div class="solution-images" markdown="1">

### Lösung

- a) Ohne Trennung fließen **35,9 W/m** vom Raum durch Wand und Platte nach außen. Die ungestörte Wand derselben Höhe verliert 0,230 · 2,2 · 25 = 12,7 W/m: Mit der Platte ist es fast dreimal so viel
- b) $\psi_e$ = 35,92/25 − 0,230 · 2,2 = 1,437 − 0,506 = **0,93 W/(m·K)**. Ein 5 m breiter Balkon verliert damit zusätzlich 0,93 · 5 · 25 = 116 W, so viel wie rund 20 m² der ungestörten Wand
- c) Mit Trennung fließen 18,5 statt 35,9 W/m. Der Zuschlag sinkt auf $\psi_e$ = **0,23 W/(m·K)**, 75 % weniger. Der Dämmkörper ist nur 80 mm breit, unterbricht aber den Beton, über den ohne Trennung die meiste Wärme abfließt
- Wie viel die Trennung bringt, hängt von den Stahlstäben ab: Je nach Tragstufe gibt ein Hersteller für diese Plattendicke $\lambda_{eq}$ = 0,08 bis 0,26 W/(m·K) an, $\psi_e$ liegt dann zwischen 0,12 und 0,36 W/(m·K)
- Das Ersatzmaterial kennt die einzelnen Stäbe nicht, nur ihre Wirkung im Mittel. Wenn der Wärmestrom gesucht ist, reicht das. Die Temperatur direkt an einem Stab zeigt es nicht
- d) Die kälteste Stelle liegt in der Ecke zwischen Wand und Platte: $T_{si}$ = **13,7 °C**
- Mit $R_{si}$ = 0,13 aus a) ist dieselbe Ecke 15,3 °C warm. Der größere Widerstand nach DIN 4108-2 macht die Oberfläche kälter, die Prüfung liegt damit auf der sicheren Seite
- e) $f_{Rsi}$ = (13,66 + 5)/25 = **0,75**. Ohne Trennung ist der Mindestwärmeschutz damit nur **knapp** erfüllt, mit Trennung deutlich (17,6 °C, $f_{Rsi}$ = 0,90)
- Mit $R_{si}$ = 0,13 an allen Innenflächen ist das Modell spiegelbildlich zur Mittelebene der Platte, ein Halbmodell wäre also erlaubt. Mit den Normwerten 0,17 am Fußboden und 0,10 an der Decke gilt das nicht mehr

In Wandschnitt 2D nachrechnen: [ohne Trennung](../../werkzeuge/wandschnitt.md#vorlage=balkonplatte){ target=_blank }, [mit Trennung](../../werkzeuge/wandschnitt.md#vorlage=balkonplatte-trennung){ target=_blank }

</div>
