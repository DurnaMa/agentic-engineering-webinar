# Spec 1 – tres: Stack, Regel-Lücken, UX-Grundlagen

## Meta

- **Nummer:** 1
- **Erstellt:** 2026-12-14
- **Status:** Antworten eingearbeitet
- **Quelle:** `projektbeschreibung/tres-plan.md`

## Ausgangslage

Roher Plan `projektbeschreibung/tres-plan.md`: Shedding-Kartenspiel im Browser, 1 Mensch gegen
1–3 Bots, Regeln in Abschnitt 3 verbindlich (inkl. Stapeln von Draw-Karten, „Tres!“-Ruf, keine
Challenge, keine Punkte/Persistenz). Epic 1 = Spiel-Kern & Regeln, Epic 2 = Bots, Ruf, A11y,
Design, Epic 3 = optional, startet später mit `/plan-custom-epic`.

Explizit offene Frage im Plan: **Spielregeln im Produkt anzeigen?**

Fakten aus dem Repository (Stand 2026-12-14):

- Das Nachbarprojekt `project-adventskalender/` nutzt Vanilla-JS mit ES-Modulen, Vitest und
  statisches Netlify-Hosting (`netlify.toml`, `publish = "."`).
- Am Repo-Root liegt `json-server` (nur für den Adventskalender relevant).

## Design-Tree dieser Runde

### Q1 – Stack
- **Frage:** Angular + Vitest, Vite + TypeScript + Vitest (ohne Framework) oder HTML/CSS/JS
  (klassische Scripts, keine Tests)?
- **Empfehlung:** Vite + TypeScript + Vitest. Reine Spiellogik als State-Machine in einem
  DOM-freien Modul, dünne Render-Schicht darüber.
- **Antwort:** **React 19 (neueste Version, aktuell 19.3.x)** statt Vite + TS ohne Framework. Build mit Vite + TypeScript + Vitest bleibt.

### Q2 – Spielregeln im Produkt anzeigen
- **Frage:** Regeln anzeigen oder voraussetzen? Falls ja: wo, wie ausführlich?
- **Empfehlung:** Ja. „Wie spielt man?“-Button öffnet ein Overlay mit einer Kurzreferenz (ca. 10
  Zeilen, inkl. Stapel- und Ruf-Regel). Dazu Tooltips pro Sonderkarte (Stretch in Epic 2).
- **Antwort:** Ja, Regeln sind sichtbar: Overlay mit Kurzreferenz, dazu Tooltips pro Sonderkarte (Stretch).

### Q3 – Gegner in Epic 1
- **Frage:** Epic 1 braucht Gegner, aber die Bots kommen erst in Epic 2. Wer spielt die anderen Plätze?
- **Empfehlung:** Epic 1 enthält einen Platzhalter-Bot (spielt die erste spielbare Karte, nimmt
  Strafen immer auf, wählt bei Wild die erste Farbe). Epic 2 ersetzt ihn durch die Heuristik.
- **Antwort:** Ja (Empfehlung übernommen).

### Q4 – Bot-Tempo & „Tres!“-Zeitfenster
- **Frage:** Bots ziehen ohne Verzögerung, dadurch wäre das Ruf-Fenster praktisch null. Wie lange
  dauern Bot-Züge?
- **Empfehlung:** ca. 1 s Verzögerung pro Bot-Zug. Das Ruf-Fenster läuft bis zum echten Zugbeginn
  des nächsten Spielers, also bis nach dieser Verzögerung.
- **Antwort:** Ja (Empfehlung übernommen).

### Q5 – Gezogene passende Karte
- **Frage:** Muss eine passende gezogene Karte gespielt werden, oder darf man sie behalten?
- **Empfehlung:** Darf behalten werden. Die Karte wird hervorgehoben, dazu kommt ein Button „Behalten“.
- **Antwort:** Ja (Empfehlung übernommen).

### Q6 – Kartenset
- **Frage:** Genau 108 Karten wie im Vorbild-Verhältnis?
- **Empfehlung:** Ja, 108 Karten.
- **Antwort:** Ja (Empfehlung übernommen).

### Q7 – Kartendesign-Richtung
- **Frage:** Eigene Farbpalette + Formsymbol pro Farbe?
- **Empfehlung:** Eigene Palette (Koralle, Safran, Petrol, Indigo), jede Farbe mit einer festen
  Form (● ▲ ■ ◆). Ziffern/Symbole in einer eigenen, schlichten Schrift.
- **Antwort:** Ja (Empfehlung übernommen).

### Q8 – Zielgeräte
- **Frage:** Nur Desktop oder auch Handy?
- **Empfehlung:** Responsive ab 360 px, die Hand ist auf dem Handy horizontal scrollbar.
- **Antwort:** Ja (Empfehlung übernommen).

### Q9 – Hosting
- **Frage:** Statisch auf Netlify, eigene Site?
- **Empfehlung:** Ja, eigene `netlify.toml` in `project-tres/`.
- **Antwort:** Das Hosting übernimmt der Nutzer selbst. Keine `netlify.toml`, nur ein statischer Build.

### Q10 – Epic 3 jetzt oder später
- **Frage:** Epic 3 jetzt mitplanen oder nach Epic 2 per `/plan-custom-epic`?
- **Empfehlung:** Später, wie im Plan vorgesehen.
- **Antwort:** Ja (Empfehlung übernommen).

## Beschlüsse

1. **Stack:** React 19 (neueste Version) + TypeScript + Vite + Vitest. Die Spiellogik bleibt eine reine,
   React-freie State-Machine in einem eigenen Modul.
2. **Regeln sichtbar:** Button „Wie spielt man?“ → Overlay mit Kurzreferenz (ca. 10 Zeilen, inkl.
   der Abweichungen: Stapeln nur mit gleicher/höherer Strafe, kein Challenge, „Tres!“-Ruf).
   Tooltips pro Sonderkarte als Stretch in Epic 2.
3. **Epic 1 mit Platzhalter-Bot** (erste spielbare Karte, nimmt Strafen auf, erste Farbe bei Wild);
   die Spieleranzahl (1–3 Bots) ist schon in Epic 1 wählbar. Epic 2 ersetzt ihn durch die Heuristik.
4. **Bot-Zug ca. 1 s verzögert;** das „Tres!“-Fenster endet erst mit dem echten Zugbeginn des nächsten Spielers.
5. **Gezogene passende Karte:** spielen oder „Behalten“ (beendet den Zug).
6. **Kartenset:** 108 Karten.
7. **Design:** eigene Palette Koralle/Safran/Petrol/Indigo + feste Form je Farbe (● ▲ ■ ◆).
8. **Responsive ab 360 px,** horizontal scrollbare Hand, Touch-Ziele ≥ 44 px.
9. **Hosting macht der Nutzer selbst;** das Projekt liefert nur einen statischen Build (`dist/`).
10. **Epic 3** wird nach Epic 2 per `/plan-custom-epic` geplant und ist nicht Teil dieser Specs.

## Frontier / Nächste Runde

Weiter in `spec2.md`: React-State-Anbindung, Teststrategie, Styling, Linting, Build-Pfad, Regel-Overlay-Verhalten, Animationen.

## Änderungsprotokoll

| Spec | Inhalt | Status |
| --- | --- | --- |
| Spec 1 | Stack, Regel-Lücken, UX-Grundlagen | Antworten eingearbeitet |
| Spec 2 | React-Anbindung, Tests, Styling, Build | Antworten eingearbeitet; Frontier leer |
