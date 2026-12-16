---
title: Anfangszustand
---

# Anfangszustand: Was war vor der Zeit 0?

Jede instationäre Rechnung braucht einen Anfangszustand. Oft ist er klar, dann
gibt man ihn einfach vor und rechnet einmal:

| Was war vor der Zeit 0? | Beispiel | Anfangszustand |
|---|---|---|
| Überall gleich warm | Tasse mit heißem Tee kühlt ab, Werkstück kommt aus dem Ofen, kalte Fußbodenheizung geht an | **eine Temperatur** für das ganze Modell (Weg 1) |
| Lange gleichmäßig in Betrieb | Heizung läuft seit Tagen und wird abgeschaltet | **stationäre Rechnung** davor (Weg 2) |
| Randbedingungen ändern sich ständig | Außenwand im Tagesverlauf | **unbekannt:** annehmen und prüfen, wie viel davon abhängt |

## Wenn der Anfangszustand unbekannt ist

Nur um den letzten Fall geht es hier: der Tagesverlauf aus
[Stufe 2](Tagesverlauf.md) mit zwei naheliegenden Starts, überall 20 °C wie
die Raumluft oder überall 12 °C wie die Nachtluft.

<div class="wandverlauf" data-art="start"></div>

- **Am ersten Tag bestimmt der Start das Ergebnis:** Am Mittag ist die Innenseite je nach Start 20,0 °C oder 16,8 °C warm, gut 3 K Unterschied. Außen ist es nur 1 K
- **Mit jedem Tag verliert er sich:** Bei dieser Wand liegen die beiden Rechnungen nach einem Tag innen noch 0,7 K auseinander, nach zwei Tagen 0,08 K, nach drei Tagen 0,01 K
- **Richtig ist keiner der beiden Starts:** Am Morgen des dritten Tages ist die Wand innen knapp 20 °C und außen 13 °C warm, also weder überall 20 °C noch überall 12 °C

!!! success "Erkenntnis"
    Zuerst überlegen, was vor der Zeit 0 war.

    - **Anfangszustand bekannt** (wie bei der Teetasse): vorgeben, eine Rechnung reicht
    - **Unbekannt, Randbedingungen wiederholen sich** (wie beim Tagesverlauf): so viele Tage vorweg rechnen, bis sich der Verlauf wiederholt
    - **Unbekannt, einmaliger Vorgang:** den Start ändern und angeben, wie stark das Ergebnis davon abhängt

!!! warning "Die Zahlen gelten für diese Wand, nicht für jedes Bauteil"
    - **Zwei Tage bis zum Vergessen (Unterschied unter 0,1 K), 9 Stunden Verzug:** Das sind Werte für 300 mm Beton mit genau diesen Randbedingungen. Wie schnell ein Bauteil folgt und wie lange es seinen Start behält, hängt von Material, Dicke und Wärmeübergang ab
    - **Zum Vergleich aus diesem Praktikum:** Bis sie eingeschwungen sind, braucht die Oberfläche einer Dämmung Minuten, der Estrich einer Fußbodenheizung Stunden und die Betonwand Tage. Mit Dämmung außen kommt vom Tagesverlauf innen fast nichts mehr an
    - **Vereinfacht ist hier:** Jeder Tag ist gleich, die Raumluft bleibt bei 20 °C, die Wärmeübergangskoeffizienten sind fest, und die Wand strahlt nachts nicht an den Himmel ab
    - **Deshalb nicht die Zahlen übernehmen, sondern am eigenen Modell prüfen:** länger rechnen, bis sich der Verlauf wiederholt, und den Start einmal ändern. Ändert sich das Ergebnis nicht, ist der Start egal

## So gibt man den Anfangszustand in ANSYS vor

<figure style="text-align:center;">
  <img src="../images/p4_start_wege.excalidraw.png" alt="Zwei Wege zur Anfangstemperatur in ANSYS: Weg 1, Transient Thermal allein mit Initial Temperature, der Start ist eine Temperatur für die ganze Wand; Weg 2, erst Steady-State Thermal stationär lösen, ihr Ergebnis wird der Start der Transient Thermal, der Start ist ein Temperaturverlauf in der Wand" class="no-lightbox">
</figure>

- **Weg 1, `Transient Thermal` allein:** Bei `Initial Temperature` lässt sich nur **eine** Temperatur eintragen (`Uniform Temperature`). Sie gilt für das ganze Modell
- **Weg 2, `Steady-State Thermal` davor:** Im Projektmenü `Transient Thermal` aus der Toolbox auf die Zelle **Solution** der `Steady-State Thermal` ziehen. Ihr Ergebnis wird damit der Start. Einen ungleichmäßigen Start (`Non-Uniform Temperature`) gibt es bei `Initial Temperature` nur als Ergebnis einer stationären Rechnung desselben Modells, die mit der instationären verknüpft ist. Von Hand eintragen lässt sich ein Temperaturverlauf nicht

Bei der Außenwand bleibt auch Weg 2 eine Näherung: Sie ist nie stationär,
sondern trägt die vergangenen Tage in sich.

**Selbst rechnen:** im [Beispiel](02_Vorzeigebeispiel/Betonwand_Anfangszustand.md) mit dem Start aus einer stationären Nacht.
