---
title: Zeitabhängige Randbedingungen
---

# Zeitabhängige Randbedingungen: der Tagesverlauf

In [Stufe 1](Instationaer.md) blieb die Sonne stehen. Draußen ändern sich die
Randbedingungen ständig, hier als einfacher Tagesverlauf für Sonne und
Außenluft:

<figure style="text-align:center;">
  <img src="../images/p4_tagesverlauf.excalidraw.png" alt="Tagesverlauf über 24 Stunden: Die Sonne steigt in 6 Stunden linear von 0 auf 700 W/m² und fällt in weiteren 6 Stunden auf 0, nachts scheint sie nicht; die Außenluft steigt genauso von 12 auf 20 °C und fällt wieder auf 12 °C, nachts bleibt sie bei 12 °C" class="no-lightbox">
</figure>

## Stationär wird es draußen fast nie

Dieselbe Betonwand, drei Tage lang mit diesem Tagesverlauf, innen bleibt die
Raumluft bei 20 °C:

<div class="wandverlauf" data-art="tag"></div>

- **Die Wand läuft den Randbedingungen hinterher:** Am ersten Tag wird sie außen höchstens 37 °C warm, wenige Minuten nach dem höchsten Sonnenstand. Innen kommt das Maximum von 21 °C erst rund 9 Stunden später an
- **Am Morgen der folgenden Tage ist die Wand nicht gleichmäßig warm:** außen 13 °C, innen knapp 20 °C

!!! success "Erkenntnis"
    Wenn sich die Randbedingungen schneller ändern, als das Bauteil ihnen
    folgen kann, gibt es keinen stationären Zustand. Die stationäre Rechnung
    liefert dann nur einen Grenzwert, der nie erreicht wird (hier bei voller
    Sonne 42 °C außen und 25 °C innen). Wann und wie warm es wirklich wird,
    zeigt nur die instationäre Rechnung.

## So gibt man einen Verlauf in ANSYS vor

<!-- Klickweg noch nicht in ANSYS geprüft, Bildschirmfoto folgt (Felix) -->

- **Randbedingung als Tabelle:** Statt eines festen Werts bekommt die Randbedingung Wertepaare aus Zeit und Wert. Zwischen zwei Zeilen verläuft der Wert linear
- **Wo:** Randbedingung im Strukturbaum anklicken, im `Detailfenster` am Wert (zum Beispiel **Magnitude** oder **Ambient Temperature**) auf den Pfeil klicken und `Tabular` wählen (je nach Größe heißt der Eintrag `Tabular (Time)`). Die Zeilen stehen dann im Fenster **Tabular Data**
- **Jede Randbedingung einzeln:** Sonne und Außenluft bekommen je eine eigene Tabelle

**Selbst rechnen:** im [Beispiel](02_Vorzeigebeispiel/Betonwand_Tagesverlauf.md) an der Betonwand.
