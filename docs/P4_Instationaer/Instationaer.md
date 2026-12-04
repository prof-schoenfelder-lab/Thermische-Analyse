---
title: Instationär rechnen
---

# Instationär rechnen: Temperatur im Zeitverlauf

Bisher war jede Rechnung **stationär**: Sie zeigt den Zustand, der sich nach
langer Zeit einstellt. Eine **instationäre** Rechnung (in ANSYS: transient)
zeigt den Weg dorthin, also die Temperatur zu jedem Zeitpunkt.

## Das Beispiel: Betonwand in der Sonne

<figure style="text-align:center;">
  <img src="../images/p4_betonwand.excalidraw.png" alt="Schnitt durch eine 300 mm dicke Betonwand, innen links, außen rechts: Start überall 20 °C; innen Raumluft 20 °C mit α = 8 W/(m²·K); außen Sonne 700 W/m² und Außenluft 20 °C mit α = 30 W/(m²·K)" class="no-lightbox">
</figure>

Die Wand hat überall 20 °C, dann scheint die Sonne auf die Außenseite. Das
Diagramm darunter zeigt, wie sich die Temperatur der beiden Oberflächen in den
ersten 4 Stunden ändert.

## Der Weg zum stationären Zustand

<figure style="text-align:center;">
  <img src="../images/p4_zeitverlauf.excalidraw.png" alt="Temperatur der Außen- und der Innenoberfläche einer Betonwand über 4 Stunden Sonne: außen steigt sie von 20 auf 39,4 °C, innen bleibt sie bei 20,1 °C; der stationäre Wert außen von 42,0 °C wird erst nach Tagen erreicht; eingezeichnet sind Anfangstemperatur, Zeitschritte und Endzeit" class="no-lightbox">
</figure>

- **Die Wand speichert Wärme:** Sie wird erst nach und nach warm, außen schnell, innen fast gar nicht
- **Wenn die Randbedingungen lange genug gleich bleiben**, läuft die Temperatur auf den stationären Wert zu. Bei der Betonwand dauert das rund drei Tage
- **Im Tagesverlauf wird der stationäre Zustand deshalb nie erreicht:** Wer nur stationär rechnet, bekommt für die Innenseite 25,1 °C statt 20,1 °C nach 4 h

## Was gegenüber der stationären Rechnung neu ist

| Schritt | Neu |
|---|---|
| Analyse | `Transient Thermal` statt `Steady-State Thermal` |
| Material | zusätzlich **Dichte** $\rho$ und **spezifische Wärmekapazität** $c$: Sie legen fest, wie viel Wärme das Material speichert |
| Anfangszustand | **Anfangstemperatur** zur Zeit 0 (`Initial Temperature`), in diesem Praktikum überall gleich |
| Lösen | **Endzeit** und **Zeitschritt** (`Analysis Settings`) |
| Auswerten | Ergebnisse zu einem **Zeitpunkt** oder als **Verlauf über die Zeit** |

Geometrie, Materialzuweisung, Netz und Randbedingungen bleiben wie bisher.
Alles, was Rechenzeit spart, zahlt sich jetzt mehrfach aus: Jeder Zeitschritt
ist eine eigene Rechnung, deshalb wenn möglich in 2D und mit Symmetrie
(siehe [Praktikum 3](../P3_Abstraktionen_Vernetzung/01_Grundlagen/Abstraktionen.md)).

## Ein Zeitschritt von Hand

In jedem Zeitschritt stellt ANSYS für jedes Element eine Energiebilanz auf:
Was mehr hinein- als hinausfließt, wird gespeichert und macht das Element wärmer.

$$
\rho\, c\, V\, \frac{T_\mathrm{neu} - T_\mathrm{alt}}{\Delta t} = \dot Q_\mathrm{zu} - \dot Q_\mathrm{ab}
$$

- $\rho$: Dichte in kg/m³
- $c$: spezifische Wärmekapazität in J/(kg·K)
- $V$: Volumen in m³
- $T_\mathrm{alt}$, $T_\mathrm{neu}$: Temperatur am Anfang und am Ende des Zeitschritts
- $\Delta t$: Zeitschritt in s
- $\dot Q_\mathrm{zu}$, $\dot Q_\mathrm{ab}$: zu- und abfließender Wärmestrom in W

??? example "Mit Zahlen: die Betonwand als ein einziges Element, ein Zeitschritt von 1 h"
    Je m² Wandfläche, Daten wie im [Beispiel](02_Vorzeigebeispiel/Betonwand.md):

    - **Speicher:** $\rho\, c\, d = 2300 \cdot 780 \cdot 0{,}3\ \mathrm{J/(m^2\,K)} = 538\,200\ \mathrm{J/(m^2\,K)}$
    - **Hinein:** Sonne 700 W/m²
    - **Hinaus:** Konvektion außen und innen, zusammen $(30 + 8)\ \mathrm{W/(m^2\,K)} \cdot (T_\mathrm{neu} - 20\ \mathrm{°C})$. ANSYS rechnet die Wärmeströme mit der neuen Temperatur

    $$
    538\,200 \cdot \frac{T_\mathrm{neu} - 20}{3600} = 700 - 38 \cdot (T_\mathrm{neu} - 20)
    \quad\Rightarrow\quad T_\mathrm{neu} = 20 + \frac{700}{149{,}5 + 38} = 23{,}7\ \mathrm{°C}
    $$

    mit $d = 0{,}3$ m: Wanddicke.

    Ein einziges Element kennt nur eine Temperatur für die ganze Wand: 23,7 °C.
    Mit 60 Elementen über die Dicke und 180 Zeitschritten zeigt ANSYS nach 1 h
    außen 36,1 °C und innen 20,0 °C. Erst viele Elemente und viele Zeitschritte
    geben den Verlauf wieder.

**Selbst rechnen:** im [Beispiel](02_Vorzeigebeispiel/Betonwand.md) an der Betonwand in der Sonne.
