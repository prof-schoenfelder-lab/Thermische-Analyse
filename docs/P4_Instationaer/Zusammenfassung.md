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
    <p class="step-title" role="heading" aria-level="2">Instationär heißt: Dichte, Wärmekapazität, Anfangstemperatur und Zeit kommen dazu</p>
    <figure>
      <img src="../images/p4_zeitverlauf.excalidraw.png" alt="Temperatur der Außen- und der Innenoberfläche einer Betonwand über 4 Stunden Sonne mit Anfangstemperatur, Zeitschritten, Endzeit und stationärem Wert" class="no-lightbox">
    </figure>
    <ul>
      <li>Material: zusätzlich Dichte und spezifische Wärmekapazität</li>
      <li>Analysis Settings: Step End Time, Auto Time Stepping Off, Time Step</li>
      <li>Wenn der Vorgang kürzer dauert als der Weg zum stationären Zustand, reicht stationär nicht</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Der Zeitschritt sollte nicht kleiner sein, als das Netz erlaubt</p>
    <figure>
      <img src="../images/p4_regel.excalidraw.png" alt="Äußere 30 mm der Betonwand: Bei 0,6 s dringt die Wärme 1,0 mm ein, das Element mit 15 mm schwingt; bei 20 s sind es 5,7 mm, das Element mit 5 mm ist klein genug" class="no-lightbox">
    </figure>
    <ul>
      <li>Kleinster Zeitschritt: Elementgröße zum Quadrat geteilt durch 4 a, mit a = λ / (ρ c)</li>
      <li>Richtwert für Elemente mit Mittelknoten, dort wo sich die Randbedingung plötzlich ändert</li>
      <li>Fällt die Temperatur beim Heizen unter die Anfangstemperatur: Netz verfeinern oder Zeitschritt vergrößern</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Wenn sich die Randbedingungen schneller ändern, als das Bauteil folgt, gibt es keinen stationären Zustand</p>
    <figure>
      <img src="../images/p4_tagesverlauf.excalidraw.png" alt="Tagesverlauf über 24 Stunden: Sonne und Außenluft steigen 6 Stunden linear an, fallen 6 Stunden ab und bleiben nachts gleich" class="no-lightbox">
    </figure>
    <ul>
      <li>Randbedingung als Tabelle über die Zeit, zwischen den Zeilen linear</li>
      <li>Wie weit das Bauteil hinterherläuft, hängt von Material und Dicke ab: die Betonwand innen 9 Stunden, die Oberfläche einer Dämmung fast gar nicht</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Der Anfangszustand ist eine Annahme und kann das Ergebnis bestimmen</p>
    <figure>
      <img src="../images/p4_start_wege.excalidraw.png" alt="Zwei Wege zur Anfangstemperatur in ANSYS: Transient Thermal allein mit einer Temperatur für das ganze Modell, oder Steady-State Thermal davor, deren Ergebnis der Start wird" class="no-lightbox">
    </figure>
    <ul>
      <li>Transient Thermal allein: nur eine Temperatur für das ganze Modell, voreingestellt 22 °C</li>
      <li>Temperaturverlauf als Start: bei Initial Temperature nur über eine stationäre Rechnung davor</li>
      <li>Wenn der Start unbekannt ist und sich die Randbedingungen wiederholen: so lange rechnen, bis sich der Verlauf wiederholt</li>
    </ul>
  </div>

</div>
