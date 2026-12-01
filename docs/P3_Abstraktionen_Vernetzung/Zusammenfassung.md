---
title: "Zusammenfassung"
icon: material/head-snowflake
hide:
  - toc
---

# :material-head-snowflake: Zusammenfassung

In diesem Praktikum ging es um zwei Fragen, am Fernwärmerohr im Erdreich, am
Pufferspeicher und an der Balkonplatte: Wie fein muss das Netz sein? Und wie
viel vom Bauteil muss überhaupt ins Modell?

## Vernetzung

<figure style="text-align:center;">
  <img src="../images/p3_netz_halbieren.excalidraw.png" alt="Querschnitt um das Fernwärmerohr, vernetzt mit 10, 20 und 40 mm; darunter über der Elementgröße: Je kleiner die Elemente, desto näher liegen Wärmeverlust und Wärmestromdichte am Grenzwert, die Wärmestromdichte nähert sich langsamer" class="no-lightbox">
</figure>

<div class="steps" markdown="1" data-spickzettel="ja">

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Das Netz bestimmt das Ergebnis</p>
    <ul>
      <li>Je kleiner die Elemente, desto näher liegt das Ergebnis am Grenzwert</li>
      <li>Summen wie der Wärmeverlust stimmen schon im groben Netz</li>
      <li>Die Wärmestromdichte ist eine Ableitung der Temperatur und braucht das feinere Netz</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Fein nur dort, wo sich die Temperatur stark ändert</p>
    <ul>
      <li>Beim Fernwärmerohr im Dämmring: rund 60 K auf 40 mm</li>
      <li>Lokal verfeinert ist das Netz dort genauer und hat trotzdem weniger Elemente als global</li>
      <li>Wo sich nichts ändert, reichen wenige Elemente, z. B. längs des Rohrs</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Die Netzstudie zeigt, ob das Netz reicht</p>
    <ul>
      <li>Elemente verkleinern und neu rechnen, bis sich das Ergebnis um weniger als 1 % ändert</li>
      <li>Für jede ausgewertete Größe getrennt prüfen</li>
      <li>In 3D kostet jede Halbierung etwa 8-mal so viele Elemente</li>
    </ul>
  </div>

</div>

## Abstraktion

<figure style="text-align:center;">
  <img src="../images/p3_abstraktion_2d.excalidraw.png" alt="Links das 1000 mm lange 3D-Stück des Fernwärmerohrs im Erdreich, rechts derselbe Querschnitt als 2D-Modell mit der Dicke 1000 mm, Ergebnis in W/m" class="no-lightbox">
</figure>

<div class="steps" markdown="1" data-spickzettel="ja">

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Wenn der Querschnitt überall gleich ist, reicht ein ebenes Modell</p>
    <ul>
      <li>Mit der Dicke 1000 mm gilt der Wärmestrom je Meter</li>
      <li>Derselbe Wärmeverlust wie im 3D-Stück, mit einem Bruchteil der Elemente</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Wenn alles spiegelbildlich ist, reicht die Hälfte</p>
    <ul>
      <li>Spiegelbildlich sein müssen Geometrie, Material und Randbedingungen: Vor- und Rücklauf mit 80 und 50 °C sind es nicht</li>
      <li>Die Symmetrielinie bekommt keine Randbedingung, über sie fließt keine Wärme</li>
      <li>Der Wärmestrom des Ganzen ist der doppelte Wert</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Wenn ein Körper rundum gleich ist, reicht ein rotationssymmetrisches Modell</p>
    <ul>
      <li>Gerechnet wird der Halbschnitt rechts der Drehachse: Sie ist die y-Achse, x ist der Radius</li>
      <li>Der Wärmestrom gilt für den ganzen Umfang (360°)</li>
      <li>Was nur an einer Stelle des Umfangs sitzt, wie Anschlüsse, fehlt im Modell</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Wenn eine Schicht kaum zum Wärmewiderstand beiträgt, darf sie weg</p>
    <ul>
      <li>Ob das so ist, zeigt eine Handrechnung vorab: Stahlrohr und PE-Mantel tragen zusammen 0,4 %</li>
      <li>Bauteile aus vielen kleinen Teilen werden ein Ersatzmaterial mit äquivalenter Wärmeleitfähigkeit vom Hersteller</li>
    </ul>
  </div>

  <div class="step">
    <p class="step-title" role="heading" aria-level="2">Eine Wärmebrücke hat zwei Kennwerte, also zwei Rechnungen</p>
    <ul>
      <li>ψ: der Zuschlag zum Wärmeverlust der ungestörten Wand, innen R<sub>si</sub> = 0,13 m²·K/W</li>
      <li>f<sub>Rsi</sub>: die kälteste Stelle innen, mindestens 0,70, innen R<sub>si</sub> = 0,25 m²·K/W</li>
      <li>Modell nach DIN EN ISO 10211: Schnitte im Abstand d<sub>min</sub>, ohne Randbedingung</li>
    </ul>
  </div>

</div>

Im nächsten Praktikum geht es um **instationäre** Temperaturfelder (transient):
wie sich die Temperatur mit der Zeit ändert und wie Zeitschritt und Netz
zusammenhängen.
