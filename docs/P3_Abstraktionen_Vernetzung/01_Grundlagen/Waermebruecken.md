---
title: Wärmebrücken
---

# Wärmebrücken: Wo geht mehr Wärme verloren?

Eine **Wärmebrücke** ist eine Stelle in der Gebäudehülle, an der mehr Wärme
verloren geht als durch die ungestörte Wand daneben. Innen wird es dort
kälter. Diese Seite zeigt, wie man eine Wärmebrücke nach Norm modelliert und
mit zwei Kennwerten bewertet.

<figure style="text-align:center;">
  <img src="../../images/p3_wb_arten.excalidraw.png" alt="Links eine Außenecke im Grundriss: an der Ecke fächert der Wärmestrom nach außen auf; rechts eine Balkonplatte im Schnitt, die durch die Dämmung geht und viel Wärme nach außen leitet; die kälteste Stelle innen liegt jeweils in der Ecke" class="no-lightbox">
</figure>

- **Geometrisch:** z. B. eine Gebäudeecke wie in
  [Praktikum 1, Übung 2](../../P1_Einfuehrung/03_Selbsttests/Uebung-2.md)
- **Konstruktiv:** z. B. eine Balkonplatte aus Stahlbeton wie in
  [Übung 2](../03_Selbsttests/Uebung-2.md)

Zwei Folgen, zwei Kennwerte und deshalb zwei Rechnungen mit verschiedenem
Wärmeübergang innen:

| Folge | Kennwert | innen |
|---|---|---|
| mehr Wärmeverlust | $\psi$ | $R_{si} = 0{,}13\ \mathrm{m^2\,K/W}$ an Wänden (DIN EN ISO 6946) |
| kalte Stelle innen, Gefahr von Schimmel | $f_{Rsi}$ | $R_{si} = 0{,}25\ \mathrm{m^2\,K/W}$ (DIN 4108-2) |

## Das Modell nach DIN EN ISO 10211

<figure style="text-align:center;">
  <img src="../../images/p3_wb_modell.excalidraw.png" alt="2D-Schnitt durch Wand und Balkonplatte: die Wärmebrücke in der Mitte, Wand und Platte im Abstand d_min geschnitten, die Schnitte adiabat; außen R_se = 0,04 m²·K/W, innen R_si je nach Kennwert; d_min ist der größere Wert von 1 m und der dreifachen Dicke des Bauteils" class="no-lightbox">
</figure>

- **Schnitte im Abstand $d_\mathrm{min}$:** Liegt eine Symmetrieebene näher,
  darf dort geschnitten werden
- **Schnitte ohne Randbedingung (adiabat):** In diesem Abstand fließt die
  Wärme wie in der ungestörten Wand quer durch das Bauteil, nicht über den
  Schnitt
- **Innen und außen Konvektion** mit $\alpha = 1/R_s$ aus den
  [Normwerten der Bauphysik](../../P2_Randbedingungen/01_Grundlagen/Konvektion.md#normwerte-der-bauphysik-enthalten-strahlung)
- **Verwickelte Bauteile** wie ein Kragplattenanschluss als
  [Ersatzmaterial](Abstraktionen.md#ersatzmaterial)

mit

- $d_\mathrm{min}$: Mindestabstand der Schnitte von der Wärmebrücke in m
- $R_s$: Wärmeübergangswiderstand in m²·K/W, $R_{si}$ innen und $R_{se}$ außen
- $\alpha$: Wärmeübergangskoeffizient in W/(m²·K)

## Längenbezogener Wärmedurchgangskoeffizient ψ

<figure style="text-align:center;">
  <img src="../../images/p3_psi_prinzip.excalidraw.png" alt="Links das 2D-Modell mit Balkonplatte, durch die zusätzlich Wärme fließt, rechts die ungestörte Wand mit derselben Höhe l außen gemessen; psi ist der Leitwert des 2D-Modells minus U mal l" class="no-lightbox">
</figure>

$\psi$ ist der Zuschlag der Wärmebrücke: der Leitwert des Modells minus dem der
ungestörten Wand, also ein Wärmestrom je Meter und je Kelvin.

$$
\psi = L_{2D} - \sum_j U_j\,l_j
\qquad\text{mit}\qquad
L_{2D} = \frac{\dot Q'}{T_i - T_e}
$$

mit

- $\psi$: längenbezogener Wärmedurchgangskoeffizient in W/(m·K)
- $L_{2D}$: thermischer Leitwert des ebenen 2D-Modells in W/(m·K), der Wärmestrom je
  Meter und je Kelvin Temperaturdifferenz
- $\dot Q'$: Wärmestrom durch das ebene 2D-Modell in W/m, die Reaktion an der
  Konvektion innen mit der Dicke 1000 mm
- $T_i$, $T_e$: Lufttemperatur innen und außen in °C
- $U_j$: Wärmedurchgangskoeffizient des ungestörten Bauteils $j$ in W/(m²·K),
  aus der Handrechnung wie in
  [Praktikum 1](../../P1_Einfuehrung/02_Vorzeigebeispiel/Aussenwand/analytische-loesung.md)
- $l_j$: Länge in m, über die $U_j$ im Modell gilt

Dazu:

- **Eine Innentemperatur:** Die Formel für $L_{2D}$ gilt, wenn alle Räume im
  Modell dieselbe Lufttemperatur haben
- **Außenmaß:** Die Längen $l_j$ misst man wie die Flächen im
  Wärmeschutznachweis, in Deutschland mit den Außenmaßen der Gebäudehülle. Das
  Ergebnis heißt dann $\psi_e$ (e für external)
- **Im ganzen Gebäude** verliert die Wärmebrücke zusätzlich
  $\dot Q_\mathrm{WB} = \psi \cdot l_\mathrm{WB} \cdot (T_i - T_e)$, mit dem
  Wärmestrom $\dot Q_\mathrm{WB}$ in W und der Länge $l_\mathrm{WB}$ der
  Wärmebrücke in m, z. B. der Breite des Balkons

## Temperaturfaktor f<sub>Rsi</sub>

<figure style="text-align:center;">
  <img src="../../images/p3_frsi.excalidraw.png" alt="Skala von −5 °C außen (Temperaturfaktor 0) bis 20 °C innen (1); unter 0,70, also unter 12,5 °C, ist es zu kalt und es droht Schimmel, ab 0,70 ist der Mindestwärmeschutz erfüllt" class="no-lightbox">
</figure>

Wie in [Praktikum 1, Übung 2](../../P1_Einfuehrung/03_Selbsttests/Uebung-2.md)
fordert DIN 4108-2 als Mindestwärmeschutz bei 20 °C innen und −5 °C außen:

$$
f_{Rsi} = \frac{T_{si} - T_e}{T_i - T_e} \ge 0{,}70
$$

mit

- $f_{Rsi}$: Temperaturfaktor
- $T_{si}$: tiefste Temperatur der Innenoberfläche in °C
- $T_i$, $T_e$: Lufttemperatur innen und außen in °C

!!! warning "Innen 0,25 statt 0,13 m²·K/W"
    In ANSYS ist das innen eine Konvektion mit
    $\alpha = 1/R_{si} = 4\ \mathrm{W/(m^2\,K)}$. Der größere Widerstand bildet
    ab, dass in Ecken und hinter Möbeln weniger Wärme an die Oberfläche kommt.
    Die Oberfläche wird dadurch kälter, die Prüfung liegt auf der sicheren
    Seite.

## Quellen

- DIN EN ISO 10211: Wärmebrücken im Hochbau, Wärmeströme und Oberflächentemperaturen, detaillierte Berechnungen (Ausschnitt, Schnitte, ψ)
- DIN EN ISO 6946: Bauteile, Wärmedurchlasswiderstand und Wärmedurchgangskoeffizient (Wärmeübergangswiderstände)
- DIN 4108-2: Wärmeschutz und Energie-Einsparung in Gebäuden, Mindestanforderungen an den Wärmeschutz (Temperaturfaktor)
