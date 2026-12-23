# Wie wir Pokémon Unbound übersetzt haben

[Zurück zur Übersicht](../README.md)

**Warum reines Texttauschen nicht reicht:** Deutsche Sätze sind im Schnitt rund 12 % länger als englische, und eine 32-MB-ROM hat kaum echten Freiraum. Nicht jeder scheinbar leere Bereich ist frei: In der Version für Unbound 2.1.1.1 lagen 56 Strukturreferenzen in einem Block, der leer aussah. 922 Zeiger springen mitten in Texte. Und über den Zeilenumbruch entscheidet die Pixelbreite (208 px im Dialog), nicht die Zeichenzahl.

**Unser Weg:**
- **Am Platz zuerst:** Texte bleiben an ihrer Originalstelle, solange sie passen. Im Testbau für Unbound 2.1.1.1 stieg diese Zahl von 6.311 auf 8.978 Texte, es bleiben 46.023 Byte frei und eine feste Reserve von 25 KB.
- **Schutz lebender Zeigerziele:** Ein eigenes Gate schützt 87 Ziele in der Version für Unbound 2.1.1.1 und 656 in der für Unbound 1.0.1. Auch Titelbild und `MARKT`-Schilder wurden am Platz ersetzt und per Rücklesen geprüft.
- **Feste Prüfungen vor jedem Bau:** Pixelbreite, Zeilenzahl, Steuercodes, Kanon-Sperrliste und Bytebudget. Der statische Zähler für sichtbares Englisch sank von 1.654 auf 9.
- **Zwei Versionen, ein Kanon:** Beide Versionen entstehen reproduzierbar aus sauberen Basis-ROMs, geprüft per Prüfsumme und mit echten Speicherproben im Emulator.
- **Dialogwerkstatt und Sprach-Schliff:** 348 von Nevio bearbeitete Zeilen aus der Dialogwerkstatt (Export vom 05.12.) sind das Stil-Vorbild für natürlichere Story-Dialoge; 166 davon stecken direkt in v2.1.0, 217 in v1.1.0. Eine unabhängige Blind-Stichprobe von 60 Texten trennt echte Fehler von Geschmacksfragen.
- **Spieltest-Bot:** Ein Emulator-Bot spielt Abschnitte selbst durch und meldet englische Reste, Überläufe und Hänger.
- **KI hilft, Menschen entscheiden:** KI-Werkzeuge übernahmen Scans, Skripte und Entwürfe. Kanon, Qualität und jede Freigabe lagen bei Menschen.

## Was der Bot nicht findet

Im Dezember meldete der Bot in 35.606 Gesprächen keinen englischen Text mehr. Trotzdem stand im Menü des Safari-Spiels noch „Skip“, gefunden von Nevio beim Spielen. Der Bot spricht vor allem Figuren an und öffnet nicht jedes Menü. Deshalb zählt für uns am Ende immer, was Menschen im Spiel sehen.

## Zahlen

| Kennzahl | Wert | Stand |
|---|---|---|
| Skripttexte einzeln im echten Textfenster geprüft | 8.644 (Linie 2.x), 7.798 (Linie 1.x) | 16.12.2026 |
| Bot im Spiel: Spielstände, Gespräche, verschiedene Texte | 19, 35.606, 1.198 | 15.12.2026 |
| Abbrüche im Dauerlauf, davon durch die Übersetzung | 22, davon 0 (jeder auf DE und EN wiederholt) | 15.12.2026 |
| Prüfungen vor jedem Bau | 43 | 15.12.2026 |
| Textzeilen geprüft, Auffälligkeiten, echte Korrekturen | 19.489, 865, 75 | 15.12.2026 |
| Behobene Fehler: Community, eigenes Spielen, Prüfkette | 94: 39, 34, 21 | 15.12.2026 |
| Offizielle Pokédex-Texte | 676 von 994 (Linie 2.x), 661 von 901 (Linie 1.x) | 08.12.2026 |
| Commits | 1.434 in 25 Wochen | 15.12.2026 |

- **Praxisbericht** mit allen Zahlen für andere ROM-Hacker (ohne ROM-Daten und Spieltext): [docs/PRAXISBERICHT.md](PRAXISBERICHT.md) · **Port-Bau:** [docs/PORT_BAU.md](PORT_BAU.md)
- **Glyphwerk v1.0.0**, unser offenes Werkzeug für GBA-Übersetzungen (MIT-Lizenz): **[github.com/glyphwerk/glyphwerk](https://github.com/glyphwerk/glyphwerk)**. Austauschformate für Übersetzungsplattformen, offizielle Begriffe, KI-Entwürfe mit eigenem API-Schlüssel oder lokalem Modell, Prüfwerkstatt mit Vier-Augen-Freigabe.
- **Mitwirkende gesucht:** neue Spielprofile, Sprachen, Prüfungen und Doku. Einstiegsaufgaben tragen das Label „good first issue“.
