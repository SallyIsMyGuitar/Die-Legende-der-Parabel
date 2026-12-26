# Die Legende der Parabel

**Ein Browser-Abenteuer, in dem Schülerinnen und Schüler mit Parabeln eine Schule retten.**

Übungsspiel zu quadratischen Funktionen und quadratischen Gleichungen für die 9. Klasse der Realschule Bayern (Mathematik, Wahlpflichtfächergruppe I, LehrplanPLUS, Lernbereich 7). Es läuft auf dem iPad und am PC, ohne Installation und ohne Anmeldung.

### [▶ Jetzt spielen](https://sallyismyguitar.github.io/Die-Legende-der-Parabel/)

![Titelbild: Elternhaus und zerstörte Schule bei Nacht, darüber ein goldener Parabelbogen](docs/screenshots/titel.png)

**Inhalt:** [Das Spiel](#das-spiel) · [Dungeons und Lerninhalte](#dungeons-und-lerninhalte) · [Starten](#starten) · [Steuerung](#steuerung) · [Für Lehrkräfte](#für-lehrkräfte) · [Speichern und Datenschutz](#speichern-und-datenschutz) · [Technik](#technik)

## Das Spiel

Graf Gerade duldet nichts, was sich krümmt. Er hat die Schule im Dorf zerstört, hält die Lehrkräfte darin gefangen und das Schultor mit vier Siegeln verschlossen. Vier verzauberte Wächter draußen im Land tragen je eines davon. Wer sie mit richtigen Antworten erlöst, öffnet das Tor zum Finale.

| Dorfplatz | Aufgabe mit Koordinatensystem |
|---|---|
| ![Dorfplatz mit Brunnen, Häusern und Laden](docs/screenshots/dorf.png) | ![Aufgabenbox: Eine Parabel wird über a, xs und ys eingestellt](docs/screenshots/aufgabe.png) |

- **Aufgaben statt Schwertkampf:** Wer ein Monster berührt, bekommt eine Aufgabe. Eine richtige Antwort erlöst es.
- **Hilfe in Stufen:** Eine falsche Antwort kostet eines von vier Herzen. Bei typischen Denkfehlern erklärt das Spiel, woran es lag. Ab dem 2. Versuch steht ein Hinweis dabei, nach dem 3. Fehlversuch die Lösung.
- **Rätsel:** Vor jedem der vier Wächter liegt ein Raumrätsel, zum Beispiel Fackeln auf den Punkten einer Parabel entzünden oder Turbinen über a, b und c einstellen.
- **Merkbuch:** Es sammelt alle Merksätze, nennt das nächste Ziel und lässt sich auch mitten in einer Aufgabe öffnen.
- **Schwert:** Belohnung aus freiwilligen Rätseln. Es überspringt eine Aufgabe und zerbricht danach. Bei Bossen wirkt es nicht.
- **Rastquellen:** Sie füllen die Herzen auf und speichern den Spielstand.

## Dungeons und Lerninhalte

Die Dungeons bauen aufeinander auf und werden der Reihe nach freigeschaltet.

| Nr. | Dungeon | Lerninhalte |
|---|---|---|
| 1 | Höhle der Parabeln | Normalparabel, Streckfaktor a, Scheitel |
| 2 | Leuchtturm | Scheitelform y = a(x − xs)² + ys, Gleichung aufstellen, Wertemenge |
| 3 | Wasserkraftwerk | allgemeine Form y = ax² + bx + c, Umformen, Parabel durch drei Punkte |
| 4 | Sandtempel | Diskriminante, Anzahl der Lösungen, Lösungsformel, Nullstellen |
| 5 | Zerstörte Schule (Finale) | Schnittpunkte von Parabel und Gerade, Wurfparabeln, Extremwerte |

| Höhle der Parabeln | Leuchtturm | Wasserkraftwerk |
|---|---|---|
| ![Eingangshalle der Höhle](docs/screenshots/hoehle.png) | ![Küste mit Leuchtturm](docs/screenshots/leuchtturm.png) | ![Vorhalle des Wasserkraftwerks](docs/screenshots/kraftwerk.png) |

| Sandtempel | Zerstörte Schule |
|---|---|
| ![Säulenhalle des Sandtempels](docs/screenshots/sandtempel.png) | ![Physiksaal der zerstörten Schule](docs/screenshots/schule.png) |

## Starten

- **iPad:** [Spiel](https://sallyismyguitar.github.io/Die-Legende-der-Parabel/) in Safari öffnen, dann „Teilen“ und „Zum Home-Bildschirm“ wählen. Vom Home-Bildschirm aus läuft es im Vollbild. Gespielt wird im Querformat.
- **PC:** [Spiel](https://sallyismyguitar.github.io/Die-Legende-der-Parabel/) im Browser öffnen.
- **Lokal:** Repository herunterladen und `index.html` im Browser öffnen.

**Nach einem Update** kann es einige Minuten dauern, bis die neue Version erscheint. Auf dem iPad die App im App-Umschalter schließen und neu öffnen.

## Steuerung

| Aktion | PC | iPad |
|---|---|---|
| Bewegen | WASD oder Pfeiltasten | Steuerkreuz links unten |
| Reden, Weiter, Bestätigen (A) | K | rote Taste |
| Abbrechen, Schließen (B) | L | blaue Taste |
| Merkbuch | O | Buch-Taste |
| Schwert einsetzen | P | Schwert-Taste |
| Pausenmenü mit Tastenübersicht | Esc | – |
| Ton an/aus (anfangs aus) | T | Lautsprecher-Symbol auf dem Titelbild oder im Merkbuch |

Am PC gehen außerdem Enter und Leertaste für A, die Rücktaste für B, M für das Merkbuch und E für das Schwert. Gespräche werden immer mit A bis zum Ende durchgeklickt.

## Für Lehrkräfte

- **Einsatz:** Das Spiel ist zum Üben und Vertiefen gedacht. Die Themen werden vorher im Unterricht eingeführt, die Figuren im Spiel liefern nur kurze Merksätze.
- **Aufgaben vorab ansehen:** Ein Schild auf dem Dorfplatz öffnet die Testseite. Sie zeigt zu jedem der 19 Aufgabentypen zehn Beispiele mit Lösung und bietet eine Probeaufgabe ohne Folgen.
- **Zahlen:** Die Aufgaben der Gegner werden für jeden Spielstand neu erzeugt, immer mit „schönen“ Lösungen. Die Boss-Aufgaben sind beim ersten Durchlauf fest und für alle gleich.
- **Lernstand:** Das Merkbuch zeigt auf der Seite „Spielstand“ richtige und falsche Antworten, insgesamt und je Thema. Der Abspann nennt zusätzlich, wie viele Aufgaben im ersten Versuch richtig waren.
- **Spielstand-Code:** „Code zeigen“ auf derselben Seite erzeugt einen Text mit Fortschritt und Statistik, zum Vorzeigen oder für den Wechsel auf ein anderes Gerät. Die Merksätze im Merkbuch sind nicht enthalten. Der Code ist nicht gegen Veränderung geschützt und eignet sich deshalb nicht als Leistungsnachweis.
- **Wiederholen:** Nach dem Finale startet die Steintafel an jedem Dungeon-Eingang einen neuen Durchlauf mit neuen Zahlen, auch beim Boss.

## Speichern und Datenschutz

- Der Spielstand wird automatisch im Browser gespeichert (Local Storage) und bleibt auf dem Gerät. Wer die Websitedaten löscht, löscht auch den Spielstand.
- Das Spiel selbst sammelt und überträgt keine Daten. Es nutzt keine Anmeldung, kein Tracking und keine externen Bibliotheken oder Schriften.
- Die Online-Version liegt auf GitHub Pages. GitHub speichert beim Aufruf die [IP-Adressen der Besucherinnen und Besucher](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection).
- Ein Spielstand-Code enthält keinen Namen, aber die Lernstatistik. Wird er eingesammelt und einer Person zugeordnet, sind das personenbezogene Daten.

## Technik

HTML, CSS und JavaScript ohne Framework, ohne Build-Schritt und ohne Server. Die gesamte Pixelgrafik wird per Code auf ein Canvas gezeichnet (256 × 224 Pixel, Kacheln 16 × 16), auch die Soundeffekte entstehen im Code (Web Audio). GitHub Pages veröffentlicht den Branch `main` automatisch.

<details>
<summary>Dateien in <code>js/</code> nach Bereich</summary>

| Bereich | Dateien |
|---|---|
| Ablauf und Eingabe | `main.js`, `config.js` (Spielwerte), `input.js`, `player.js`, `dialog.js`, `hud.js`, `pause.js` |
| Grafik | `render.js`, `font.js`, `fx.js`, `buildings.js`, `people.js` |
| Oberwelt und Innenräume | `world.js`, `wueste.js`, `dietl.js`, `interior.js`, `rooms.js` |
| Aufgaben | `tasks.js` (Vorlagen und Boss-Aufgaben), `taskui.js`, `fehler.js` (typische Fehler), `testpage.js` |
| Kampf | `enemies.js`, `boss.js`, `sword.js` |
| Dungeons | `dungeon.js` (Höhle), `turm.js`, `wasser.js`, `sandtempel.js`, `schule.js` |
| Rätsel | `raetsel.js` (Fackeln), `linse.js`, `spiegel.js`, `schaltwarte.js`, `platten.js` |
| Merkbuch und Speichern | `merkbuch.js`, `save.js`, `codepanel.js` |
| Erzählung und Ton | `story.js`, `abspann.js`, `ton.js` |

</details>

Projektregeln, Entscheidungen und freigegebene Texte stehen in [`AGENTS.md`](AGENTS.md).
