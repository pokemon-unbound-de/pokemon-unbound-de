# Bekannte Fehler – Pokémon Unbound auf Deutsch

Automatisch erzeugt aus der internen Fehlerliste (Stand 30.11.2026). Nicht von Hand bearbeiten.
Neue Fehler bitte mit Ort + Screenshot auf Discord melden: `#stable-bugs` (Stable 1.0.1) oder `#port-bugs` (Port-Beta 2.1.1.1).

| Nr. | Problem | Status |
|---|---|---|
| 147 | REGRESSION/Rest von #56/#113 in v1.0.0: „A critical hit on Pokémon]!“ EN … | offen (P1) |
| 72 | Credits & Ende: „Pokémon Unbound Deutsche Edition“; Nevio als Hauptlokalisator … | behoben, kommt mit dem nächsten Release |
| 117 | Pokédex-Einträge nicht kanonisch („Dieses Meeres-Pokémon …“ bei Dragoran) | eigener Track |
| 139 | Kanon-Abweichungen Items/Attacken (z. B. Glare „Giftblick“ ≠ „Schlangenblick“, … | offen (P2) |
| 142 | Dialogwerkstatt: Spielbegriffe noch änderbar, Vorschau doppelt | eigener Track |
| 143 | Port: Kampf-Healthboxen zerrupft (Oberkante der Namen abgeschnitten, Level … | behoben, kommt mit dem nächsten Release |
| 146 | MENUEFENSTER_ZU_SCHMAL in 1.0.1 | behoben, kommt mit dem nächsten Release |
| 148 | Ankauf abgelehnt EN: „Item]? Oh, no. I can't buy that.“ (Laden, Verkaufen … | offen (P2) |
| 145 | Weitere Karten mit Map-Skript-Tabelle voller Fremdbytes | offen (P3) |
| 149 | Würfel-Menü: Reststrich neben „Missionslog“ (Grafik- oder Fensterrest; der … | offen (P3) |
| 60 | Stockwerke EN (B2F, 1F …) → „2. UG, 1. UG, EG, 1. OG, 2. OG …“ global … | folgt im Port (Unbound 2.x) |
| 137 | EN-Rest „Autumn“ + uneinheitliche Ortsnamen (Fund aus Marias … | folgt im Port (Unbound 2.x) |
| 17 | Datum DE-Format, Doppelfragen Speichern/Attacke lernen | folgt im Port (Unbound 2.x) |
| 23 | Spieler-Pronomen dort, wo das Original nicht verzweigt (13 neutrale Texte) | folgt im Port (Unbound 2.x) |
| 24 | Kampf-Intro „Arenaleiter“ bei Frauen (+ Thronfolgerin, Ass-Trainerin) | folgt im Port (Unbound 2.x) |
| 132 | Feature Port: Link-Kampf reparieren (FR-Routine beschädigt, laut Leitplanke … | folgt im Port (Unbound 2.x) |
| 133 | Port: ~68 Missionstexte in 2.1.1.1 noch EN (Leitplanke-Export „Missionen … | folgt im Port (Unbound 2.x) |
| 47 | Deutsche Tastatur (QWERTZ/Umlaute) in Namenseingabe | folgt im Port (Unbound 2.x) |
| 69 | „Poké Mart“ in Texten + Schild-Tileset („MARKT“) | folgt im Port (Unbound 2.x) |

## Port auf Unbound 2.1.1.1 (Release Candidate)

Aus der Fehlerliste des Ports, automatisch erzeugt. Diese Punkte betreffen den Port für Unbound 2.1.1.1.

| Nr. | Problem | Status |
|---|---|---|
| PORT-013 | Pokédex A-Z-Liste nicht nach deutschen Namen sortiert, nur 809 von 905 Einträgen numerisch sichtbar: Pokédex, A-Z-Ansicht | offen (P2) |
| PORT-021 | Namenseingabe: Tasten englisch (Grafik): Namenseingabe, Tastatur | offen (P2) |
| PORT-038 | Entwicklung: Hintergrund zerstört: Entwicklungs-Szene, Hintergrund zerstört | offen (P1) |
| PORT-045 | Nach Rückgabe des Pakets an Prof. Lärch: NPC erklärt Karte, das X zeigt immer das nächste Ziel (neu in 2.1.1.1, nicht in 1.0.1) | offen (P3) |
| PORT-052 | Option "Speicherfrage: Ein" fragt vor Kaempfen und Story-Ereignissen nach dem Speichern | offen (P2) |
| PORT-065 | Attackenbeschreibung: Punkte von Ä/Ö/Ü in der ersten Zeile ragen über den oberen Rand („Überträgt per Suggestion…“) | offen (P3) |
| PORT-097 | Musik bleibt leise, nachdem man die Box über Porygon geöffnet hat | offen (P2) |
| PORT-099 | DexNav: Die Leiste unten zeigt „B Back“ (Grafik im Kachelbild, kein Text) | offen (P3) |

### Behoben in rc.1

Mit dem Update port-v2.0.0-rc.1 behoben und geprüft. Hast du den Fehler noch, prüfe bitte zuerst die Version deiner ROM.

| Nr. | Problem | Status |
|---|---|---|
| PORT-020 | Namen und Etiketten weichen von der 1.0-Version ab (Mom, Alt): Namensschild, Rivale, Schwierigkeit, Speicherbox-Label | behoben in rc.1 |
| PORT-036 | Pokémon-Ruf als Attackenname übersetzt: Eishöhle, Ruf von Sandamer („Schlitzer!“) | behoben in rc.1 |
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
