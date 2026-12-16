---
title: Anfangszustand
---

# Anfangszustand: Was war vor der Zeit 0?

Jede instationäre Rechnung braucht einen Anfangszustand: Welche Temperatur hat
jeder Punkt des Modells zur Zeit 0? Ein Bauteil, das im Ofen durchgewärmt
wurde, ist überall gleich heiß. Heißer Tee und kalte Tasse haben dagegen zwei
Temperaturen.

<figure style="text-align:center;">
  <img src="../images/p4_start_faelle.excalidraw.png" alt="Drei Fälle für die Temperatur zur Zeit 0. Überall gleich: ein Bauteil kommt mit 600 °C aus dem Ofen und kühlt ab oder wird von 20 °C aus erwärmt; Weg 1, nur Transient Thermal mit Initial Temperature 600 °C oder 20 °C. Jeder Körper anders: heißer Tee 90 °C in kalter Tasse 20 °C; Weg 2, Steady-State Thermal davor mit Temperature je Körper. Verlauf im Bauteil: Außenwand nach langer Nacht, innen 18,3 °C, außen 12,5 °C; Weg 2 mit den Randbedingungen von vorher" class="no-lightbox">
</figure>

## So gibt man den Anfangszustand in ANSYS vor

<figure style="text-align:center;">
  <img src="../images/p4_start_wege.excalidraw.png" alt="Zwei Wege zur Anfangstemperatur in ANSYS: Weg 1, Transient Thermal allein mit Initial Temperature, der Start ist eine Temperatur für die ganze Wand; Weg 2, erst Steady-State Thermal stationär lösen, ihr Ergebnis wird der Start der Transient Thermal, der Start ist ein Temperaturverlauf in der Wand" class="no-lightbox">
</figure>

- **Weg 1, `Transient Thermal` allein:** Bei `Initial Temperature` lässt sich nur **eine** Temperatur eintragen (`Uniform Temperature`). Sie gilt für das ganze Modell
- **Weg 2, `Steady-State Thermal` davor:** Im Projektmenü `Transient Thermal` aus der Toolbox auf die Zelle **Solution** der `Steady-State Thermal` ziehen. Ihr Ergebnis wird damit der Start (`Non-Uniform Temperature`)

Die stationäre Rechnung in Weg 2 hat je nach Fall eine andere Aufgabe:

- **Jeder Körper anders:** Sie verteilt nur die Temperaturen. In `Steady-State Thermal` jedem Körper mit `Temperature` seinen Wert geben. In `Transient Thermal` diese Vorgabe nicht wiederholen, sonst bleibt der Tee für immer 90 °C heiß
- **Verlauf im Bauteil:** Sie rechnet den Zustand vor der Zeit 0 aus, mit den Randbedingungen, die bis dahin galten

## Wenn der Anfangszustand unbekannt ist

Oft ist der Anfangszustand klar, dann reicht eine Rechnung. Bei einer Außenwand
ist er es nicht: Sonne und Außenluft ändern sich ständig, die Wand ist nie
stationär und trägt die vergangenen Tage in sich. Wie viel das ausmacht, zeigt
der Tagesverlauf aus [Stufe 2](Tagesverlauf.md) mit zwei naheliegenden Starts:
überall 20 °C wie die Raumluft oder überall 12 °C wie die Nachtluft.

<div class="wandverlauf" data-art="start"></div>

- **Am ersten Tag bestimmt der Start das Ergebnis:** Am Mittag ist die Innenseite je nach Start 20,0 °C oder 16,8 °C warm, gut 3 K Unterschied. Außen ist es nur 1 K
- **Mit jedem Tag verliert er sich:** Bei dieser Wand liegen die beiden Rechnungen nach einem Tag innen noch 0,7 K auseinander, nach zwei Tagen 0,08 K, nach drei Tagen 0,01 K
- **Richtig ist keiner der beiden Starts:** Am Morgen des dritten Tages ist die Wand innen knapp 20 °C und außen 13 °C warm, also weder überall 20 °C noch überall 12 °C

!!! success "Erkenntnis"
    Zuerst überlegen, was vor der Zeit 0 war.

    - **Anfangszustand bekannt** (wie beim Bauteil aus dem Ofen oder bei der Teetasse): mit Weg 1 oder Weg 2 vorgeben, eine Rechnung reicht
    - **Unbekannt, Randbedingungen wiederholen sich** (wie beim Tagesverlauf): so viele Tage vorweg rechnen, bis sich der Verlauf wiederholt
    - **Unbekannt, einmaliger Vorgang:** den Start ändern und angeben, wie stark das Ergebnis davon abhängt

!!! warning "Die Zahlen gelten für diese Wand, nicht für jedes Bauteil"
    - **Zwei Tage bis zum Vergessen (Unterschied unter 0,1 K), 9 Stunden Verzug:** Das sind Werte für 300 mm Beton mit genau diesen Randbedingungen. Wie schnell ein Bauteil folgt und wie lange es seinen Start behält, hängt von Material, Dicke und Wärmeübergang ab
    - **Zum Vergleich aus diesem Praktikum:** Bis sie eingeschwungen sind, braucht die Oberfläche einer Dämmung Minuten, der Estrich einer Fußbodenheizung Stunden und die Betonwand Tage. Mit Dämmung außen kommt vom Tagesverlauf innen fast nichts mehr an
    - **Vereinfacht ist hier:** Jeder Tag ist gleich, die Raumluft bleibt bei 20 °C, die Wärmeübergangskoeffizienten sind fest, und die Wand strahlt nachts nicht an den Himmel ab
    - **Deshalb nicht die Zahlen übernehmen, sondern am eigenen Modell prüfen:** länger rechnen, bis sich der Verlauf wiederholt, und den Start einmal ändern. Ändert sich das Ergebnis nicht, ist der Start egal

**Selbst rechnen:** im [Beispiel](02_Vorzeigebeispiel/Betonwand_Anfangszustand.md) mit dem Start aus einer stationären Nacht.
