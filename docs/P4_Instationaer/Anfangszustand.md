---
title: Anfangszustand
---

# Anfangszustand: Was war vor der Zeit 0?

Jede instationäre Rechnung braucht einen Anfangszustand: Welche Temperatur hat
jeder Punkt des Modells zur Zeit 0? ANSYS unterscheidet zwei Fälle:

- **`Uniform Temperature`:** Das ganze Modell hat dieselbe Temperatur
- **`Non-Uniform Temperature`:** Im Modell gibt es verschiedene Temperaturen

## Uniform Temperature: eine Temperatur für das ganze Modell {: #uniform }

Zum Beispiel, wenn ein Bauteil im Ofen durchgewärmt wurde und an der Luft
abkühlt, oder wenn Bauteile mit Raumtemperatur erwärmt werden.

<figure style="text-align:center;">
  <img src="../images/p4_start_uniform.excalidraw.png" alt="Links zwei Beispiele: Bauteil mit 600 °C aus dem Ofen gibt Wärme ab, Bauteil mit Raumtemperatur 20 °C nimmt Wärme auf. Rechts in ANSYS: unter Transient Thermal bei Initial Temperature die Einstellung Uniform Temperature mit dem Wert 600 °C oder 20 °C" class="no-lightbox">
</figure>

**In ANSYS:** In `Transient Thermal` bei `Initial Temperature` den Wert eintragen.
Voreingestellt sind 22 °C.

## Non-Uniform Temperature: verschiedene Temperaturen im Modell {: #non-uniform }

Den Anfangszustand liefert eine **stationäre Rechnung** desselben Modells. Ihre
Randbedingungen legen fest, welche Temperaturen zur Zeit 0 herrschen:

- **Ein Körper hat überall dieselbe Temperatur:** Er bekommt genau diese als Randbedingung Temperatur. So erhält jeder Körper seinen eigenen Wert
- **In einem Körper gibt es einen Temperaturverlauf:** Alle Randbedingungen setzen, die vor der Zeit 0 galten. Den Verlauf rechnet ANSYS daraus aus

<figure style="text-align:center;">
  <img src="../images/p4_start_faelle.excalidraw.png" alt="Links konstante Temperatur je Körper: Tee 90 °C in einer Tasse mit 20 °C, in Steady-State Thermal bekommen beide Körper ihre Temperatur als Randbedingung. Rechts Temperaturverlauf im Körper: Wand am Ende der Nacht, innen 18,3 °C, außen 12,5 °C, in Steady-State Thermal innen und außen die Konvektion der Nacht" class="no-lightbox">
</figure>

**In ANSYS:**

1. `Steady-State Thermal` mit diesen Randbedingungen lösen
2. Im Projektmenü `Transient Thermal` aus der Toolbox auf die Zelle **Solution** der `Steady-State Thermal` ziehen. Bei `Initial Temperature` steht dann `Non-Uniform Temperature`
3. In `Transient Thermal` die Randbedingungen für den eigentlichen Vorgang setzen. Die Temperaturen von Tee und Tasse hier nicht noch einmal vorgeben, sonst bleibt der Tee immer 90 °C heiß

<figure style="text-align:center;">
  <img src="../images/p4_start_wege.excalidraw.png" alt="Steady-State Thermal und Transient Thermal im Projektmenü, Solution der stationären Analyse ist mit dem Setup der instationären verknüpft. Im Strukturbaum steht die stationäre Analyse darüber, bei Initial Temperature steht Non-Uniform Temperature mit Steady-State Thermal als Quelle" class="no-lightbox">
</figure>

**Selbst rechnen:** im [Beispiel](02_Vorzeigebeispiel/Betonwand_Anfangszustand.md) mit dem Start aus einer stationären Nacht.

## Sonderfall: Der Anfangszustand ist unbekannt {: #unbekannt }

Bei einer Außenwand ändern sich Sonne und Außenluft ständig. Sie ist nie
stationär und trägt die vergangenen Tage in sich. Was ein falsch angenommener
Start ausmacht, zeigt der [Tagesverlauf](Tagesverlauf.md), einmal mit Start
überall 20 °C und einmal mit 12 °C:

<div class="wandverlauf" data-art="start"></div>

- **Am ersten Tag bestimmt der Start das Ergebnis:** innen am Mittag 20,0 °C oder 16,8 °C
- **Mit jedem Tag verliert er sich:** Unterschied innen nach einem Tag 0,7 K, nach zwei Tagen 0,08 K

!!! success "Erkenntnis"
    Wenn der Anfangszustand unbekannt ist:

    - **Randbedingungen wiederholen sich** (wie beim Tagesverlauf): so viele Tage vorweg rechnen, bis sich der Verlauf wiederholt
    - **Einmaliger Vorgang:** mit einem zweiten Start rechnen und angeben, wie stark das Ergebnis davon abhängt

    Wie lange ein Bauteil seinen Start behält, hängt von Material, Dicke und
    Wärmeübergang ab. Die zwei Tage gelten nur für diese Betonwand.

**Selbst rechnen:** in [Übung 3](03_Selbsttests/Uebung-3.md) mit drei Tagen und zwei Starts.
