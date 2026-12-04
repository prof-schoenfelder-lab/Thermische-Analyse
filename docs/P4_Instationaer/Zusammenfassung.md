---
title: "Zusammenfassung"
icon: material/head-snowflake
hide:
  - toc
---

# :material-head-snowflake: Zusammenfassung

Die wichtigsten Kernaussagen:

<div class="steps" markdown="1" data-spickzettel="ja">

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Instationär heißt: Anfangstemperatur, Speicherwerte und Zeit kommen dazu</p>
    <figure>
      <img src="../images/p4_zeitverlauf.excalidraw.png" alt="Temperatur der Außen- und der Innenoberfläche einer Betonwand über 4 Stunden Sonne mit Anfangstemperatur, Zeitschritten, Endzeit und stationärem Wert" class="no-lightbox">
    </figure>
    <ul>
      <li>Material: zusätzlich Dichte und spezifische Wärmekapazität</li>
      <li>Initial Temperature: nur eine Temperatur für das ganze Modell, voreingestellt sind 22 °C. Ein Temperaturverlauf als Start geht nur über eine stationäre Rechnung davor</li>
      <li>Analysis Settings: Step End Time, Auto Time Stepping Off, Time Step</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Wenn der Vorgang kürzer dauert als der Weg zum stationären Zustand, reicht stationär nicht</p>
    <figure>
      <img src="../images/p4_profile.excalidraw.png" alt="Temperatur über die Dicke der Betonwand nach 10 Minuten, 1 Stunde, 4 Stunden und 24 Stunden sowie stationär" class="no-lightbox">
    </figure>
    <ul>
      <li>Betonwand 300 mm: stationär erst nach rund drei Tagen</li>
      <li>Dämmung außen: Oberfläche nach Minuten so warm wie stationär</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Der Zeitschritt darf nicht kleiner sein, als das Netz erlaubt</p>
    <figure>
      <img src="../images/p4_regel.excalidraw.png" alt="Äußere 30 mm der Betonwand: Bei 0,6 s dringt die Wärme 1,0 mm ein, das Element mit 15 mm schwingt; bei 20 s sind es 5,7 mm, das Element mit 5 mm ist klein genug" class="no-lightbox">
    </figure>
    <ul>
      <li>Kleinster Zeitschritt: Elementgröße zum Quadrat geteilt durch 4 a, mit a = λ / (ρ c)</li>
      <li>Fällt die Temperatur beim Heizen unter die Anfangstemperatur: Netz verfeinern oder Zeitschritt vergrößern</li>
    </ul>
  </div>

</div>

Im nächsten Praktikum ändern sich die Randbedingungen mit der Zeit, und der
Anfangszustand kommt aus einer stationären Rechnung.
