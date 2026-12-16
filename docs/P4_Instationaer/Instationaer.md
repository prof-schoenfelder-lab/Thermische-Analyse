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

Die Wand hat überall 20 °C, dann scheint die Sonne auf die Außenseite und
bleibt gedanklich stehen. Die Animation zeigt, wie die Wärme in die Wand
eindringt: links der Schnitt durch die Wand, rechts die beiden Oberflächen
über die Zeit.

## Der Weg zum stationären Zustand

<div class="wandverlauf" data-art="fest"></div>

- **Die Wand speichert Wärme:** Sie wird von außen nach innen warm, außen schnell, innen erst nach rund 4 Stunden
- **Wenn die Randbedingungen lange genug gleich bleiben**, läuft die Temperatur auf den stationären Wert zu. Bei dieser Wand dauert das gut zwei Tage, dann fehlen außen und innen weniger als 0,1 K

!!! success "Erkenntnis"
    Wenn der Vorgang kürzer dauert als der Weg zum stationären Zustand,
    reicht die stationäre Rechnung nicht: Nach 4 Stunden Sonne ist die
    Innenseite erst 20,1 °C warm, stationär wären es 25,1 °C.

Dass die Sonne tagelang stehen bleibt, ist ein Gedankenversuch. Was bei einem
echten Tagesverlauf passiert, zeigt [Stufe 2](Tagesverlauf.md).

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

Zusätzlich Dichte (`Density`, Gruppe `Physical Properties`) und spezifische Wärmekapazität (`Specific Heat Constant Pressure`, Gruppe `Thermal`): Sie legen fest, wie viel Wärme das Material speichert
</div>
<div class="nz-bild" markdown>
![Engineering Data, beim Beton sind Density mit 2300 kg/m³ und Specific Heat Constant Pressure mit 780 J/(kg·K) markiert](images/p4_neu_2.png){ .no-lightbox .off-glb }
</div>
</div>
<div class="nz-zeile" markdown>
<div class="nz-nr">3</div>
<div class="nz-text" markdown>
Anfangszustand
{: .nz-titel }

Die Temperatur zur Zeit 0, in zwei Varianten: überall gleich (`Uniform Temperature`, voreingestellt mit 22 °C) oder ungleichmäßig (`Non-Uniform Temperature`). Mehr dazu in [Stufe 3](Anfangszustand.md)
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
Randbedingungen
{: .nz-titel }

Sie dürfen sich jetzt mit der Zeit ändern, zum Beispiel die Sonne im Tagesverlauf. Hier bleiben sie gleich, wie man einen Verlauf eingibt, zeigt [Stufe 2](Tagesverlauf.md)
</div>
<div class="nz-bild" markdown>
![Strukturbaum, die zwei Konvektionen und die Wärmestromdichte sind markiert](images/p4_neu_6.png){ .no-lightbox .off-glb }
</div>
</div>
<div class="nz-zeile" markdown>
<div class="nz-nr">6</div>
<div class="nz-text" markdown>
Auswerten
{: .nz-titel }

Ergebnis zu einem Zeitpunkt oder als Verlauf über die Zeit
</div>
<div class="nz-bild" markdown>
![Ergebnis Temperatur außen unter Solution, darunter das Fenster Graph mit dem Verlauf über 14400 s](images/p4_neu_5.png){ .no-lightbox .off-glb }
</div>
</div>
</div>

Geometrie, Materialzuweisung und Netz bleiben wie bisher.
Alles, was Rechenzeit spart, zahlt sich jetzt mehrfach aus: Jeder Zeitschritt
ist eine eigene Rechnung, deshalb wenn möglich in 2D und mit Symmetrie
(siehe [Praktikum 3](../P3_Abstraktionen_Vernetzung/01_Grundlagen/Abstraktionen.md)).

**Selbst rechnen:** im [Beispiel](02_Vorzeigebeispiel/Betonwand.md) an der Betonwand in der Sonne.
