# Praktikum 4 in ANSYS automatisch aufbauen und auswerten

Das Journal baut die vier Rechnungen der Kursseite als ein Workbench-Projekt auf, löst sie und schreibt die
Ergebnisse neben die Sollwerte.

| System | Seite | Netz, Zeitschritt, Endzeit |
|---|---|---|
| Betonwand | Beispiel 1 | 5 mm, 20 s, 4 h |
| Betonwand_grob | Beispiel 2 (Unterschwingen) | 15 mm, 0,6 s, 60 s |
| Uebung1 | Außenwand (auf der Seite Übung 2) | 5 mm, 15 s, 2 h |
| Uebung2 | Fußbodenheizung (auf der Seite Übung 1) | 2 mm, 30 s, 4 h |

## So starten

1. Diesen Ordner auf den Windows-Rechner kopieren, z. B. nach `D:\fkaule\FEM_Thermodynamik\P4\r1\`. Gebraucht werden
   `p4_aufbauen.wbjn`, `p4_mechanical.py` und die drei `.step`-Dateien
2. Workbench öffnen, leeres Projekt
3. `File > Scripting > Run Script File…`, `p4_aufbauen.wbjn` wählen
4. Warten: Mechanical geht viermal auf und wieder zu
5. Im selben Ordner liegen danach:
   - `p4_ergebnisse_<Zeit>.txt`: jeder Wert mit Soll, Abweichung und „ok“ oder „AUSSERHALB“
   - `p4_<Zeit>.log`: jeder Schritt mit Uhrzeit, Fehler mit Ort
   - `P4_Instationaer.wbpj` und `.wbpz`: das Projekt zum Öffnen

Zweiter Versuch: neuer Ordner (`r2`), das Journal überschreibt kein vorhandenes Projekt.

## Was vom Weg der Studierenden abweicht

- Geometrie kommt als STEP (`p4_geometrie.py`), nicht aus SpaceClaim
- Übung 1: zwei getrennte Flächen ohne Share Topology, Mechanical verbindet sie mit einem Kontakt. Thermisch ist
  das wie fest verbunden; die Ergebnisdatei nennt den Kontakt
- Randbedingungen stehen als Tabelle mit demselben Wert bei 0 s und bei der Endzeit

## Wenn etwas nicht klappt

Die Datei `p4_<Zeit>.log` zurückmelden. Das Skript probiert bei Einstellungen, deren Schreibweise in der
Automatisierung unsicher ist (Analysis Settings, Initial Temperature, Einheiten), mehrere Varianten und schreibt auf,
welche gegriffen hat.

Gelaufen am 04.12.2026 auf SANSYS3 in 16 Minuten: alle 23 Werte innerhalb der Toleranz, bei allen Einstellungen griff
die erste Variante.

# Lauf 2: Stufe 2 und 3 (Tagesverlauf, Anfangszustand)

**Anlass:** Praktikum 4 hat seit 08.12.2026 drei Stufen. Stufe 2 (Randbedingungen als Tabelle über die Zeit) und
Stufe 3 (Anfangszustand) bringen vier neue Rechnungen, deren Sollwerte bisher nur aus dem eigenen Löser stammen.

**Ungetestet in diesem Lauf**
- Netz der Kursseite an allen Wänden: `Sizing` auf den langen Kanten (Elementgröße, `Hard`), `Number of Divisions` 1 auf den kurzen Kanten, `Face Meshing`. Klappt eine Einstellung nicht, steht im Log, was Mechanical anbietet; die Ergebnisdatei nennt die Elementzahl und warnt, wenn sie nicht passt
- Tabelle mit mehr als zwei Zeilen an `Heat Flux` und an `Ambient Temperature` einer Konvektion
- Anfangstemperatur 12 °C statt 20 °C
- Steady-State Thermal, deren Solution mit dem Setup einer Transient Thermal verknüpft ist (`DataTransferFrom` im Journal)
- Ergebnis `Maximum Over Time` in einer thermischen Analyse (nur zur Information, ohne Sollwert)

**Was gemessen wird** (Ergebnis `Temperature` auf der genannten Kante, Sollwerte aus `tools/sollwerte/p4_wand.py`)

| System | Kennung | Ort | Zeiten | Sollwerte |
|---|---|---|---|---|
| Betonwand | wand | außen, innen | 600 s bis 4 h | wie Lauf 1 (außen 4 h 39,358 °C), jetzt mit 60 statt 600 Elementen |
| Betonwand_grob | wand_grob | außen, ganzes Modell | 6 s, 60 s | kleinste Temperatur 19,883 °C, mit 20 Elementen |
| Tag_Beton | tag_beton | außen (x = 300 mm), innen (x = 0) | 3, 6, 9, 12, 18, 24 h | außen 6 h 37,140 °C, innen 12 h 20,863 °C und weitere |
| Tag_Aussenwand | tag_wdvs | außen (x = 315 mm), Trennfuge (x = 175 mm), innen | 3 bis 12 h | außen 6 h 43,078 °C, innen 12 h 20,134 °C und weitere |
| Drei_Tage_20 | tage3_20 | innen, außen | 6, 24, 48, 72 h | innen 72 h 19,725 °C |
| Drei_Tage_12 | tage3_12 | innen, außen | 6, 24, 48, 72 h | innen 6 h 16,790 °C, 72 h 19,716 °C |
| Nacht und Tag_nach_Nacht | start_nacht | innen, außen | stationär, dann 6, 12, 18, 24 h | Nacht innen 18,261 °C, außen 12,464 °C; innen 6 h 18,399 °C |

**So starten**
1. Neuen Ordner anlegen, z. B. `...\P4\r2\`, und hineinkopieren: `p4_stufen23.wbjn`, `p4_mechanical.py`,
   `p4_betonwand.step`, `p4_aussenwand.step`
2. Workbench öffnen, leeres Projekt, `File > Scripting > Run Script File…`, `p4_stufen23.wbjn`
3. Warten: Mechanical geht siebenmal auf und zu. Dauer geschätzt 30 bis 40 Minuten (die beiden Rechnungen über
   drei Tage haben je 4320 Zeitschritte)

**Was zurückkommt:** `p4_ergebnisse_<Zeit>.txt`, `p4_<Zeit>.log`, `P4_Stufen23.wbpz`, alle im selben Ordner.

**Wenn etwas nicht klappt**
- „WARNUNG: Start ist nicht ungleichmäßig“: Die Verknüpfung Solution → Setup ist nicht entstanden. Die übrigen vier
  Systeme sind davon nicht betroffen; Log zurückmelden
- „WARNUNG … Zeilen gesetzt, … zurückgelesen“: Mechanical hat die Tabelle nicht ganz übernommen; Log zurückmelden
- Ein System scheitert: Die anderen laufen trotzdem, jede Meldung steht mit Uhrzeit im Log

**Gelaufen am 08.12.2026** (SANSYS3, 33 Minuten, noch ohne das Streifennetz und ohne die Systeme von Stufe 1): Tag_Beton,
Tag_Aussenwand, Drei_Tage_20 und Drei_Tage_12 treffen alle Sollwerte auf drei Nachkommastellen. Die Verknüpfung
scheiterte: `DataTransferFrom` kennt `ToComponentName` nicht, die Transient Thermal startete mit 22 °C überall.

# Lauf 3: was nach Lauf 2 offen ist

**Anlass:** die Verknüpfung Steady-State Thermal → Transient Thermal (Stufe 3, Beispiel) und das Netz der Kursseite
(Elementgröße nur in Richtung des Wärmestroms, ein Element über die Höhe).

**Ungetestet in diesem Lauf**
- Verknüpfung über `Solution.TransferData(TargetComponent=Setup)` im Journal; scheitert sie, versucht das
  Mechanical-Skript, `Initial Temperature` selbst auf `Non-Uniform Temperature` mit der stationären Analyse zu stellen
- `Sizing` auf Kanten (`Element Size` und `Number of Divisions`, `Hard`) und `Face Meshing`

**Was gemessen wird**

| System | Kennung | Worauf es ankommt | Sollwerte |
|---|---|---|---|
| Betonwand | wand | 60 Elemente, Werte wie Lauf 1 | außen 4 h 39,358 °C, innen 4 h 20,107 °C |
| Betonwand_grob | wand_grob | 20 Elemente, Unterschwingen | kleinste Temperatur 19,883 °C |
| Tag_Aussenwand | tag_wdvs | 63 Elemente in zwei Körpern | außen 6 h 43,078 °C |
| Nacht und Tag_nach_Nacht | start_nacht | Start ungleichmäßig | innen 6 h 18,399 °C, 24 h 19,543 °C; außen 6 h 36,475 °C |

**So starten:** neuer Ordner mit `p4_lauf3.wbjn`, der **neuen** `p4_mechanical.py`, `p4_betonwand.step`,
`p4_aussenwand.step`; Workbench leer, `Run Script File…`, `p4_lauf3.wbjn`. Dauer geschätzt 15 Minuten.

**Was zurückkommt:** `p4_ergebnisse_<Zeit>.txt` und `p4_<Zeit>.log`.

**Gelaufen am 14.12.2026, 11:31 (18 Minuten):** alle 28 Werte mit Sollwert auf drei Nachkommastellen getroffen.
- Verknüpfung über `TransferData` entstand im ersten Anlauf; Mechanical zeigt `Initial Temperature` =
  `Non-Uniform Temperature`, `Initial Temperature Environment` = `Steady-State Thermal`, `Time` = `End Time`
- Streifennetz: 60 Elemente (5 mm), 20 Elemente (15 mm), 63 Elemente in der gedämmten Wand; Werte wie mit dem
  Netz überall 5 mm
- Rechenzeit: Betonwand 4 h 66 s, gedämmte Wand 24 h 123 s, Tag nach der Nacht 103 s
