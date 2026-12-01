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
    <p class="step-title" role="heading" aria-level="2">Elementgröße halbieren, bis sich das Ergebnis um weniger als 1 % ändert</p>
    <figure>
      <img src="../images/p3_netz_halbieren.excalidraw.png" alt="Querschnitt um das Fernwärmerohr, vernetzt mit 40, 20 und 10 mm; darunter über der Elementgröße: Mit jeder Halbierung liegen Wärmeverlust und Wärmestromdichte näher am Grenzwert, die Wärmestromdichte nähert sich langsamer" class="no-lightbox">
    </figure>
    <ul>
      <li>Vor allem für die Wärmestromdichte: Sie braucht ein feineres Netz als der Wärmeverlust</li>
      <li>Ausnahme einspringende Ecke: Dort wächst die Wärmestromdichte mit jedem Halbieren weiter, einen Grenzwert gibt es nicht</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Wenn Geometrie, Material und Randbedingungen spiegelbildlich sind, reicht die Hälfte</p>
    <figure>
      <img src="../images/p3_symmetrie.excalidraw.png" alt="Bodenblock mit dem Fernwärmerohr und den Isothermen von 11 bis 16 °C, spiegelbildlich zur senkrechten Linie durch die Rohrachse, die linke Hälfte ist weggelassen; die Isothermen treffen senkrecht auf die Linie, die Wärme fließt an ihr nur entlang" class="no-lightbox">
    </figure>
    <ul>
      <li>Die Symmetrielinie bleibt ohne Randbedingung: Über sie fließt keine Wärme</li>
      <li>Der Wärmestrom des Ganzen ist der doppelte Wert</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Wenn sich längs oder rundum nichts ändert, reicht ein 2D-Modell</p>
    <figure>
      <img src="../images/p3_2d_ablauf.excalidraw.png" alt="Drei Schritte für 2D in ANSYS: 1 Skizze in der x-y-Ebene, eben ein Querschnitt, rotationssymmetrisch ein Halbschnitt rechts der y-Achse als Drehachse, SpaceClaim beginnt in der x-z-Ebene; 2 im Projektmenü bei Geometry unter Properties Analysis Type 2D, vor dem ersten Öffnen von Mechanical; 3 in Mechanical bei Geometry 2D Behavior, eben Plane Stress mit Thickness 1000 mm je Fläche, rotationssymmetrisch Axisymmetric ohne Dicke" class="no-lightbox">
    </figure>
    <ul>
      <li>Eben, wenn der Querschnitt längs überall gleich ist: Dicke 1000 mm, Ergebnis je Meter</li>
      <li>Rotationssymmetrisch, wenn das Bauteil rundum gleich ist: Halbschnitt rechts der y-Achse, Ergebnis für 360°</li>
      <li>In ANSYS drei Schritte: Skizze in der x-y-Ebene, Analysis Type 2D, 2D Behavior</li>
    </ul>
  </div>

</div>

Im nächsten Praktikum geht es um **instationäre** Temperaturfelder (transient):
wie sich die Temperatur mit der Zeit ändert und wie Zeitschritt und Netz
zusammenhängen.
