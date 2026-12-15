---
title: "Beispiel: Betonwand in der Sonne"
icon: material/help-box
---

# Beispiel: Betonwand in der Sonne

Eine Betonwand ist über Nacht überall auf 20 °C abgekühlt. Am Morgen scheint
die Sonne auf die Außenseite. Wie warm wird die Wand außen und innen in den
ersten 4 Stunden?

## Gegeben

<figure style="text-align:center;">
  <img src="../../images/p4_betonwand.excalidraw.png" alt="Schnitt durch eine 300 mm dicke Betonwand, innen links, außen rechts: Beton mit λ = 0,72 W/(m·K), ρ = 2300 kg/m³, c = 780 J/(kg·K), Start überall 20 °C; innen Raumluft 20 °C mit α = 8 W/(m²·K); außen Sonne 700 W/m² und Außenluft 20 °C mit α = 30 W/(m²·K); Modell in 2D als Streifen 300 mm mal 50 mm, Höhe frei gewählt, oben und unten adiabat" class="no-lightbox">
</figure>

1. **Material** <span class="ort-label">Engineering Data</span> Beton mit λ = 0,72 W/(m·K), ρ = 2300 kg/m³, c = 780 J/(kg·K)
2. **Geometrie** <span class="ort-label">Geometry</span> eben (2D), Streifen 300 × 50 mm
    - Die Wärme fließt nur durch die Wand, die Höhe des Streifens ändert das Ergebnis nicht
    - ANSYS braucht trotzdem eine Fläche, also muss man eine Höhe wählen: hier 50 mm
    - Auch die Dicke senkrecht zur Bildebene (**Thickness**) ist egal
3. **Netz** <span class="ort-label">Mesh</span> 5 mm in Richtung des Wärmestroms, über die Höhe ein Element (Bild und Schritte unten)
4. **Startbedingung** <span class="ort-label">Initial Temperature</span> überall 20 °C
5. **Zeit** <span class="ort-label">Analysis Settings</span>
    - `Step End Time` (Dauer): 4 h (14 400 s)
    - `Auto Time Stepping`: Off (fester Zeitschritt)
    - `Time Step` (Zeitschritt): 20 s
    - Warum Netz und Zeitschritt zusammenpassen müssen, zeigt [Zeitschritt und Netz](../Zeitschritt.md)
6. **Randbedingungen** <span class="ort-label">Transient Thermal</span>
    - innen: Raumluft 20 °C, α = 8 W/(m²·K)
    - außen: Sonne 700 W/m² (der Teil, den die Wand aufnimmt) und Außenluft 20 °C, α = 30 W/(m²·K)
    - oben und unten: adiabat

!!! warning "Annahme im Modell"
    **Start überall 20 °C:** Eine Außenwand ist am Morgen außen kälter als innen. Die einheitliche Temperatur hält das erste Beispiel einfach. Was sie ausmacht, zeigt [Stufe 3](../Anfangszustand.md)

## 1 · Modell aufbauen

!!! danger "Neu: vier Dinge für die instationäre Rechnung"
    1. **Analyse:** im Projektmenü `Transient Thermal` statt `Steady-State Thermal`
    2. **Material:** in `Engineering Data` beim Beton
        - wie bisher `Isotropic Thermal Conductivity` **0,72** W m⁻¹ C⁻¹ (Toolbox, Gruppe `Thermal`)
        - neu `Density` **2300** kg m⁻³ (Gruppe `Physical Properties`)
        - neu `Specific Heat Constant Pressure` **780** J kg⁻¹ C⁻¹ (Gruppe `Thermal`)
    3. **Anfangstemperatur:** im Strukturbaum `Initial Temperature` anklicken, **Initial Temperature Value** **20** °C (voreingestellt sind 22 °C)
    4. **Zeit:** `Analysis Settings` anklicken
        - **Step End Time** **14400** s
        - **Auto Time Stepping** `Off`
        - **Define By** `Time`
        - **Time Step** **20** s

??? tip "Hilfe: Geometrie, Netz und Randbedingungen"
    1. Geometrie in 2D mit den [drei Schritten aus Praktikum 3](../../P3_Abstraktionen_Vernetzung/01_Grundlagen/Abstraktionen.md#2d-in-ansys-drei-schritte): Rechteck **300 × 50** mm in der x-y-Ebene, links ist innen
    2. Material **Beton** zuweisen, Netz wie im Kasten darunter
    3. Die Randbedingungen sitzen auf **Kanten** (Auswahlfilter `Edge`)
    4. Außenkante (rechts): Wärmestromdichte (`Heat Flux`) **700** W/m² und Konvektion (`Convection`) **30** W/(m²·°C) mit **20** °C
    5. Innenkante (links): Konvektion **8** W/(m²·°C) mit **20** °C
    6. Ober- und Unterkante bleiben ohne Randbedingung

!!! danger "Wichtig: Netz nur in Richtung des Wärmestroms fein"
    ![Zwei Netze desselben Streifens 300 mal 50 mm: überall 5 mm ergibt 600 Elemente; nur in Richtung des Wärmestroms 5 mm und über die Höhe ein Element ergibt 60 Elemente; die langen Kanten sind blau markiert (Element Size 5 mm), die kurzen Kanten magenta (Number of Divisions 1)](../../images/p4_netz_streifen.excalidraw.png){ .no-lightbox .off-glb }

    Die Temperatur ändert sich nur über die Wanddicke. Über die Höhe reicht deshalb ein einziges Element: zehnmal weniger Elemente, dasselbe Ergebnis. Bei diesem kleinen Modell spart das nur wenige Sekunden, bei großen Modellen mit vielen Zeitschritten viel Rechenzeit und Speicher.

    1. `Rechtsklick Mesh → Insert → Sizing`, Auswahlfilter `Edge`, die beiden langen Kanten (oben und unten, im Bild blau) wählen: **Type** `Element Size` **5 mm** (0,005 m), **Behavior** `Hard`
    2. Ein zweites `Sizing` für die beiden kurzen Kanten (innen und außen, im Bild magenta): **Type** `Number of Divisions` **1**, **Behavior** `Hard`
    3. `Rechtsklick Mesh → Insert → Face Meshing`, die Fläche wählen: Das Netz wird regelmäßig (Mapped Mesh)
    4. Netz erzeugen und prüfen: 60 Elemente nebeneinander, eines über die Höhe

??? tip "Hilfe: Temperatur über die Zeit ablesen"
    1. `Rechtsklick Solution → Insert → Thermal → Temperature`, im `Detailfenster` bei **Geometry** die Außenkante wählen
    2. Genauso ein zweites Ergebnis für die Innenkante
    3. Lösen
    4. Ergebnis anklicken: Unter dem Grafikfenster zeigt **Graph** den Verlauf über die Zeit. Den Wert zu einer bestimmten Zeit liest man über **Display Time** ab (Kasten in Abschnitt 2)

<!-- Sollwerte aus tools/sollwerte/p4_wand.py (1D, quadratische Elemente, konsistente Wärmekapazitätsmatrix, Rückwärts-Euler, Netz 5 mm, Δt 20 s; ein Element über die Höhe gibt bei regelmäßigem Netz dieselben Werte wie viele): außen 600 s 30,507, 1800 s 34,053, 3600 s 36,128, 7200 s 37,916, 14400 s 39,358 °C; innen 14400 s 20,107 °C; stationär außen 41,98, innen 25,07 °C. Der Löser trifft die ANSYS-Werte der alten Seite (61 Elemente, Δt 15 s: 22,149 °C nach 15 s, 24,386 nach 60 s, 34,084 nach 1815 s) auf drei Nachkommastellen. ANSYS (Journal tools/ansys/p4, Felix 04.12.2026, SANSYS3): alle sieben Werte auf drei Nachkommastellen gleich, 1941 Knoten, 600 Elemente -->

## 2 · Zeitverlauf auswerten

Die Außenoberfläche der Wand ist im 2D-Modell die Außenkante (rechts), die Innenoberfläche die Innenkante (links). Auf beiden Kanten sind Minimum und Maximum gleich: Die Temperatur ändert sich nur über die Wanddicke.

!!! danger "Neu: Wert zu einer bestimmten Zeit ablesen"
    1. Ergebnis `Temperature` einfügen, bei **Geometry** die Außenkante wählen
    2. Im `Detailfenster` bei **Display Time** (voreingestellt `Last`) die Zeit in Sekunden eintragen: **3600**
    3. `Rechtsklick → Retrieve This Result`

### Temperatur der Außenoberfläche nach 1 h (3600 s) in °C

<div class="numeric-question" data-answer="36.13" data-tolerance="0.1" data-points="5" data-attempts="5" data-hints="Bei Display Time 3600 s eintragen, dann Retrieve This Result; Wärmeleitfähigkeit 0,72 und Wärmekapazität 780 in Engineering Data vertauscht?; Initial Temperature Value 20 °C statt 22 °C?; Heat Flux 700 W/m² und Konvektion beide auf der Außenkante?; Time Step 20 s und 60 Elemente über die Wanddicke?">
</div>

### Temperatur der Außenoberfläche nach 4 h (14 400 s) in °C

<div class="numeric-question" data-answer="39.36" data-tolerance="0.1" data-points="5" data-attempts="5" data-hints="Display Time Last (Ende der Rechnung); Step End Time 14400 s?; Density 2300 kg/m³ und Specific Heat Constant Pressure 780 J/(kg·K) beim Beton eingetragen?">
</div>

### Temperatur der Innenoberfläche nach 4 h in °C

<div class="numeric-question" data-answer="20.11" data-tolerance="0.05" data-points="5" data-attempts="5" data-hints="Ergebnis Temperature auf der Innenkante, Display Time Last (Ende der Rechnung)">
</div>

## 3 · Mit dem stationären Zustand vergleichen

Bliebe die Sonne für immer stehen, wäre die Wand außen **42,0 °C** und innen
**25,1 °C** warm (Rechnung unten).

??? info "Zum Nachrechnen: stationärer Zustand von Hand"
    Die Sonnenleistung teilt sich auf: Ein Teil geht außen an die Luft, der
    Rest fließt durch die Wand nach innen.

    $$
    \dot q_\mathrm{S} = \alpha_e\,(T_{se} - T_e) + \dot q
    \qquad
    T_{se} - T_i = \dot q \left(\frac{d}{\lambda} + \frac{1}{\alpha_i}\right)
    $$

    Mit $T_e = T_i = 20\ \mathrm{°C}$:

    $$
    \dot q = \frac{700}{30 \cdot \left(\frac{0{,}3}{0{,}72} + \frac{1}{8}\right) + 1}\ \mathrm{\tfrac{W}{m^2}} = 40{,}6\ \mathrm{\tfrac{W}{m^2}}
    \qquad
    T_{se} = 20 + 40{,}6 \cdot 0{,}542 = 42{,}0\ \mathrm{°C}
    \qquad
    T_{si} = 20 + \frac{40{,}6}{8} = 25{,}1\ \mathrm{°C}
    $$

    - $\dot q_\mathrm{S} = 700$ W/m²: aufgenommene Sonnenleistung
    - $\dot q$: Wärmestromdichte durch die Wand nach innen
    - $\alpha_e = 30$, $\alpha_i = 8$ W/(m²·K): Wärmeübergangskoeffizient außen und innen
    - $T_e$, $T_i$: Temperatur der Außenluft und der Raumluft
    - $T_{se}$, $T_{si}$: Temperatur der Außen- und der Innenoberfläche
    - $d = 0{,}3$ m: Wanddicke, $\lambda = 0{,}72$ W/(m·K): Wärmeleitfähigkeit

### Zum Nachdenken: Reicht für diese Wand eine stationäre Rechnung?

Gefragt ist, wie viel Wärme an einem sonnigen Vormittag in den Raum gelangt.

<div class="multiple-choice-question" data-correct="B" data-points="5" data-attempts="1">
  <div class="mc-options">
    <div class="mc-option" data-value="A">
      <input type="radio" id="p4sta" name="p4st">
      <label for="p4sta">Ja, nach 4 h ist der stationäre Zustand fast erreicht: außen fehlen nur noch 2,6 K</label>
    </div>
    <div class="mc-option" data-value="B">
      <input type="radio" id="p4stb" name="p4st">
      <label for="p4stb">Nein, stationär wäre die Innenseite 25,1 °C warm, nach 4 h sind es erst 20,1 °C: Die stationäre Rechnung überschätzt die Wärme, die in den Raum gelangt</label>
    </div>
    <div class="mc-option" data-value="C">
      <input type="radio" id="p4stc" name="p4st">
      <label for="p4stc">Nein, stationär wäre die Wand kälter, weil die Speicherwirkung fehlt</label>
    </div>
  </div>
</div>

<div class="solution-images" markdown="1">

### Lösung

<figure style="text-align:center;">
  <img src="../../images/p4_profile.excalidraw.png" alt="Temperatur über die Wanddicke nach 10 Minuten, 1 Stunde, 4 Stunden und 24 Stunden sowie stationär: Die Wärme dringt von außen langsam ein, nach 4 Stunden ist sie gerade innen angekommen" class="no-lightbox">
</figure>

- **Außen:** nach 1 h **36,1 °C**, nach 4 h **39,4 °C**. Anfangs steigt die Temperatur schnell, dann immer langsamer
- **Innen:** nach 4 h **20,1 °C**. Die Wärme ist gerade erst angekommen
- **Stationär:** außen 42,0 °C, innen 25,1 °C, bis auf 0,1 K erreicht nach gut zwei Tagen gleichbleibender Sonne. So lange scheint sie nie: Für einen Tagesverlauf braucht es die instationäre Rechnung
- **Wo bleibt die Sonnenleistung?** Nach 4 h gehen 581 von 700 W/m² außen an die Luft, 119 W/m² fließen in die Wand und werden dort gespeichert

</div>

Weiter mit [Zeitschritt und Netz](../Zeitschritt.md).
