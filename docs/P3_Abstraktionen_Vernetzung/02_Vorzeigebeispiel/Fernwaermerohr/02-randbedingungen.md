---
title: 2 · Randbedingungen
---

# 2 · Randbedingungen <small>(Mechanical)</small>

<div class="task-banner" data-tabs="Aufgabe=../|a) Halbmodell=../01-modell/|b) Netzstudie=../b-netzstudie/|c) Pufferspeicher=../c-pufferspeicher/" markdown>
🎯 **Jetzt:** die Temperaturen an den beiden Kanten anbringen
</div>

## Aufgabenstellung

--8<-- "P3_Abstraktionen_Vernetzung/02_Vorzeigebeispiel/Fernwaermerohr/index.md:Randbedingungen"

## Temperaturen an Kanten

Wie in Praktikum 1, nur sitzen die Randbedingungen im 2D-Modell auf **Kanten**
statt auf Flächen: Oben in der Symbolleiste den Auswahlfilter `Edge` wählen,
dann die Kante anklicken.

??? tip "Wie in Praktikum 1: zwei Temperaturen"
    1. Auswahlfilter `Edge`, die **Oberkante** des Erdreichs anklicken, `Rechtsklick Steady-State Thermal (A5) → Insert → Temperature`, **Magnitude** **10** °C
    2. Genauso die **Innenkante** der Dämmung (Halbkreis) mit **80** °C

!!! check "Checkpoint"
    Beim Anklicken steht unten in der Statusleiste: Oberkante
    **Length = 3000 mm**, Innenkante **Radius = 57,15 mm** und
    **Length = 179,54 mm** (ein halber Kreis).

Seite, Unterkante und **Symmetrielinie** bekommen **keine** Randbedingung:
Ränder ohne Randbedingung sind adiabat, über sie fließt keine Wärme (siehe
[Praktikum 2](../../../P2_Randbedingungen/01_Grundlagen/Randbedingungen.md)).
An der Symmetrielinie ist das genau richtig, denn bei Symmetrie fließt dort
keine Wärme hindurch.

Weiter mit [Lösen und Auswerten](03-auswertung.md).
