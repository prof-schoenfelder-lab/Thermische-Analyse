---
title: Zeitschritt und Netz
---

# Zeitschritt und Netz: Was zusammenpassen muss

Bei einer instationären Rechnung reicht es nicht, Netz und Zeitschritt einzeln
fein zu wählen: Beide müssen zueinander passen. Ist der Zeitschritt **zu klein
für das Netz** (oder, dasselbe von der anderen Seite, das Netz **zu grob für
den Zeitschritt**), liefert die Rechnung Temperaturen, die es nicht geben kann.
Der umgekehrte Fall, ein feines Netz mit großem Zeitschritt, schwingt nicht.

## Das Beispiel: die Außenseite der Betonwand

<figure style="text-align:center;">
  <img src="../images/p4_ausschnitt.excalidraw.png" alt="Betonwand 300 mm aus dem ersten Beispiel, Start überall 20 °C, außen Sonne 700 W/m², Netz aus 20 Elementen je 15 mm; rot umrandet die äußeren 90 mm, die die folgenden Bilder zeigen" class="no-lightbox">
</figure>

Dieselbe Wand wie im [Beispiel](02_Vorzeigebeispiel/Betonwand.md), hier mit
einem groben Netz: 20 Elemente je 15 mm. Spannend sind die ersten Sekunden nach
dem Einschalten der Sonne. In dieser Zeit ändert sich die Temperatur nur direkt
hinter der Außenfläche, deshalb zeigen die folgenden Bilder nur die äußeren
90 mm (rot umrandet).

## Unterschwingen: kälter als die Anfangstemperatur

<figure style="text-align:center;">
  <img src="../images/p4_unterschwingen.excalidraw.png" alt="Temperatur in den äußeren 90 mm der Betonwand nach 6 Sekunden: Mit Netz 15 mm und Zeitschritt 0,6 s fällt die Temperatur am Mittelknoten des äußersten Elements auf 19,89 °C, unter die Anfangstemperatur von 20 °C; ein sehr feines Netz zum Vergleich bleibt überall bei 20 °C oder darüber" class="no-lightbox">
</figure>

- **Die Wand wird nur erwärmt**, trotzdem zeigt die Rechnung Stellen unter 20 °C. Das ist ein Fehler der Rechnung und heißt Unterschwingen (thermal undershoot)
- **Wo:** an Flächen, an denen sich die Randbedingung plötzlich ändert, hier außen beim Einschalten der Sonne

## Warum das Element schwingt

Die Grafik zeigt die äußeren 30 mm der Wand nach zehn Zeitschritten. Ändern
Sie Elementgröße und Zeitschritt.
Die zwei Balken unter dem Diagramm sind die Regel von unten: Ist der rote
Balken kürzer als der graue, ist der Zeitschritt zu klein für das Netz.

<div class="unterschwingen"></div>

- **Wirklich:** In einem kurzen Zeitschritt dringt die Wärme nur ein kleines Stück ein (roter Balken). Dahinter ist die Wand noch 20 °C warm
- **Das Element kann nur eine Parabel:** Die roten Punkte sind die Knoten, an ihnen rechnet ANSYS die Temperatur aus. Mit Mittelknoten hat ein Element in dieser Richtung drei davon (links, Mitte, rechts), dazwischen verläuft die Temperatur als Parabel. Einen Verlauf „1 mm steil, 14 mm flach“ gibt es darin nicht
- **Jeder Knoten hat seine eigene Wärmebilanz:** Sie gilt nicht für den Punkt allein, sondern für das Stück Parabel um ihn herum. Am Randknoten kommt die Sonne an, er steigt
- **Die Parabel hängt durch:** Am Mittelknoten ist noch keine Wärme angekommen. Seine Bilanz verlangt deshalb: Das Stück um ihn herum bleibt im Mittel bei 20 °C. Die Parabel steigt aber zum heißen Randknoten hin schon an. Damit das Mittel trotzdem stimmt, muss der Mittelknoten selbst unter 20 °C fallen
- **Großer Zeitschritt:** Die Wärme reicht über einen großen Teil des Elements. Diesen flachen Verlauf trifft die Parabel, nichts hängt durch

## Die Regel

<figure style="text-align:center;">
  <img src="../images/p4_regel.excalidraw.png" alt="Äußere 30 mm der Betonwand: Bei einem Zeitschritt von 0,6 s dringt die Wärme 1,0 mm ein, das Element ist mit 15 mm viel größer und schwingt; bei 20 s dringt sie 5,7 mm ein, das Element mit 5 mm ist klein genug" class="no-lightbox">
</figure>

Wenn die Elemente Mittelknoten haben (in Mechanical voreingestellt), empfiehlt
ANSYS für die Stelle mit dem steilsten Temperaturverlauf:

$$
\Delta t_\mathrm{min} = \frac{\Delta x^2}{4\,a}
\qquad\text{oder umgestellt}\qquad
\Delta x_\mathrm{max} = \sqrt{4\,a\,\Delta t}
\qquad\text{mit}\qquad
a = \frac{\lambda}{\rho\, c}
$$

- $\Delta t_\mathrm{min}$: kleinster Zeitschritt, der zum Netz passt, in s
- $\Delta x$: Elementgröße in Richtung des Wärmestroms in m
- $\Delta x_\mathrm{max}$: größte Elementgröße, die zum Zeitschritt passt, in m
- $a$: Temperaturleitfähigkeit in m²/s. Sie sagt, wie schnell sich eine Temperaturänderung im Material ausbreitet
- $\lambda$: Wärmeleitfähigkeit in W/(m·K), $\rho$: Dichte in kg/m³, $c$: spezifische Wärmekapazität in J/(kg·K)

Der Zeitschritt sollte also **nicht kleiner** sein als $\Delta t_\mathrm{min}$. Das
ist ein Richtwert: Knapp darunter passiert noch nichts, weit darunter schwingt
die Lösung. Wer kleinere Zeitschritte braucht, verfeinert zuerst das Netz.

<div class="zs-rechner"></div>

## Vorgehen

1. **Zeitschritt aus dem Vorgang wählen:** so klein, dass der Verlauf gut aufgelöst ist. Für 4 h Sonne auf Beton reichen 20 s
2. **Temperaturleitfähigkeit** $a$ des Materials ausrechnen
3. **Elementgröße:** höchstens $\Delta x_\mathrm{max}$ in Richtung des Wärmestroms, dort wo sich die Temperatur schnell ändert. Quer dazu darf das Netz grob sein
4. **Zeitschritt fest einstellen:** **Auto Time Stepping** `Off`. Mit der Voreinstellung `Program Controlled` beginnt ANSYS mit einem Hundertstel der Endzeit und darf bis auf ein Tausendstel verkleinern, auch unter $\Delta t_\mathrm{min}$
5. **Kontrolle:** Die kleinste Temperatur im Modell darf nie unter der Anfangstemperatur liegen, wenn nur geheizt wird (umgekehrt beim Kühlen)

**Selbst rechnen:** im [Beispiel](02_Vorzeigebeispiel/Betonwand_Zeitschritt.md) an der Betonwand.

??? info "Quelle"
    ANSYS Help 2025 R2, Thermal Analysis Guide, Abschnitt zur instationären
    Analyse (Zeitschrittweite): ITS = Δ²/(4α) für Elemente mit Mittelknoten;
    Mechanical User's Guide, Step Controls (Program Controlled: 100 Teilschritte
    zu Beginn, mindestens 10, höchstens 1000).
