---
title: Abstraktionen
---

# Abstraktion: Wie viel vom Bauteil muss ins Modell?

Ein FE-Modell braucht nicht das ganze Bauteil, sondern nur so viel, wie die
gesuchte Größe braucht. Jede Abstraktion spart Elemente und Rechenzeit, gilt
aber nur unter Bedingungen. Diese Seite zeigt die vier Abstraktionen in diesem
Praktikum und wann sie erlaubt sind.

## Eben: von 3D zu 2D

<figure style="text-align:center;">
  <img src="../../images/p3_abstraktion_2d.excalidraw.png" alt="Links das 1000 mm lange 3D-Stück des Fernwärmerohrs im Erdreich, die Wärme fließt quer nach oben; rechts derselbe Querschnitt als ebenes 2D-Modell mit der Dicke 1000 mm, Ergebnis in W/m" class="no-lightbox">
</figure>

- **Erlaubt, wenn** das Bauteil lang ist, überall den gleichen Querschnitt hat
  und die Wärme nur quer zur Länge fließt: Dann ändert sich längs nichts, und
  ein Querschnitt reicht
- **Beispiele:** Fernwärmerohr, Wand, Balkonplatte im Schnitt
- **Eben heißt:** Der Querschnitt steht für ein gerades Stück mit fester
  Dicke, meist 1000 mm: Das Ergebnis gilt je Meter. Bei der
  Rotationssymmetrie wird der Querschnitt dagegen um eine Achse gedreht
- **In ANSYS:** siehe [2D in drei Schritten](#2d-in-ansys-drei-schritte)

## Symmetrie

<figure style="text-align:center;">
  <img src="../../images/p3_symmetrie.excalidraw.png" alt="Bodenblock mit dem Fernwärmerohr und den Isothermen von 11 bis 16 °C, spiegelbildlich zur senkrechten Linie durch die Rohrachse, die linke Hälfte ist weggelassen; die Isothermen treffen senkrecht auf die Linie, die Wärme fließt an ihr nur entlang" class="no-lightbox">
</figure>

Eine Hälfte reicht, wenn beim Spiegeln drei Dinge gleich bleiben:

- [ ] Geometrie
- [ ] Material
- [ ] Randbedingungen

Dann ist auch das Temperaturfeld spiegelbildlich:

- **Keine Randbedingung auf der Symmetrielinie:** Über sie fließt keine
  Wärme, sie ist adiabat. Ränder ohne Randbedingung sind in ANSYS schon
  adiabat (siehe
  [Praktikum 2](../../P2_Randbedingungen/01_Grundlagen/Randbedingungen.md))
- **Ergebnis verdoppeln:** Der Wärmestrom des ganzen Modells ist der doppelte
  Wert des Halbmodells

## Rotationssymmetrie

<figure style="text-align:center;">
  <img src="../../images/p3_rotationssymmetrie.excalidraw.png" alt="Links ein zylindrischer Speicher, ein Viertel herausgeschnitten: der Halbschnitt reicht von der Drehachse bis zum Mantel, Stutzen und Füße sind rot markiert; rechts der Halbschnitt als 2D-Modell rechts der y-Achse, x ist der Radius" class="no-lightbox">
</figure>

- **Erlaubt, wenn** der Körper durch Drehen eines Querschnitts um eine Achse
  entsteht und rundum gleich ist: Geometrie, Material und Randbedingungen
- **Was im Halbschnitt liegt, geht,** z. B. verschiedene Dämmdicken an Mantel,
  Deckel und Boden. Was nur an einer Stelle des Umfangs sitzt, geht nicht
- **In ANSYS:** siehe [2D in drei Schritten](#2d-in-ansys-drei-schritte) und das
  [Beispiel rotationssymmetrisch](../02_Vorzeigebeispiel/Pufferspeicher.md)

## 2D in ANSYS: drei Schritte

<figure style="text-align:center;">
  <img src="../../images/p3_2d_ablauf.excalidraw.png" alt="Drei Schritte für 2D in ANSYS: 1 Skizze in der x-y-Ebene, eben ein Querschnitt, rotationssymmetrisch ein Halbschnitt rechts der y-Achse als Drehachse, SpaceClaim beginnt in der x-z-Ebene; 2 im Projektmenü bei Geometry unter Properties Analysis Type 2D, vor dem ersten Öffnen von Mechanical; 3 in Mechanical bei Geometry 2D Behavior, eben Plane Stress mit Thickness 1000 mm je Fläche, rotationssymmetrisch Axisymmetric ohne Dicke" class="no-lightbox">
</figure>

Fehlt einer davon, rechnet ANSYS nicht oder ein anderes Modell:

1. **Skizze in der x-y-Ebene:** Nur dort rechnet ANSYS 2D. SpaceClaim beginnt
   in der x-z-Ebene, also zuerst wechseln. Rotationssymmetrisch ist die
   **y-Achse die Drehachse**, der Halbschnitt liegt rechts von ihr
2. **Analysis Type 2D** im Projektmenü, bevor Mechanical zum ersten Mal öffnet
3. **2D Behavior** in Mechanical bei `Geometry`: eben `Plane Stress` mit der
   **Thickness** je Fläche, rotationssymmetrisch `Axisymmetric` ohne Dicke

## Schichten weglassen

<figure style="text-align:center;">
  <img src="../../images/p3_schichten_weglassen.excalidraw.png" alt="Kunststoffmantelrohr im Schnitt: Stahlrohr, PUR-Dämmung und PE-Mantel im Erdreich; daneben die Anteile am Wärmewiderstand von 80 °C innen bis 10 °C an der Oberfläche: PUR 86,8 %, Erdreich 12,8 %, PE-Mantel 0,4 %, Stahlrohr 0,006 %" class="no-lightbox">
</figure>

- **Erlaubt, wenn** die Schicht kaum zum Wärmewiderstand beiträgt. Ob das so
  ist, zeigt eine Handrechnung vorab
- **Im Modell des Fernwärmerohrs** liegen die 80 °C deshalb direkt an der
  Innenseite der Dämmung, und das Erdreich schließt direkt an die Dämmung an

??? info "Handrechnung: Schichten wie Widerstände in Reihe"
    Jede Schicht des Rohrs ist ein Hohlzylinder, dazu kommt das Erdreich:

    $$
    R_\mathrm{Schicht} = \frac{\ln(r_a/r_i)}{2\pi\,\lambda}
    \qquad
    R_\mathrm{Erdreich} = \frac{\operatorname{arcosh}(2H/D)}{2\pi\,\lambda_E}
    $$

    mit

    - $R$: Wärmewiderstand je Meter Rohr in m·K/W
    - $r_a$, $r_i$: Außen- und Innenradius der Schicht
    - $\lambda$: Wärmeleitfähigkeit der Schicht in W/(m·K)
    - $H$: Tiefe der Rohrachse unter der Oberfläche
    - $D$: Außendurchmesser des Rohrs
    - $\lambda_E$: Wärmeleitfähigkeit des Erdreichs in W/(m·K)

    Das Rohr ist ein Einzelrohr DN 100 der Dämmserie 1 aus dem Katalog eines
    Herstellers (Logstor, 06/2025):

    | Schicht | Maße | Wärmeleitfähigkeit |
    |---|---|---|
    | Stahlrohr | Ø 114,3 mm × 3,6 mm | $\lambda = 50\ \mathrm{W/(m\,K)}$ |
    | Dämmung (PUR-Schaum) | bis Ø 193,6 mm | $\lambda = 0{,}027\ \mathrm{W/(m\,K)}$ |
    | PE-Mantel | Ø 200 mm × 3,2 mm | $\lambda = 0{,}4\ \mathrm{W/(m\,K)}$ |

## Ersatzmaterial

<figure style="text-align:center;">
  <img src="../../images/p3_ersatzmaterial.excalidraw.png" alt="Links ein Kragplattenanschluss: Stahlstäbe führen durch den Dämmkörper zwischen zwei Betonteilen; rechts im Modell derselbe Dämmkörper als ein Material mit der äquivalenten Wärmeleitfähigkeit vom Hersteller" class="no-lightbox">
</figure>

Besteht ein Bauteil aus vielen kleinen Teilen, bekommt der ganze Körper eine
**äquivalente Wärmeleitfähigkeit** $\lambda_{eq}$, die der Hersteller angibt.
Das Ersatzmaterial trifft den Wärmestrom im Mittel, die Temperatur an einem
einzelnen Stab zeigt es nicht. So rechnet
[Übung 2](../03_Selbsttests/Uebung-2.md) die Balkonplatte mit thermischer
Trennung.

**Selbst rechnen:** im [Beispiel eben](../02_Vorzeigebeispiel/Fernwaermerohr_2D.md)
das Fernwärmerohr als Halbmodell, im
[Beispiel rotationssymmetrisch](../02_Vorzeigebeispiel/Pufferspeicher.md)
den Pufferspeicher.
