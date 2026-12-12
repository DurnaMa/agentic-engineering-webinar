# 🎄 Adventskalender

Ein digitaler Adventskalender mit 24 Türchen, weihnachtlichen Aufgaben und einem
Fortschritt, der auf dem Gerät gespeichert bleibt.

## Lokal starten

```bash
cd project-adventskalender
npm run serve
```

Danach die angezeigte Adresse im Browser öffnen (standardmäßig
`http://localhost:3000`).

## Aufbau

- `index.html` – Grundgerüst, Dialoge und Fortschrittsanzeige
- `css/styles.css` – gemütlich-traditionelles Design, responsives Grid
- `js/data.js` – alle 24 Aufgaben
- `js/storage.js` – `localStorage`-Zugriff und Zustandsnormalisierung
- `js/game.js` – verbindet Zustand, Speicher und Grid
- `js/ui.js` – Rendering, Dialoge und Interaktion
- `js/logic/progress.js` – reine Fortschritts- und Freischaltlogik
- `js/logic/grid.js` – deterministische Grid-Mischung
- `js/logic/dateLock.js` – in Epic 1 bewusst ohne Datumsprüfung

## Stand

Epic 1 enthält den Kalender-Kern: Grid, Türchen-Zustände, Multiple-Choice-
Aufgaben, Belohnungen, Fortschritt, Intro und Persistenz. Die Datumslogik sowie
die Spielansichten für Texteingabe und Merkspiel folgen in Epic 2.
