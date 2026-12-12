# 🎄 Adventskalender

Ein digitaler Adventskalender mit 24 Türchen, weihnachtlichen Aufgaben, dezenter
Festtagsstimmung und einem Fortschritt, der auf dem Gerät gespeichert bleibt.

## Lokal starten

```bash
cd project-adventskalender
npm install
npm run serve
```

Danach die angezeigte Adresse im Browser öffnen (standardmäßig
`http://localhost:3000`).

`npm install` wird für die Tests und den lokalen Server benötigt; die App selbst
läuft ohne Build-Schritt.

## Tests

```bash
npm test
```

Die Vitest-Suite prüft die reine Logik: Datumsfreischaltung, Fortschritt,
Antwortnormalisierung, Antwortprüfung, Grid-Mischung, Merkspiel-Sequenz und
Storage-Normalisierung.

## Datumsverhalten

- Vor dem 1. Dezember ist der Kalender verriegelt.
- Im Dezember sind die Türchen bis zum heutigen Tag frei; verpasste Tage sind der
  Reihe nach nachholbar.
- Ab dem 25. Dezember bleibt der Kalender dauerhaft offen.
- Im neuen Jahr fragt die App, ob eine neue Saison gestartet werden soll.
- `?dev=1` öffnet alle Türchen unabhängig vom Datum (Testmodus).

## Aufbau

- `index.html` – Grundgerüst, Dialoge, Fortschritt und Sound-Schalter
- `css/styles.css` – gemütlich-traditionelles Design, responsives Grid, Finale
- `js/data.js` – alle 24 Aufgaben
- `js/storage.js` – `localStorage`-Zugriff und Zustandsnormalisierung
- `js/game.js` – verbindet Zustand, Datumslogik, Speicher und Grid
- `js/ui.js` – Rendering, Dialoge, Text- und Merkspiel, Finale
- `js/sound.js` – synthetische Klick-, Glocken- und Finale-Töne
- `js/logic/progress.js` – reine Fortschritts- und Freischaltlogik
- `js/logic/dateLock.js` – Datumsfreischaltung und Saison-Hinweise
- `js/logic/grid.js` – deterministische Grid-Mischung
- `js/logic/normalize.js` – Antwortnormalisierung
- `js/logic/answers.js` – Prüfung von Multiple-Choice- und Textantworten
- `js/logic/speedclick.js` – deterministische Merkspiel-Sequenz
- `tests/` – Vitest-Suite für die reine Logik
- `docs/adr/` – Architektur-Entscheidungen
- `netlify.toml` – statisches Deployment

## Deployment

Die App ist eine statische Seite. Für Netlify:

- Repository verbinden und als **Base directory** `project-adventskalender`
  setzen, **Publish directory** `.`.
- Alternativ den Ordner `project-adventskalender/` per Drag-and-Drop
  veröffentlichen.

Ein Build-Schritt ist nicht nötig.

## Finale ansehen (Entwicklung)

Das Finale erscheint nach Türchen 24. Für eine schnelle Vorschau die Seite mit
`?dev=1` öffnen und in der Browser-Konsole ausführen:

```js
const key = "advent-calendar-state-v1";
const state = JSON.parse(localStorage.getItem(key));
state.solvedDays = Array.from({ length: 23 }, (_, index) => index + 1);
localStorage.setItem(key, JSON.stringify(state));
location.reload();
```

Danach Türchen 24 öffnen und die richtige Antwort wählen. Das überschreibt den
bisherigen Fortschritt; mit „Fortschritt zurücksetzen“ lässt sich danach neu
starten.
