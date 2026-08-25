# Ein Himmel, viele Welten

**Live: https://xindaan.github.io/himmel/**

Eine interaktive Erklärseite über die Tiefe des Himmels: wie weit die Dinge über
uns entfernt sind, warum sie leuchten und wie die Geometrie der Finsternisse
zustande kommt.

Begleitstück zu einer druckbaren A4-Seite, *Der Himmel hat Tiefe* (nicht Teil dieses Repos).

## Starten

Die Seite besteht nur aus HTML, CSS und JavaScript — kein Build, keine
Abhängigkeiten, keine Internetverbindung nötig.

**`index.html` doppelklicken.** Das genügt — geprüft in Chrome, Safari und
Firefox. Die Seite lädt `styles.css` und `app.js` über gewöhnliche
`<link>`- und `<script>`-Tags, die auch aus einer `file://`-Adresse funktionieren.

Falls die Seite doch einmal unformatiert erscheint, hilft ein lokaler Server:

```bash
python3 -m http.server 8899
```

Danach `http://localhost:8899` aufrufen. Beenden mit `Ctrl-C`.

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Seitenstruktur, Text, leere SVG-Rahmen |
| `styles.css` | Gestaltung, responsives Verhalten, `prefers-reduced-motion` |
| `app.js` | Physik, Geometrie, alle Diagramme und Bedienlogik |
| `INTERACTION_PLAN.md` | Designentscheidungen: was interaktiv wurde und warum |

## Die fünf Kapitel

1. **Wie tief ist der Himmel?** — Ein Regler bewegt eine Kamera von der
   Erdoberfläche bis zu Alpha Centauri. Innerhalb jedes Bildausschnitts sind die
   Abstände linear und exakt; nur der Ausschnitt selbst wächst logarithmisch.
   Jenseits des Mondes fallen Meteor, Polarlicht, ISS und Mond zu einer einzigen
   Zeile auf der Bodenlinie zusammen.
2. **Warum leuchtet das?** — Fünf Objekte, drei physikalische Kategorien.
3. **Stern oder Sternschnuppe** — Größenvergleich über zwölf Zehnerpotenzen.
4. **Neumond ist nicht genug** — Die Finsternis-Simulation. Zwei Regler:
   die Stellung des Mondes auf seiner Bahn und die Lage der Bahn zur Sonne im
   Jahreslauf. Dazu Aufsicht/Seitenansicht und ein Schalter für eine
   hypothetisch ungeneigte Bahn.
5. **Der 400-fache Zufall** — Wahre gegen scheinbare Größe, mit dem Übergang von
   totaler zu ringförmiger Finsternis.

## Bedienung

Alles ist mit Maus, Touch und Tastatur bedienbar. Bei den Reglern springen die
Pfeiltasten in sinnvollen Schritten (bei der Tiefenreise eine Vierteldekade,
`Bild auf`/`Bild ab` eine ganze Zehnerpotenz, `Pos1`/`Ende` an die Enden). Der
Mond in der Simulation lässt sich zusätzlich direkt ziehen. Keine Information
ist ausschließlich über Hover erreichbar.

## Zur Genauigkeit

Die Simulation rechnet mit kreisförmigen Bahnen und mittleren Abständen. Eine
Finsternis wird nicht geschätzt, sondern aus dem Abstand der Schattenachse von
der Erdmitte bestimmt:

| Bedingung | Ergebnis |
|---|---|
| Achse verfehlt Erdmitte um < 6.371 km | zentrale Sonnenfinsternis |
| < 9.896 km | partielle Sonnenfinsternis irgendwo auf der Erde |
| Mond < 6.429 km neben der Schattenachse | Mondfinsternis im Kernschatten |
| < 2.955 km | totale Mondfinsternis |

Gegenprobe über 200 simulierte Jahre mit den echten Bahnperioden
(drakonitischer Monat 27,212 d, Finsternisjahr 346,620 d):

| Größe | Simulation | Literatur |
|---|---|---|
| Sonnenfinsternisse | 2,28 pro Jahr | 2,38 (NASA, Fünf-Jahrtausend-Kanon) |
| davon zentral | 1,45 | rund 1,5 |
| Mondfinsternisse im Kernschatten | 1,49 | rund 1,5 |
| davon total | 0,66 | rund 0,7 |
| Länge einer Finsternis-Saison | 32,3 Tage | 31 bis 37 Tage |
| Abstand zweier Saisons | 173,3 Tage | 173,3 Tage |

Die kreisförmigen Bahnen unterschätzen die Extreme leicht: In der Wirklichkeit
kommen in einzelnen Kalenderjahren bis zu fünf Sonnenfinsternisse vor, in der
Simulation höchstens vier.

## Maßstäbe

Keine Grafik wirkt maßstäblich, ohne es zu sein. Wo Größen und Abstände nicht im
selben Maßstab stehen, sagt es die Bildunterschrift. In der Simulation sind die
Erde und ihr Kernschatten maßstäblich zur Mondbahn gezeichnet — nur so stimmt
das Entscheidende, dass der Mond bei Neumond meist mehrere Erdradien neben der
Verbindungslinie steht. Das kleine Himmelsbild daneben ist vollständig
winkelgetreu und entscheidet über „Finsternis ja oder nein".

## Quellen

NASA Science (*Why Do Eclipses Happen*, *Moon Facts*, *Sun Facts*, *Auroras*,
*Meteors & Meteorites: Facts*, *Supermoons*), NASA/GSFC Eclipse Web Site
(F. Espenak, *Five Millennium Canon of Solar Eclipses*), ESO/NASA
(*Alpha Centauri*), OpenStax *Astronomy 2e*.
