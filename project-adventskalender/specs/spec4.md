# Spec 4 – Adventskalender-Quiz: Abschluss und technische Festlegungen

## Meta

- **Nummer:** 4
- **Erstellt:** 2026-12-12
- **Status:** Antworten eingearbeitet; Frontier leer
- **Quelle:** `project-adventskalender/specs/spec3.md`

## Ausgangslage

Spec 1–3 haben alle Produkt- und Architekturentscheidungen geklärt. Diese
Abschluss-Spec dokumentiert die letzten vier UX-Entscheidungen und übersetzt alle
Beschlüsse in ein umsetzbares technisches Modell. Sie ist die Arbeitsgrundlage für
`/implement-spec`.

## Design-Tree dieser Runde

### Q1 – Fortschrittsanzeige

**Frage:** Soll der globale Fortschritt sichtbar sein?

**Empfehlung des Agents:** A – dezenter Fortschrittsbalken plus Zähler.

**Antwort des Nutzers:** **A – Dezenter Fortschrittsbalken plus „X von 24
gelöst“ im Kopfbereich.**

### Q2 – Einstieg

**Frage:** Braucht es beim ersten Besuch eine kurze Erklärung?

**Empfehlung des Agents:** A – einmaliges Intro-Overlay.

**Antwort des Nutzers:** **A – Kurzes Intro-Overlay beim ersten Besuch (2–3
Sätze: „Öffne Türchen 1, löse die Aufgabe, schalte das nächste frei“) mit „Los
geht’s“; danach nie wieder.**

### Q3 – App-Titel

**Frage:** Wie soll die App heißen?

**Empfehlung des Agents:** A – „Adventskalender“ mit Untertitel.

**Antwort des Nutzers:** **A – „Adventskalender“ mit Untertitel „24 Türchen
voller Weihnachtsfreude“.**

### Q4 – Fortschritt pro Gerät

**Frage:** Ist der gerätegebundene Fortschritt in Ordnung?

**Empfehlung des Agents:** A – akzeptieren, kein Sync.

**Antwort des Nutzers:** **A – Fortschritt bleibt pro Gerät getrennt; kein Sync
in Epic 1/2.**

## Beschlüsse

1. **Fortschrittsanzeige:** Fortschrittsbalken und Text „X von 24 gelöst“ im
   Kopfbereich; aktualisiert sich nach jedem gelösten Türchen.
2. **Intro:** Einmaliges Overlay beim ersten Besuch, Merker in `localStorage`;
   danach direkt das Grid.
3. **Titel:** „Adventskalender“ mit Untertitel „24 Türchen voller
   Weihnachtsfreude“; auch als Browser-Titel.
4. **Persistenz:** Gerätegebundener Fortschritt über `localStorage`; kein Sync,
   kein Backend in Epic 1/2.

## Technische Festlegungen

Die folgenden Punkte sind keine offenen Nutzerentscheidungen, sondern die
technische Umsetzung der Beschlüsse. Sie sind hier transparent dokumentiert.

### 1. Aufgaben-Datenmodell (`js/data.js`)

Alle 24 Aufgaben liegen als exportierte Konstante vor und werden bereits in
Epic 1 vollständig angelegt, damit der Inhalts-Review nach Epic 1 alle Türchen
umfasst. Die UI für `text` und `speedclick` folgt in Epic 2.

```js
export const tasks = [
  {
    day: 1,
    type: "mc",
    question: "Welche Pflanze küsst man sich traditionell unter ihr?",
    options: ["Tanne", "Mistelzweig", "Stechpalme", "Efeu"],
    correctIndex: 1,
    reward: "🎁 Türchen 1 geschafft!"
  },
  {
    day: 2,
    type: "text",
    question: "Wie heißt der Brauch, bei dem man Blei gießt?",
    acceptedAnswers: ["bleigießen", "bleigiessen"],
    reward: "✨ Türchen 2 geschafft!"
  },
  {
    day: 3,
    type: "speedclick",
    question: "Merke dir die Reihenfolge und klicke sie nach!",
    symbols: ["🎁", "⭐", "🔔", "🕯️", "❄️"],
    displayMs: 3000,
    timeLimitMs: 20000,
    reward: "🌟 Türchen 3 geschafft!"
  }
];
```

- `day`: 1–24, eindeutig.
- `type`: `mc` (16 Türchen), `text` (5), `speedclick` (3).
- `mc`: genau vier Optionen, `correctIndex` 0–3.
- `text`: `acceptedAnswers` mit allen akzeptierten Schreibweisen; der Vergleich
  läuft über die Normalisierung.
- `speedclick`: fünf Symbole, `displayMs` 3000, `timeLimitMs` 20000,
  unbegrenzte Versuche. Bei falscher Reihenfolge wird die Sequenz erneut
  angezeigt; die Reihenfolge bleibt innerhalb des Türchens gleich.
- `reward`: kurzer deutscher Text mit Emoji.

### 2. Storage-Schema (`js/storage.js`)

Ein Schlüssel: `advent-calendar-state-v1`.

```json
{
  "version": 1,
  "season": 2026,
  "solvedDays": [1, 2, 3],
  "gridSeed": 123456789,
  "soundEnabled": false,
  "introSeen": false
}
```

- `season`: Jahr der aktuellen Saison (Jahr des Dezember-Starts).
- `solvedDays`: Array der gelösten Tagesnummern.
- `gridSeed`: deterministischer Seed für die einmalige Grid-Mischung.
- `soundEnabled`, `introSeen`: Nutzereinstellungen.
- Fehlende oder beschädigte Daten werden defensiv auf den Initialzustand
  zurückgeführt; die App darf daran nicht scheitern.
- **Manueller Reset:** leert `solvedDays`, erzeugt einen neuen `gridSeed`,
  behält `soundEnabled` und `introSeen`.
- **Saison-Reset:** setzt `season` auf das neue Jahr, leert `solvedDays`, erzeugt
  einen neuen `gridSeed`, behält die Einstellungen.

### 3. Datums- und Nachhol-Logik (`js/logic/dateLock.js`)

- `DATE_LOCK_ENABLED = true` ist der Standard.
- Dev-Override `?dev=1`: alle Türchen sind spielbar, keine Datumsprüfung.
- Dezember des aktuellen Saisonjahres: Türchen `D` ist datumsmäßig frei, wenn
  `D <= heutiger Tag`; ab dem 25.12. sind alle frei.
- Vor dem 1. Dezember: verriegelt mit Hinweis „Der Kalender startet am
  1. Dezember.“
- Liegt die gespeicherte Saison in der Vergangenheit (Januar–November), bleibt
  der alte Kalender gemäß Beschluss dauerhaft offen.
- Spielbar ist immer nur das niedrigste ungelöste, datumsmäßig freie Türchen.
- Nachholbare, aber wartende Türchen sind anklickbar und zeigen „Löse zuerst
  Türchen N“. Zukünftige Türchen sind verriegelt.
- Der Saison-Dialog erscheint beim ersten Start ab dem 1. Januar, wenn
  `season < aktuelles Jahr`; nach Bestätigung greift der Saison-Reset.

### 4. Antwortnormalisierung (`js/logic/normalize.js`)

- `trim()`, Kleinschreibung, mehrere Leerzeichen zu einem, Satzzeichen
  entfernen.
- Umlaute transliterieren: `ä → ae`, `ö → oe`, `ü → ue`, `ß → ss`.
- Vergleich gegen alle normalisierten `acceptedAnswers`.
- Beispiele: „Mistelzweig“, „mistelzweig“ und „Mistelzweig!“ gelten als gleich.

### 5. Grid (`js/logic/grid.js`)

- 24 Kacheln in unregelmäßiger Anordnung; die Größen sind fest, Türchen 24 ist
  die größte Kachel (2 × 2).
- Der Seed mischt nur die Zuordnung der Nummern zu den Kacheln, nicht die
  Kachelgrößen.
- Der Seed wird beim ersten Start erzeugt und gespeichert; ein Reload behält die
  Anordnung.
- Mobile-first: 3 Spalten auf dem Handy, 4 auf dem Tablet, 6 auf dem Desktop.

### 6. UI-Zustände

Vier Zustände pro Türchen:

- `locked` – verriegelt, nicht anklickbar, `aria-label` „verriegelt“.
- `available` – spielbar, hervorgehoben.
- `waiting` – datumsmäßig frei, wartet auf einen Vorgänger; anklickbar mit
  Hinweis.
- `solved` – gelöst, dauerhaft markiert.

### 7. Finale

- Startet automatisch nach der richtigen Antwort auf Türchen 24.
- Ca. 15–20 s: Schneefall, fallende Kugeln, leuchtender Baum/Stern,
  „Frohe Weihnachten“.
- Danach „Nochmal ansehen“ und „Zum Kalender“.
- `prefers-reduced-motion` reduziert die Animation auf dezente Übergänge.

### 8. Sound (`js/sound.js`)

- Web Audio API mit kurzen synthetischen Tönen; keine externen Audio-Dateien.
- Klick-, Glocken- und Finale-Ton.
- Startet stumm; der Mute-Button im Kopfbereich aktiviert den Sound nach der
  ersten Interaktion und speichert die Einstellung.

### 9. Code-Struktur

```text
project-adventskalender/
├── index.html
├── css/styles.css
├── js/
│   ├── main.js
│   ├── data.js
│   ├── storage.js
│   ├── game.js
│   ├── ui.js
│   ├── sound.js
│   └── logic/
│       ├── progress.js
│       ├── dateLock.js
│       ├── normalize.js
│       └── grid.js
├── tests/
│   ├── progress.test.js
│   ├── dateLock.test.js
│   └── normalize.test.js
├── package.json
├── netlify.toml
├── README.md
├── CHANGELOG.md
├── specs/
└── docs/adr/
```

- ES-Module in der App; `package.json` mit `"type": "module"`.
- Vitest als reine Dev-Dependency; `npm test` im Projektordner.
- Die App bleibt ohne Build-Schritt; lokale Entwicklung über `npx serve`.
- Netlify: `netlify.toml` im Projektordner, Publish-Verzeichnis `.`.

### 10. Epic-Zuschnitt

- **Epic 1 – Kalender & Quiz-Kern:** Grundgerüst, unregelmäßiges Grid,
  Türchen-Zustände, `mc`-Fragen, Lösungslogik, sequenzielle Freischaltung,
  Belohnung, Fortschrittsanzeige, Intro, Storage-Schicht, alle 24 Aufgaben-Daten.
- **Epic 2 – Datums-Logik, Mini-Games & Finale:** Datums-/Nachhol-Logik,
  Dev-Override, Saison-Reset, `text`- und `speedclick`-Aufgaben, Finale, Sound,
  Accessibility-Durchgang, Vitest-Suite, Netlify-Deployment.
- **Epic 3 (optional, nach Epic 2):** Profile/Familien-Modus, Fragen-Editor oder
  Statistik.

## Akzeptanzkriterien

- [ ] Beim ersten Laden ist nur das erste datumsmäßig freie Türchen spielbar;
      der Rest ist verriegelt oder wartend und nicht falsch anklickbar.
- [ ] Klick auf ein spielbares Türchen öffnet die Aufgabe im passenden Typ.
- [ ] Falsche Antwort: Türchen bleibt offen, freundlicher Hinweis, erneuter
      Versuch möglich; das nächste Türchen bleibt verriegelt.
- [ ] Richtige Antwort: Türchen wird gelöst, Belohnung erscheint, das nächste
      Türchen wird spielbar.
- [ ] Man kann sich lückenlos von 1 bis 24 durcharbeiten.
- [ ] Nach einem Reload bleiben Fortschritt, Grid-Anordnung und Einstellungen
      erhalten.
- [ ] Türchen 24 löst das Finale mit Wiederholmöglichkeit aus.
- [ ] Der manuelle Reset setzt den Fortschritt sauber zurück und behält die
      Einstellungen.
- [ ] Der Saison-Dialog erscheint im neuen Jahr und setzt nach Bestätigung
      sauber zurück.
- [ ] `?dev=1` ignoriert das Datum und macht alle Türchen spielbar.
- [ ] Fortschrittsbalken und Zähler zeigen den korrekten Stand.
- [ ] Die App ist per Tastatur bedienbar, Zustände sind nicht nur farblich
      unterscheidbar, Rückmeldungen laufen über `aria-live`, der Kontrast
      erfüllt 4.5:1, `prefers-reduced-motion` wird respektiert.
- [ ] Vitest-Tests für Fortschritt, Datums-/Nachhol-Logik und
      Antwortnormalisierung laufen durch.
- [ ] Die App läuft als statische Seite ohne Build-Schritt.

## Frontier

**Leer.** Alle Zweige des Design-Baums wurden besucht; es gibt keine offenen
Entscheidungen mehr. Die Umsetzung kann mit `/implement-spec` beginnen, sobald
der Nutzer das gemeinsame Verständnis bestätigt hat.

## Änderungsprotokoll

| Spec | Inhalt | Status |
| --- | --- | --- |
| Spec 1 | Projektwahl, Zielbild, Stack | Antworten eingearbeitet |
| Spec 2 | Datumslogik, Inhalte, Design, Technik | Antworten Q1–Q10 eingearbeitet; Q11 offen |
| Spec 3 | Epic 3, Mini-Game, UX, Hosting, Tests | Antworten eingearbeitet |
| Spec 4 | Abschluss, technische Festlegungen | Antworten eingearbeitet; Frontier leer |
