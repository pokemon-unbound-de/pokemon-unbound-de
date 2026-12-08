# Bekannte Fehler – Pokémon Unbound auf Deutsch

Automatisch erzeugt aus unserer Fehlerliste (Stand 08.12.2026). Nicht von Hand bearbeiten.
Neue Fehler bitte mit Ort + Screenshot auf Discord melden: `#port-bugs` (Version für Unbound 2.1.1.1) oder `#stable-bugs` (Version für Unbound 1.0.1).

| Nr. | Problem | Status |
|---|---|---|
| 132 | Link-Kampf in der Version für Unbound 2.1.1.1 reparieren (FR-Routine beschädigt) | offen (P2) |
| 142 | Dialogwerkstatt: Spielbegriffe noch änderbar, Vorschau doppelt | eigener Track |
| 145 | Weitere Karten mit Map-Skript-Tabelle voller Fremdbytes | offen (P3) |

## Port auf Unbound 2.1.1.1

Aus der Fehlerliste des Ports, automatisch erzeugt. Diese Punkte betreffen den Port für Unbound 2.1.1.1.

Zurzeit ist kein Punkt offen.

### Behoben in Port v2.1.0

Mit dem Update port-v2.1.0 behoben und geprüft. Hast du den Fehler noch, prüfe bitte zuerst die Version deiner ROM.

| Nr. | Problem | Status |
|---|---|---|
| PORT-021 | Namenseingabe: Tasten englisch (Grafik): Namenseingabe, Tastatur | behoben in Port v2.1.0 |
| PORT-065 | Attackenbeschreibung: Punkte von Ä/Ö/Ü in der ersten Zeile ragen über den oberen Rand („Überträgt per Suggestion…“) | behoben in Port v2.1.0 |
| PORT-100 | Trainerklasse heißt im Port „Terror-Granbull“, in der Stable „Schreckliche Granbull“ | behoben in Port v2.1.0 |
| PORT-102 | MARKT-Schild nachts gelb (Drescheim, 2.0.1) | behoben in Port v2.1.0 |
| PORT-103 | Wertescanner-Kopf „FP DV“: DV ist englisch, Kanon FP und IS | behoben in Port v2.1.0 |
| PORT-104 | Geburtstags-Umfrage Pokémon-Center Bellinburg: „2006/02/27“ statt TT.MM.JJJJ (Trainerpass schon deutsch) | behoben in Port v2.1.0 |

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

## Aus dem Original (Stable und Port)

Diese Fehler stecken schon im englischen Pokémon Unbound und sind keine Fehler der Übersetzung.

- **Speicherfehler** (aus dem Original): Ein abgebrochener Speichervorgang kann den Spielstand beschädigen (Sektor 30/31). Den Fehler konnten wir auch in der englischen Originalfassung von Pokémon Unbound nachstellen. Unser Schutz aus Stable v1.0.3 und Port v2.0.1 bleibt in jedem Update erhalten. Lass jeden Speichervorgang zu Ende laufen.
