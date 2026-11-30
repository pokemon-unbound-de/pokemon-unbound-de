# Bekannte Fehler – Pokémon Unbound auf Deutsch

Automatisch erzeugt aus der internen Fehlerliste (Stand 30.11.2026). Nicht von Hand bearbeiten.
Neue Fehler bitte mit Ort + Screenshot auf Discord melden: `#stable-bugs` (Stable 1.0.1) oder `#port-bugs` (Port 2.1.1.1).

| Nr. | Problem | Status |
|---|---|---|
| 60 | Stockwerke EN (B2F, 1F …) → „2. UG, 1. UG, EG, 1. OG, 2. OG …“ global … | offen (P1) |
| 17 | Datum DE-Format, Doppelfragen Speichern/Attacke lernen | offen (P2) |
| 24 | Kampf-Intro „Arenaleiter“ bei Frauen (+ Thronfolgerin, Ass-Trainerin) | offen (P2) |
| 117 | Pokédex-Einträge nicht kanonisch („Dieses Meeres-Pokémon …“ bei Dragoran) | eigener Track |
| 132 | Feature Port: Link-Kampf reparieren (FR-Routine beschädigt, laut Leitplanke … | offen (P2) |
| 142 | Dialogwerkstatt: Spielbegriffe noch änderbar, Vorschau doppelt | eigener Track |
| 69 | „Poké Mart“ in Texten + Schild-Tileset („MARKT“) | offen (P3) |
| 145 | Weitere Karten mit Map-Skript-Tabelle voller Fremdbytes | offen (P3) |
| 149 | Würfel-Menü: Reststrich neben „Missionslog“ (Grafik- oder Fensterrest; der … | offen (P3) |
| 23 | Spieler-Pronomen dort, wo das Original nicht verzweigt (13 neutrale Texte) | folgt im Port (Unbound 2.x) |
| 139 | Kanon-Abweichungen Items/Attacken (z. B. Glare „Giftblick“ ≠ „Schlangenblick“, … | folgt im Port (Unbound 2.x) |
| 47 | Deutsche Tastatur (QWERTZ/Umlaute) in Namenseingabe | folgt im Port (Unbound 2.x) |

## Port auf Unbound 2.1.1.1 (Release Candidate)

Aus der Fehlerliste des Ports, automatisch erzeugt. Diese Punkte betreffen den Port für Unbound 2.1.1.1.

| Nr. | Problem | Status |
|---|---|---|
| PORT-013 | Pokédex A-Z-Liste nicht nach deutschen Namen sortiert, nur 809 von 905 Einträgen numerisch sichtbar: Pokédex, A-Z-Ansicht | offen (P2) |
| PORT-021 | Namenseingabe: Tasten englisch (Grafik): Namenseingabe, Tastatur | offen (P2) |
| PORT-055 | MARKT-Schild: Buchstaben haben verschiedene Farben | offen (P2) |
| PORT-062 | MARKT-Schild auf der Karte uneinheitlich: an manchen Orten zu eng, an anderen richtig, aber blau; bei der blauen Variante ragt das „T“ heraus. Blau darf bleiben (Nevio), das T muss ins Schild | offen (P1) |
| PORT-065 | Attackenbeschreibung: Punkte von Ä/Ö/Ü in der ersten Zeile ragen über den oberen Rand („Überträgt per Suggestion…“) | offen (P3) |
| PORT-097 | Musik bleibt leise, nachdem man die Box über Porygon geöffnet hat | offen (P2) |
| PORT-099 | DexNav: Die Leiste unten zeigt „B Back“ (Grafik im Kachelbild, kein Text) | offen (P3) |
| PORT-100 | Trainerklasse heißt im Port „Terror-Granbull“, in der Stable „Schreckliche Granbull“ | offen (P3) |
| PORT-101 | Drei Textverbesserungen aus der Dialogwerkstatt: „deinem Klebekörper“, „flackern“, „unterwegs zu sein“ | offen (P3) |

### Behoben in rc.1

Mit dem Update port-v2.0.0-rc.1 behoben und geprüft. Hast du den Fehler noch, prüfe bitte zuerst die Version deiner ROM.

| Nr. | Problem | Status |
|---|---|---|
| PORT-005 | Kampfmenü-Terminologie und EN-Rest: Trainerkampf, Aktionsmenü | behoben in rc.1 |
| PORT-015 | Etikett zeigt fremden Text (zeigerloser Text als Freispeicher überschrieben): Trainerpass, Feld Geld | behoben in rc.1 |
| PORT-018 | Pokédex: englische Etiketten und Einheiten (No, Ht/Wt, Fuß/Zoll, lbs): Pokédex, Liste und Eintrag | behoben in rc.1 |
| PORT-019 | Datum im englischen Format: Trainerpass, Speicherbox | behoben in rc.1 |
| PORT-020 | Namen und Etiketten weichen von der 1.0-Version ab (Mom, Alt): Namensschild, Rivale, Schwierigkeit, Speicherbox-Label | behoben in rc.1 |
| PORT-036 | Pokémon-Ruf als Attackenname übersetzt: Eishöhle, Ruf von Sandamer („Schlitzer!“) | behoben in rc.1 |
| PORT-038 | Entwicklung: Hintergrund zerstört: Entwicklungs-Szene, Hintergrund zerstört | behoben in rc.1 |
| PORT-040 | Englische Beschriftungen in der PC-Box: PC-Box: „PKMN DATA“, „PARTY POKéMON“, „CLOSE BOX“ | behoben in rc.1 |
| PORT-041 | Trainerpass/Orden: Kopfgrafik „LEAGUE BADGES“ englisch, in 1.0.1 DE schon übersetzt | behoben in rc.1 |
| PORT-042 | Marktschild „MART“ auf der Karte (Schneestadt u. a.), soll „MARKT“ | behoben in rc.1 |
| PORT-043 | Pokémon-Werte: Beschriftung „KP“ nicht zentriert (Grafik) | behoben in rc.1 |
| PORT-044 | Menü „Pokémon-Liste“ soll „Pokémon-Team“ heißen | behoben in rc.1 |
| PORT-047 | Eishoehle, Dialog Kai: "getting poisoned zu verhindern" (Mischsatz) | behoben in rc.1 |
| PORT-048 | PC-Box, Ansicht Team: Knopf "CANCEL" englisch (Box sonst schon mit DE-Grafiken) | behoben in rc.1 |
| PORT-049 | PC-Box: "Merk" statt "Markieren" | behoben in rc.1 |
| PORT-050 | PC-Box, Markieren-Menue: "CANCEL" englisch | behoben in rc.1 |
| PORT-051 | Optionen/Allgemein: Erklaerung zu "Speicherfrage" ("Fragt oft nach dem Speichern.") von Nevio angestrichen | behoben in rc.1 |
| PORT-053 | Pokedex-Eintrag: "Nr.447Riolu" statt "Nr. 447 Riolu" (Kopfzeile aller Eintraege) | behoben in rc.1 |
| PORT-054 | wie PORT-044 (wieder offen): Beta : Startmenue zeigt weiter "Pokemon-Liste" (QS ROT, Nevio bestaetigt) | behoben in rc.1 |
| PORT-056 | Tonoptionen "Staedtemusik": Werteliste teils englisch, teils deutsch (beim Durchschalten) | behoben in rc.1 |
| PORT-057 | Wildkampf, Faehigkeit Schnueffler (Frisk): "Knarksel and found its Trank!" | behoben in rc.1 |
| PORT-058 | Pokedex-Eintrag Nebulak: Text links abgeschnitten ("Mit gasartigem Koerper ...") | behoben in rc.1 |
| PORT-059 | Pokedex Seite 5/8 (Werte): "HP, Atk, Def, SpA, SpD, Spe" englisch (Nebulak) | behoben in rc.1 |
| PORT-069 | Pokémon-Werte, Seite Fleißpunkte/IS: Die Etiketten zeigen Textreste („kte:“ in der IS-Zeile, „reme Supernase“ als KP-Etikett, ein Dialogtext als SVe-Etikett). Kein Absturz | behoben in rc.1 |
| PORT-070 | Trainerklassen-Namen englisch, z. B. in Kampfansagen: „Light of Ruin Leader“, „Light of Ruin Admin“, „Light of Ruin“, „Terror Granbull“, „Black Ferrothorn“, „Science Society“ | behoben in rc.1 |
| PORT-071 | Item-Meldung: „im Zygarde-Würfel“, gemeint ist der Würfel, also der Beutel (EN „in the Cube“) | behoben in rc.1 |
| PORT-072 | Ruhmeshalle/Trainer-News: „In …, took on …’s … with … and won …!“ englisch | behoben in rc.1 |
| PORT-073 | Zählung beim Item-Einsatz: „1, 2, and … Poof!“ englisch | behoben in rc.1 |
| PORT-074 | Kampf: „[Pokémon]’s [Item] hurt [Pokémon]!“ englisch (B5) | behoben in rc.1 |
| PORT-075 | Gesang „Shard de Battle! … Yah, yah!“ englisch | behoben in rc.1 |
| PORT-076 | Luftballon platzt: „[Pokémon]’s [Item] popped!“ englisch | behoben in rc.1 |
| PORT-077 | Aufwecken im Menü: „[Pokémon] woke up.“ englisch | behoben in rc.1 |
| PORT-078 | Attacke gelernt: „[Pokémon] learned [Attacke].“ englisch | behoben in rc.1 |
| PORT-079 | Mitnahme: „[Pokémon] picked up one [Item]!“ englisch | behoben in rc.1 |
| PORT-080 | TM auf ein Pokémon, das die Attacke schon kann: „already knows“ englisch | behoben in rc.1 |
| PORT-081 | Statusnamen in Kampfmeldungen (Heilung durch Beere/Fähigkeit): „sleep“, „burn“, „love“, „mental“, „Taunt“ englisch | behoben in rc.1 |
| PORT-082 | Wesensliste mit Werten: „Lonely: +Attack -Defense“ und „Relaxed: +Defense -Speed“ englisch, die anderen 23 deutsch | behoben in rc.1 |
| PORT-083 | Restliste englischer Texte, Teil 1: 41 Texte noch englisch, u. a. Abspann-Rollen, Stein-Auswahl, „Bag“, „Exit“, „Cube“, „50/500 COINS“, „Moves“, „Can’t get frostbite.“, Deoxys-Dex | behoben in rc.1 |
| PORT-084 | Restliste englischer Texte, Teil 2: 40 Texte noch englisch, u. a. „Pearl“, „Honey“, „See…?“, „Glimmer Isle“, „Marlon“, 2× „Battleground“; dazu 13 EasyChat-Wörter | behoben in rc.1 |
| PORT-085 | Typ Unlicht: Tabelle A Platz 17 noch „Dark“, Tabelle B gekürzt „Unlich“ | behoben in rc.1 |
| PORT-086 | 24 Attackennamen #743–766 (Legends Arceus, z. B. „Dire Claw“, „Wave Crash“) englisch | behoben in rc.1 |
| PORT-087 | Neue Schlüsselitems aus 2.1.1.1: „Time Turner“, „Notebook“, „Porta-PC“ englisch | behoben in rc.1 |
| PORT-088 | Beutel-Menü „Wegwerf.“ (EN „Toss“, gekürzt); Vorschlag „Müll“ wie in älteren Spielen | behoben in rc.1 |
| PORT-089 | TM048 heißt „Fähig.tausch“; Vorschlag „Wertewechsel“ (offizieller Name) | behoben in rc.1 |
| PORT-090 | Bandennamen uneinheitlich („Schwarz-[Name]-Bande“, „Schwarze Flambirex“, „Schwarzeber“), Satz „wie es alle der …-Bande besitzen“ holprig | behoben in rc.1 |
| PORT-091 | „Schattenvogt“ (ein Wort) neben „Schatten Rüpel“ im selben Kampf | behoben in rc.1 |
| PORT-093 | Kampfansage: kein neuer Absatz nötig, „Los, [Pokémon]“ in eine Zeile | behoben in rc.1 |
| PORT-094 | Bindestrich als Gedankenstrich, z. B. „Trotzdem danke, [Name] - er war viel stärker …“ | behoben in rc.1 |
| PORT-095 | Pension: „… verbunden. -Pokémon-Pension“ mit Bindestrich vor „Pokémon“ | behoben in rc.1 |
| PORT-096 | Item-Funde einheitlich wie „hat 10x Supertrank gefunden“ | behoben in rc.1 |
| PORT-098 | Statistik-Scanner, TM/VM-Liste: VM-Nummern heißen noch HM001–HM008 | behoben in rc.1 |

### Kein Fehler der Übersetzung

Geprüft: Diese Punkte verhalten sich wie im englischen Original, sind im Spiel nicht erreichbar oder bewusst so entschieden.

| Nr. | Problem | Status |
|---|---|---|
| PORT-014 | Frage und Warnung zur düsteren Story-Version englisch: Spielstart, Auswahl der Story-Version | kein Fehler der Übersetzung |
| PORT-028 | Zeichen in „No$GBA“ falsch dargestellt: Intro, Emulatorfrage („No$GBA“ zeigt falsches Zeichen) | kein Fehler der Übersetzung |
| PORT-045 | Nach Rückgabe des Pakets an Prof. Lärch: NPC erklärt Karte, das X zeigt immer das nächste Ziel (neu in 2.1.1.1, nicht in 1.0.1) | kein Fehler der Übersetzung |
| PORT-046 | Cheat-Liste für Nevio (2.1.1.1-Port und 1.0.1, Delta/mGBA): XP, Sonderbonbon, Geld, durch Wände, Reihenfolge, sicher/Experiment, vorher speichern | kein Fehler der Übersetzung |
| PORT-052 | Option "Speicherfrage: Ein" fragt vor Kaempfen und Story-Ereignissen nach dem Speichern | kein Fehler der Übersetzung |
| PORT-092 | Kürzel FP/IS irritieren (bekannt als EVs/DVs) | kein Fehler der Übersetzung |
