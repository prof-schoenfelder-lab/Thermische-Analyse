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
