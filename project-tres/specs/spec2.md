# Spec 2 – tres: React-Anbindung, Tests, Styling, Build

## Meta

- **Nummer:** 2
- **Erstellt:** 2026-12-14
- **Status:** Antworten eingearbeitet; Frontier leer
- **Quelle:** `project-tres/specs/spec1.md`

## Ausgangslage

Spec 1 ist abgeschlossen: React 19 + TypeScript + Vite + Vitest, Regeln sichtbar (Overlay),
Platzhalter-Bot in Epic 1, Bot-Verzögerung ca. 1 s, 108 Karten, eigene Palette + Formen,
responsive ab 360 px, Hosting macht der Nutzer selbst, Epic 3 kommt später.

Aktuelle Versionen laut npm (2026-12-14): react 19.3.1, vite 8.4.2, vitest 5.1.2, typescript 7.0.2.

## Design-Tree dieser Runde

### Q1 – Anbindung der Spiellogik an React
- **Frage:** Wie hängt die reine State-Machine an React?
- **Empfehlung:** Die reine Funktion `gameReducer(state, action)` wird über `useReducer` eingebunden.
  Eine State-Bibliothek wie Redux oder Zustand ist nicht nötig. Bot-Züge und das
  „Tres!“-Fenster werden in einem Hook mit Timer gesteuert; die Regeln entscheidet nur der Reducer.
- **Antwort:** Ja (Empfehlung übernommen).

### Q2 – Teststrategie
- **Frage:** Wie werden Logik und UI getestet?
- **Empfehlung:** Vitest-Unit-Tests für die gesamte Spiellogik (alle Regeln aus dem Plan, Abschnitt 8),
  dazu wenige React-Testing-Library-Tests für die Kernabläufe (Karte legen, Farbwahl, Strafe
  aufnehmen, Ruf). Keine E2E-Tests.
- **Antwort:** Ja (Empfehlung übernommen).

### Q3 – Styling
- **Frage:** CSS Modules, SCSS + BEM, Tailwind oder Plain CSS?
- **Empfehlung:** SCSS mit BEM-Namen, Design-Tokens (Farben, Abstände) als CSS Custom Properties.
- **Antwort:** Ja (Empfehlung übernommen).

### Q4 – Code-Qualität
- **Frage:** ESLint + Prettier, TypeScript strict?
- **Empfehlung:** Ja: ESLint (inkl. React-Hooks-Regeln), Prettier, `strict: true`.
- **Antwort:** Ja (Empfehlung übernommen).

### Q5 – Build-Pfad
- **Frage:** Da das Hosting beim Nutzer liegt: soll der Build in jedem Unterordner laufen?
- **Empfehlung:** Ja, `base: './'` in der Vite-Konfiguration, damit `dist/` überall abgelegt werden kann.
- **Antwort:** Ja (Empfehlung übernommen).

### Q6 – Regel-Overlay
- **Frage:** Wann ist das Overlay erreichbar, öffnet es sich automatisch?
- **Empfehlung:** Erreichbar über einen Button auf dem Startbildschirm und während der Partie.
  Es öffnet sich nicht automatisch, und es wird nichts gespeichert. Während das Overlay offen ist,
  pausieren die Bots.
- **Antwort:** Ja (Empfehlung übernommen).

### Q7 – Animationen
- **Frage:** Wie viel Bewegung?
- **Empfehlung:** Dezente CSS-Übergänge (Karte gleitet auf den Stapel, Hervorhebung des aktiven
  Spielers), ohne Animationsbibliothek; bei `prefers-reduced-motion` abgeschaltet.
- **Antwort:** Ja (Empfehlung übernommen).

### Q8 – Startbildschirm
- **Frage:** Wie startet eine Partie?
- **Empfehlung:** Startbildschirm mit Auswahl der Bot-Anzahl (1–3, Standard 2), Button „Spiel
  starten“ und „Wie spielt man?“. Bots heißen „Bot 1–3“. „Neue Runde“ behält die Bot-Anzahl;
  ein zusätzlicher Button führt zurück zum Startbildschirm.
- **Antwort:** Ja (Empfehlung übernommen).

## Beschlüsse

1. **React-Anbindung:** reiner `gameReducer(state, action)` über `useReducer`, keine State-Bibliothek.
   Bot-Züge und das „Tres!“-Fenster steuert ein Hook mit Timer; Regeln entscheidet nur der Reducer.
2. **Tests:** Vitest-Unit-Tests für die gesamte Spiellogik (alle Akzeptanzkriterien aus Plan Abschnitt 8),
   wenige React-Testing-Library-Tests für die Kernabläufe (Karte legen, Farbwahl, Strafe aufnehmen, Ruf).
   Keine E2E-Tests.
3. **Styling:** SCSS + BEM, Design-Tokens als CSS Custom Properties.
4. **Qualität:** ESLint (inkl. React-Hooks-Regeln), Prettier, TypeScript `strict: true`.
5. **Build:** `base: './'`, der Ordner `dist/` lässt sich überall ablegen.
6. **Regel-Overlay:** Button auf Startbildschirm und in der Partie, öffnet sich nicht automatisch,
   keine Persistenz, Bots pausieren, solange es offen ist.
7. **Animationen:** dezente CSS-Übergänge ohne Bibliothek, aus bei `prefers-reduced-motion`.
8. **Startbildschirm:** Bot-Anzahl 1–3 (Standard 2), „Spiel starten“, „Wie spielt man?“; Bots heißen
   „Bot 1–3“; „Neue Runde“ behält die Bot-Anzahl, ein Extra-Button führt zum Startbildschirm.

## Frontier / Nächste Runde

**Leer.** Alle Zweige des Design-Baums für Epic 1 und 2 sind besucht. Verbindliche Grundlage für
`/implement-spec` sind `projektbeschreibung/tres-plan.md` (Regeln, Akzeptanzkriterien) zusammen mit den
Beschlüssen aus Spec 1 und Spec 2; bei Widerspruch gelten die Specs. Die Architektur-Regeln für
TypeScript/Angular aus Plan Abschnitt 10 gelten sinngemäß für React (Spiellogik ohne DOM-/React-Abhängigkeit).
Epic 3 folgt später per `/plan-custom-epic`.

## Änderungsprotokoll

| Spec | Inhalt | Status |
| --- | --- | --- |
| Spec 1 | Stack, Regel-Lücken, UX-Grundlagen | Antworten eingearbeitet |
| Spec 2 | React-Anbindung, Tests, Styling, Build | Antworten eingearbeitet; Frontier leer |
