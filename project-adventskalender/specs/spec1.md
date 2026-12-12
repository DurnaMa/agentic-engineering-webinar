# Spec 1 – Adventskalender-Quiz: Projekt- und Grundsatzentscheidungen

## Meta

- **Nummer:** 1
- **Erstellt:** 2026-12-12
- **Status:** Antworten eingearbeitet
- **Quelle:** `projektbeschreibung/adventskalender-plan.md`

## Ausgangslage

Im Repository liegen drei vorbereitete Projekt-Pläne. Für dieses Projekt wird der
**Adventskalender-Quiz**-Plan gehärtet. Es existiert noch kein Code und kein
weiterer Projektordner. Die erste Grill-Runde klärt die Wurzel des Design-Baums:
Projektwahl, Zielbild und Stack. Alle weiteren Entscheidungen (Datumslogik,
Inhalte, Design, Hosting, Epic-Zuschnitt) hängen daran und folgen in den nächsten
Runden.

## Design-Tree dieser Runde

### Q1 – Projektwahl

**Frage:** Welcher der drei Pläne wird gehärtet?

**Empfehlung des Agents:** `tres` (A), weil der Nutzer Angular/TypeScript als
abgeschlossenen Frontend-Stack hat und tres ein offenes Epic 3 besitzt.

**Antwort des Nutzers:** **B – Adventskalender-Quiz.**

### Q2 – Ziel & Nutzung

**Frage:** Workshop-Demo, real nutzbares Projekt oder Lernprojekt mit offenem
Ende?

**Empfehlung des Agents:** C – Pflicht-Epics solide bauen, Epic 3 nach Zeit
entscheiden.

**Antwort des Nutzers:** **B – real nutzbar.** Das Projekt soll tatsächlich
eingesetzt werden können (Familie/Freunde/Portfolio), nicht nur als Wegwerf-Demo
dienen.

### Q3 – Stack

**Frage:** Angular + TypeScript, Vite + TypeScript oder Vanilla HTML/CSS/JS?

**Empfehlung des Agents:** A (Angular + TypeScript + Vitest), sofern tres.

**Antwort des Nutzers:** **C – Vanilla HTML/CSS/JS.** Kein Framework, kein
Build-Tool.

## Beschlüsse

1. **Projekt:** Adventskalender-Quiz mit 24 Türchen, sequenzieller Freischaltung,
   Mini-Games, kleinen Belohnungen und großem Finale am 24. Türchen.
2. **Zielbild:** Real nutzbares Projekt. Die zwei Pflicht-Epics werden vollständig
   und solide umgesetzt; Epic 3 (Profile/Familie) ist optional und wird nach
   Epic 2 anhand von Zeit und Hosting entschieden.
3. **Stack:** Vanilla HTML/CSS/JS ohne Framework und ohne Build-Tool. Sichtbare
   Texte auf Deutsch, Code und Bezeichner auf Englisch.
4. **Arbeitsweise:** Die Umsetzung folgt dem Workshop-Ablauf (`/implement-spec`,
   Epic für Epic, Review nach jedem Epic). Die Specs sind die Quelle der Wahrheit.

## Frontier / Nächste Runde

Aus dem Adventskalender-Plan sind noch offen bzw. durch „real nutzbar“ neu zu
klären:

- Datums-Freischaltung: Default AN oder AUS, Verhalten nach dem 24.12., Dev-Test.
- Zielgruppe und Gerätepriorität (Handy/Tablet/Desktop).
- Herkunft der 24 Aufgaben-Inhalte.
- Verteilung der Aufgabentypen, Shooter ja/nein.
- Anordnung der Türchen im Grid (zufällig vs. geordnet).
- Form der kleinen Belohnung.
- Design-Richtung.
- Sound ja/nein.
- Hosting und Persistenz (statisch + `localStorage` vs. `json-server`).
- Code-Struktur (klassische Skripte vs. ES-Module).
- Epic 3: einplanen oder nach Epic 2 entscheiden.

## Änderungsprotokoll

| Spec | Inhalt | Status |
| --- | --- | --- |
| Spec 1 | Projektwahl, Zielbild, Stack | Antworten eingearbeitet |
