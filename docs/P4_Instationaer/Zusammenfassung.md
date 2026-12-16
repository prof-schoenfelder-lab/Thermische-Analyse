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
      <li><b>Material:</b> zusätzlich Dichte und spezifische Wärmekapazität</li>
      <li><b>Anfangsbedingung:</b> konstante Temperatur oder variabel (je Körper anders oder als Verlauf) über eine Steady-State Thermal davor</li>
      <li><b>Zeiteinstellung:</b> Endzeit (Step End Time) und Zeitschritt (Time Step)</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Der Zeitschritt sollte nicht kleiner sein, als das Netz erlaubt</p>
    <figure>
      <img src="../images/p4_regel.excalidraw.png" alt="Äußere 30 mm der Betonwand: Bei 0,6 s dringt die Wärme 1,0 mm ein, das Element mit 15 mm schwingt; bei 20 s sind es 5,7 mm, das Element mit 5 mm ist klein genug" class="no-lightbox">
    </figure>
    <p class="kern-formeln">
      <span><span>kleinster Zeitschritt</span>\(\displaystyle \Delta t_\mathrm{min} = \frac{\Delta x^2}{4\,a}\)</span>
      <span><span>größte Elementgröße</span>\(\displaystyle \Delta x_\mathrm{max} = \sqrt{4\,a\,\Delta t}\)</span>
      <span><span>Temperaturleitfähigkeit</span>\(\displaystyle a = \frac{\lambda}{\rho\,c}\)</span>
    </p>
    <ul>
      <li class="nur-spickzettel">Kleinster Zeitschritt: Δt_min = Δx² / (4·a), größte Elementgröße: Δx_max = √(4·a·Δt), mit a = λ / (ρ·c)</li>
      <li><b>Δt:</b> Zeitschritt</li>
      <li><b>Δx:</b> Elementgröße in Richtung des Wärmestroms</li>
      <li><b>a:</b> Temperaturleitfähigkeit, aus Wärmeleitfähigkeit λ, Dichte ρ und spezifischer Wärmekapazität c</li>
      <li><b>Mehrere Materialien:</b> den kleinsten Zeitschritt für jedes Material ausrechnen, der größte dieser Werte gilt. Oder den Zeitschritt vorgeben und die Elementgröße je Material anpassen</li>
    </ul>
  </div>

</div>
