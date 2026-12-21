# Bekannte Fehler: Pokémon Unbound auf Deutsch

Automatisch erzeugt aus unserer Fehlerliste (Stand 21.12.2026). Nicht von Hand bearbeiten.
Neue Fehler bitte mit Ort + Screenshot auf Discord in `#stable-bugs` melden, mit Unbound-Version (1.0.1 oder 2.1.1.1) und deutscher Versionsnummer.

| Nr. | Problem | Status |
|---|---|---|
| 132 | Link-Kampf in der Version für Unbound 2.1.1.1 reparieren (FR-Routine beschädigt) | offen (P2) |
| 142 | Dialogwerkstatt: Spielbegriffe noch änderbar, Vorschau doppelt | eigener Track |
| 145 | Weitere Karten mit Map-Skript-Tabelle voller Fremdbytes | offen (P3) |

## Linie 2.x für Unbound 2.1.1.1

Aus der Fehlerliste der Linie 2.x, automatisch erzeugt. Diese Punkte betreffen nur die Version für Unbound 2.1.1.1.

Zurzeit ist kein Punkt offen.

### Behoben in Linie 2.x v2.1.0

Mit dem Update port-v2.1.0 behoben und geprüft. Hast du den Fehler noch, prüfe bitte zuerst die Version deiner ROM.

| Nr. | Problem | Status |
|---|---|---|
| PORT-021 | Namenseingabe: Tasten englisch (Grafik): Namenseingabe, Tastatur | behoben in Linie 2.x v2.1.0 |
| PORT-065 | Attackenbeschreibung: Punkte von Ä/Ö/Ü in der ersten Zeile ragen über den oberen Rand („Überträgt per Suggestion…“) | behoben in Linie 2.x v2.1.0 |
| PORT-100 | Trainerklasse heißt in Linie 2.x „Terror-Granbull“, in Linie 1.x „Schreckliche Granbull“ | behoben in Linie 2.x v2.1.0 |
| PORT-102 | MARKT-Schild nachts gelb (Drescheim, 2.0.1) | behoben in Linie 2.x v2.1.0 |
| PORT-103 | Wertescanner-Kopf „FP DV“: DV ist englisch, Kanon FP und IS | behoben in Linie 2.x v2.1.0 |
| PORT-104 | Geburtstags-Umfrage Pokémon-Center Bellinburg: „2006/02/27“ statt TT.MM.JJJJ (Trainerpass schon deutsch) | behoben in Linie 2.x v2.1.0 |

### Kein Fehler der Übersetzung

Geprüft: Diese Punkte verhalten sich wie im englischen Original, sind im Spiel nicht erreichbar oder bewusst so entschieden.

| Nr. | Problem | Status |
|---|---|---|
| PORT-013 | Pokédex A-Z-Liste nicht nach deutschen Namen sortiert, nur 809 von 905 Einträgen numerisch sichtbar: Pokédex, A-Z-Ansicht | aus dem Original |
| PORT-014 | Frage und Warnung zur düsteren Story-Version englisch: Spielstart, Auswahl der Story-Version | kein Fehler der Übersetzung |
| PORT-028 | Zeichen in „No$GBA“ falsch dargestellt: Intro, Emulatorfrage („No$GBA“ zeigt falsches Zeichen) | aus dem Original |
| PORT-045 | Nach Rückgabe des Pakets an Prof. Lärch: NPC erklärt Karte, das X zeigt immer das nächste Ziel (neu in 2.1.1.1, nicht in 1.0.1) | aus dem Original |
| PORT-052 | Option "Speicherfrage: Ein" fragt vor Kaempfen und Story-Ereignissen nach dem Speichern | aus dem Original |
| PORT-092 | Kürzel FP/IS irritieren (bekannt als EVs/DVs) | kein Fehler der Übersetzung |
| PORT-097 | Musik bleibt leise, nachdem man die Box über Porygon geöffnet hat | aus dem Original |

## Aus dem Original (beide Linien)

Diese Fehler stecken schon im englischen Pokémon Unbound und sind keine Fehler der Übersetzung.

- **Speicherfehler** (aus dem Original): Ein abgebrochener Speichervorgang kann den Spielstand beschädigen (Sektor 30/31). Den Fehler konnten wir auch in der englischen Originalfassung von Pokémon Unbound nachstellen. Unser Speicherschutz (seit Linie 1.x v1.0.3 und Linie 2.x v2.0.1) bleibt in jedem Update erhalten. Lass jeden Speichervorgang zu Ende laufen.
