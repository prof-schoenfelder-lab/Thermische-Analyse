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

Die Wand hat überall 20 °C, dann scheint die Sonne auf die Außenseite. Die
Animation darunter zeigt, wie die Wärme in die Wand eindringt: links der
Schnitt durch die Wand, rechts die beiden Oberflächen über die Zeit. Der
Schalter wechselt zwischen dem Gedankenversuch und einem echten Tagesverlauf.

## Stationär wird es draußen fast nie

<div class="wandverlauf"></div>

- **Gedankenversuch, die Sonne bleibt stehen:** Die Wand wird von außen nach innen warm, außen schnell, innen erst nach rund 4 Stunden. Bis zum stationären Zustand vergehen rund drei Tage
- **Wirklichkeit, Sonne und Außenluft im Tagesverlauf** (nachts 12 °C, mittags 20 °C): Die Wand läuft den Randbedingungen hinterher. Außen wird sie höchstens 39 °C warm, 40 Minuten nach dem höchsten Sonnenstand. Innen kommt das Maximum erst rund 9 Stunden später an
- **Am Morgen ist die Wand nicht gleichmäßig warm:** außen 13 °C, innen 20 °C. Ab dem dritten Tag wiederholt sich der Verlauf, der Start ist dann vergessen

!!! success "Erkenntnis"
    Wenn sich die Randbedingungen schneller ändern, als das Bauteil ihnen
    folgen kann, gibt es keinen stationären Zustand. Die stationäre Rechnung
    liefert dann nur einen Grenzwert, der nie erreicht wird (hier 42 °C außen
    und 25 °C innen). Wann und wie warm es wirklich wird, zeigt nur die
    instationäre Rechnung.

## Was gegenüber der stationären Rechnung neu ist

<div class="nz-liste" markdown>
<div class="nz-zeile" markdown>
<div class="nz-nr">1</div>
<div class="nz-text" markdown>
Analyse
{: .nz-titel }

`Transient Thermal` statt `Steady-State Thermal`
</div>
<div class="nz-bild" markdown>
![Projektmenü von Workbench, das System Transient Thermal ist markiert](images/p4_neu_1.png){ .no-lightbox .off-glb }
</div>
</div>
<div class="nz-zeile" markdown>
<div class="nz-nr">2</div>
<div class="nz-text" markdown>
Material
{: .nz-titel }

Zusätzlich Dichte und spezifische Wärmekapazität: Sie legen fest, wie viel Wärme das Material speichert
</div>
<div class="nz-bild" markdown>
![Engineering Data, beim Beton sind Density mit 2300 kg/m³ und Specific Heat mit 780 J/(kg·K) markiert](images/p4_neu_2.png){ .no-lightbox .off-glb }
</div>
</div>
<div class="nz-zeile" markdown>
<div class="nz-nr">3</div>
<div class="nz-text" markdown>
Anfangszustand
{: .nz-titel }

Die Temperatur zur Zeit 0, in zwei Varianten: überall gleich (`Uniform Temperature`, voreingestellt mit 22 °C) oder ungleichmäßig (`Non-Uniform Temperature`). Mehr dazu [weiter unten](#welche-anfangstemperatur)
</div>
<div class="nz-bild" markdown>
![Strukturbaum mit Initial Temperature, im Detailfenster der Wert 20 °C](images/p4_neu_3.png){ .no-lightbox .off-glb }
</div>
</div>
<div class="nz-zeile" markdown>
<div class="nz-nr">4</div>
<div class="nz-text" markdown>
Zeit
{: .nz-titel }

Endzeit und Zeitschritt
</div>
<div class="nz-bild" markdown>
![Strukturbaum mit Analysis Settings, im Detailfenster Step End Time 14400 s, Auto Time Stepping Off und Time Step 20 s](images/p4_neu_4.png){ .no-lightbox .off-glb }
</div>
</div>
<div class="nz-zeile" markdown>
<div class="nz-nr">5</div>
<div class="nz-text" markdown>
Auswerten
{: .nz-titel }

Ergebnis zu einem Zeitpunkt oder als Verlauf über die Zeit
</div>
<div class="nz-bild" markdown>
![Ergebnis Temperatur außen unter Solution, darunter das Fenster Graph mit dem Verlauf über 14400 s](images/p4_neu_5.png){ .no-lightbox .off-glb }
</div>
</div>
<div class="nz-zeile" markdown>
<div class="nz-nr">6</div>
<div class="nz-text" markdown>
Randbedingungen
{: .nz-titel }

Sie dürfen sich jetzt mit der Zeit ändern, zum Beispiel die Sonne im Tagesverlauf. Hier bleiben sie gleich, mehr im nächsten Praktikum
</div>
<div class="nz-bild" markdown>
![Strukturbaum, die zwei Konvektionen und die Wärmestromdichte sind markiert](images/p4_neu_6.png){ .no-lightbox .off-glb }
</div>
</div>
</div>

Geometrie, Materialzuweisung und Netz bleiben wie bisher.
Alles, was Rechenzeit spart, zahlt sich jetzt mehrfach aus: Jeder Zeitschritt
ist eine eigene Rechnung, deshalb wenn möglich in 2D und mit Symmetrie
(siehe [Praktikum 3](../P3_Abstraktionen_Vernetzung/01_Grundlagen/Abstraktionen.md)).

## Welche Anfangstemperatur?

Jede instationäre Rechnung braucht einen Anfangszustand, und der ist eine
Annahme. Wie viel von ihr abhängt, zeigt dieselbe Betonwand mit zwei Starts,
tagsüber mit Sonne und 12 °C Außenluft:

<div class="wandverlauf" data-art="start"></div>

- **Wenn die Wand vorher überall 20 °C hatte**, gibt sie nach 4 Stunden Sonne schon etwas Wärme an den Raum ab
- **Wenn vorher eine kalte Nacht war**, ist sie außen kälter als innen gestartet. Nach denselben 4 Stunden ist die Innenseite erst 18,4 °C warm und nimmt dem Raum Wärme weg, noch rund 10 Stunden lang

!!! success "Erkenntnis"
    Wenn der Vorgang kürzer dauert als der Weg zum stationären Zustand,
    bestimmt der Anfangszustand das Ergebnis. Außen verliert er sich in
    Stunden, innen erst nach rund einem Tag. Zuerst also überlegen, was vor
    der Zeit 0 war: Stand das Bauteil lange in gleichmäßiger Umgebung, oder
    ist schon Wärme hindurchgeflossen?

### So gibt man den Anfangszustand in ANSYS vor

<figure style="text-align:center;">
  <img src="../images/p4_start_wege.excalidraw.png" alt="Zwei Wege zur Anfangstemperatur in ANSYS: Weg 1, Transient Thermal allein mit Initial Temperature, der Start ist eine Temperatur für die ganze Wand; Weg 2, erst Steady-State Thermal stationär lösen, ihr Ergebnis wird der Start der Transient Thermal, der Start ist ein Temperaturverlauf in der Wand" class="no-lightbox">
</figure>

- **Weg 1, `Transient Thermal` allein:** Bei `Initial Temperature` lässt sich nur **eine** Temperatur eintragen (`Uniform Temperature`). Sie gilt für das ganze Modell
- **Weg 2, `Steady-State Thermal` davor:** Einen ungleichmäßigen Start (`Non-Uniform Temperature`) gibt es nur als Ergebnis einer stationären Rechnung desselben Modells, die mit der instationären verknüpft ist. Von Hand eintragen lässt sich ein Temperaturverlauf nicht

Auch Weg 2 bleibt eine Näherung: Eine echte Wand ist nie stationär, sie trägt
die vergangenen Tage in sich. Wer den Start nicht kennt, rechnet deshalb ein
paar Tage vorweg: Im [Tagesverlauf oben](#stationar-wird-es-drauen-fast-nie)
wiederholt sich der Verlauf ab dem dritten Tag, der Start spielt dann keine
Rolle mehr.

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
