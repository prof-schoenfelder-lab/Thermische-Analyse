---
title: "Vorzeigebeispiel: Fernwärmerohr"
icon: material/help-box
---

# Vorzeigebeispiel: Fernwärmerohr im Erdreich

<div class="task-tabs-src" data-tabs="Aufgabe=./|3D-Modell=3d-modell/|Netzstudie=netzstudie/|2D-Halbmodell=01-modell/" hidden></div>

Fernwärme bringt heißes Wasser vom Heizwerk zu den Häusern. Die Leitungen
liegen als **Kunststoffmantelrohre** im Erdreich: innen ein Stahlrohr für das
Wasser, darum eine dicke Dämmung aus PUR-Schaum, außen ein Mantel aus
Polyethylen (PE). Unterwegs geht ein Teil der Wärme ins Erdreich verloren. Wie
viel, entscheidet über die Dämmdicke und darüber, ob sich ein Wärmenetz lohnt.

!!! question "Die Aufgabe"
    Den **Wärmeverlust je Meter** eines Fernwärmerohrs im Erdreich bestimmen:

    - **Teil 1:** als 1 m langes **3D-Stück** rechnen und mit einer **Netzstudie** die richtige Netzgröße finden
    - **Teil 2:** dasselbe als **2D-Halbmodell** rechnen: gleicher Wärmeverlust mit einem Bruchteil der Elemente


## Gegeben

<figure style="text-align:center;">
  <img src="../../images/p3_fernwaermerohr.excalidraw.png" alt="Bodenblock 6 m mal 3 m mit dem Fernwärmerohr 0,9 m unter der Oberfläche, rechts das Rohr im Modell vergrößert" class="no-lightbox">
</figure>

- **Länge** in 3D 1000 mm, **Dicke** in 2D 1000 mm: Das Ergebnis gilt je Meter Rohr
- **Netz** in 3D aus der Netzstudie, in 2D global 50 mm

!!! warning "Annahmen im Modell"
    - **Nur die Dämmung:** Mit Stahlrohr und PE-Mantel läge der Wärmeverlust 0,2 % niedriger
    - **Wasser direkt an der Dämmung:** Der Wärmeübergang vom Wasser zum Stahl ist vernachlässigt
    - **Erdreich endlich:** Ein größerer Block ändert den Wärmeverlust um weniger als 1 %
    - **Oberfläche 10 °C:** wie in den Bezugsbedingungen der Hersteller

??? info "Wie ein Kunststoffmantelrohr aufgebaut ist"
    Das Rohr hier ist ein Einzelrohr DN 100 der Dämmserie 1 aus dem Katalog
    eines Herstellers (Logstor, 06/2025):

    | Schicht | Maße | Wärmeleitfähigkeit |
    |---|---|---|
    | Stahlrohr | Ø 114,3 mm × 3,6 mm | $\lambda = 50\ \mathrm{W/(m\,K)}$ |
    | Dämmung (PUR-Schaum) | bis Ø 193,6 mm | $\lambda = 0{,}027\ \mathrm{W/(m\,K)}$ |
    | PE-Mantel | Ø 200 mm × 3,2 mm | $\lambda = 0{,}4\ \mathrm{W/(m\,K)}$ |

    Im Modell steht nur die Dämmung. Stahlrohr und PE-Mantel tragen zusammen
    0,4 % zum Wärmewiderstand bei, siehe
    [Abstraktionen](../../01_Grundlagen/Abstraktionen.md#schichten-weglassen).

## Gesucht

1. Wärmeverlust je Meter Rohr in W/m
2. Vergleich mit der Handrechnung und mit der Angabe des Herstellers

??? info "Zum Nachrechnen: Wärmeverlust von Hand"
    Die Dämmung ist ein Hohlzylinder, das Erdreich ein Zylinder unter einer
    Oberfläche mit fester Temperatur. Beide liegen wie Widerstände in Reihe
    (siehe [Abstraktionen](../../01_Grundlagen/Abstraktionen.md#schichten-weglassen)):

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

    Die Dämmung trägt 87 % des Widerstands. Die Formel für das Erdreich gilt für
    ein unendlich ausgedehntes Erdreich. Der Hersteller gibt für dieses Rohr
    einen Wärmedurchgang von 0,271 W/(m·K) je Meter an (bei 0,6 m Überdeckung),
    bei 70 K also 19,0 W/m.

## Lösungswege

<div class="grid cards" markdown>

-   <a class="card-link" href="3d-modell/">
    __Teil 1 · 3D-Modell__: das Rohr als 1 m langes Stück aufbauen und lösen
    </a>

-   <a class="card-link" href="netzstudie/">
    __Teil 1 · Netzstudie__: Netzgröße einstellen und die richtige finden
    </a>

-   <a class="card-link" href="01-modell/">
    __Teil 2 · 2D-Halbmodell__: dasselbe Rohr im Querschnitt und nur zur Hälfte
    </a>

</div>
