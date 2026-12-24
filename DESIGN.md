# Design-Guideline

So sieht quaelmich aus und klingt es. Die Werte selbst stehen in [src/assets/main.css](src/assets/main.css). Weichen Datei und Code voneinander ab, gilt der Code, und diese Datei wird angepasst.

**Leitidee:** ein Tour-Plakat auf dunklem Grund. Fette Überschriften, große runde Formen, drei kräftige Farben und wenig Drumherum.

## Farben

Farben immer über ihren Namen verwenden, z. B. `var(--color-hot)`, nicht als festen Wert.

| Name | Wert | Wofür |
|---|---|---|
| `--color-ink` | `#141615` | Hintergrund der Seite, Text auf hellen und orangen Flächen |
| `--color-panel` | `#1f2422` | Kästen |
| `--color-panel-raised` | `#2a312e` | Flächen und Rahmen, die sich vom Kasten abheben |
| `--color-lilac` | `#e7b0de` | Pink für Text, Linien und Auswahl |
| `--color-lilac-dim` | `#a8789f` | gedämpftes Pink, z. B. Rahmen von Auswahlpunkten |
| `--color-plum` | `#400849` | Violett für große Flächen wie Seitenköpfe |
| `--color-plum-light` | `#5a2262` | Formen auf Violett, zweiter Knopf |
| `--color-hot`, `--color-signal` | `#ff5a1f` | Orange für alles, was hervorsticht: Zahlen, heute, aktiv, Hinweise (`hot`) und den Hauptknopf (`signal`) |
| `--color-signal-hover` | `#ff7a47` | Hauptknopf unter der Maus |
| `--color-text` | `#f2edf6` | normaler Text |
| `--color-text-muted` | `#98a29e` | Nebensächliches |
| `--color-good`, `--color-warn`, `--color-bad` | `#35b86b`, `#f4c430`, `#ff3d5e` | Ampel: gut, Achtung, schlecht |

- Orange sparsam einsetzen, sonst sticht nichts mehr hervor.
- Die Ampelfarben nur für Bewertungen nehmen, nicht als Schmuck.
- Auf Orange und Pink steht dunkler Text (`--color-ink`). Heller Text ist dort zu schlecht lesbar.
- Es gibt nur das dunkle Design, kein helles.

**Trainingszonen** haben eigene Farben, von Violett (locker) über Pink bis Orange (hart). Nur der Sprint ist fast weiß. Sie stehen in [src/plan/zones.ts](src/plan/zones.ts).

**Ausnahmen:** Strava-Knopf, -Links und -Werte tragen das Strava-Orange `#fc5200`. Für den Knopf geben die Strava-Markenrichtlinien Farbe und Höhe vor. Die Testseite ist gelb-schwarz, damit man sie nie mit der echten App verwechselt.

## Schrift

| Name | Schrift | Wofür |
|---|---|---|
| `--font-heading` | Bowlby One | Überschriften |
| `--font-display` | Sofia Sans Condensed | Texte, Zahlen, Knöpfe |
| `--font-mono` | Space Mono | Adressen zum Kopieren |

- Bowlby One gibt es nur in einer Stärke, deshalb immer `font-weight: 400`.
- Fließtext ist 1,125 rem groß und hat Stärke 500, weil die Schrift schmal ist.
- Knöpfe, Kicker und kleine Hinweise sind fett und kursiv, Knöpfe zusätzlich in Großbuchstaben.
- Schriften werden mit der App ausgeliefert, nie von Google Fonts geladen (Datenschutz).
- Haken, Pfeile und das KI-Zeichen kommen aus einer eigenen Symbolschrift, damit sie überall gleich aussehen. Neue Zeichen in [tools/symbole.py](tools/symbole.py) ergänzen und in `main.css` bei `unicode-range` eintragen.

## Formen

- **Knöpfe und kleine Hinweise:** links gerade, rechts halbrund (`--half-round`).
- **Kästen, Eingabefelder und Auswahlkacheln:** eckig und flach. Schatten nur, wenn etwas über der Seite schwebt.
- **Schräge Balken:** die ä-Punkte aus dem [Logo](src/assets/logo.svg) (`--bars`).
- **Plakatformen:** große Kreise hinter dem Tagesplakat und den Seitenköpfen, gezeichnet in [PosterMotif.vue](src/components/PosterMotif.vue). Auf dem Tagesplakat zeigt die Form das Training:

| Form | Training |
|---|---|
| Scheibe (`disc`) | ruhig: Erholung, Grundlage, lange Ausfahrt |
| Halbkreise (`halves`) | Tempo, Sweet Spot, Schwelle, Over-Under |
| Ringe (`rings`) | hart: VO2max, Anaerob, Sprint, FTP-Test, dazu Events |
| Sonnenuntergang (`sunset`) | Ruhetag, nur auf dem Tagesplakat |

## Fertige Bausteine

Erst hier nachsehen, bevor etwas neu gestaltet wird.

| Baustein | Wofür |
|---|---|
| `PageHead` | Kopf einer Unterseite mit Titel und Plakatform |
| `.panel`, `.panel-title` | Kasten mit Überschrift |
| `.button` | Hauptknopf in Orange |
| `.button .button-ghost` | zweiter, ruhiger Knopf in Violett |
| `.mark` mit `hot`, `plum` oder `quiet` | kleiner Hinweis wie „Beta“ oder „erledigt“ |
| `.kicker` | kurze Zeile über einem Titel |
| `.poster-title` | große Überschrift mit kleinen Füllwörtern |
| `.label` | kleine graue Beschriftung |
| `.field`, `.choice` | Formularfeld, Auswahlkachel |
| `.reveal` | Bereich, der nach einem Klick erscheint |

## Aufteilung

- Der Inhalt ist höchstens 800 px breit, mit 16 px Rand an den Seiten.
- Bis 832 px Bildschirmbreite gehen Plakatflächen bis an den Rand, bis 600 px rücken Navigation und Inhalte enger zusammen.
- Neue Ansichten zuerst auf dem Handy prüfen, dann am Computer.

## Bewegung und Bedienbarkeit

- Bewegung ist kurz (0,1 bis 0,2 Sekunden) und dezent. Wer am Gerät „Bewegung reduzieren“ eingestellt hat, sieht aufklappende Bereiche nur sanft einblenden, und Knöpfe schrumpfen beim Drücken nicht.
- Knöpfe reagieren sichtbar auf Drücken, auch auf dem Handy.
- Bei Bedienung mit der Tastatur ist immer zu sehen, wo man gerade ist (pinker Rahmen).
- Reiner Schmuck bekommt `aria-hidden="true"`, damit Vorleseprogramme ihn überspringen.

## Sprache

- Deutsch, per Du, kurze Sätze.
- Knöpfe sagen, was passiert: „Plan erstellen“, „Jetzt in der App fahren“.
- Der Name wird in Texten klein geschrieben: quaelmich. Im Logo steht „Quäl mich“.
