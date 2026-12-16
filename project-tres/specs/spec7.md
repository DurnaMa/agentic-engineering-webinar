# Spec 7 – tres Epic 4: Flüssiger Spielverlauf (sichtbare Kartenbewegungen)

## Meta

- **Nummer:** 7
- **Erstellt:** 2026-12-16
- **Status:** Antworten eingearbeitet (Runde 1), weiter in Spec 8
- **Quelle:** Eigenes Epic, im Plan nicht vorgegeben. Klärung über `/plan-custom-epic`, baut auf `spec6.md` auf

## Ausgangslage der Teilnehmerin / des Teilnehmers

- **Stack des Projekts:** React 19, TypeScript, SCSS (Vite); Supabase für Accounts; eigener
  WebSocket-Spielserver (Node, Docker, Hetzner) für Mehrspieler
- **Kenntnisstand Animationen:** Einsteiger:in. CSS-Transitions und Keyframes sind grob bekannt,
  Animationen über mehrere Komponenten hinweg sind neu. Erklärungen deshalb einfach halten
- **Ressourcen:** Kein Zusatzbedarf, das Feature läuft rein im Browser
- **Gewählte Option:** B, die Animationsbibliothek **Motion** (motion.dev). Elemente mit derselben
  `layoutId` fliegen von der alten an die neue Position, und mit `MotionConfig reducedMotion="user"`
  wird die Systemeinstellung „Bewegung reduzieren“ beachtet. Die Empfehlung war A (eigene
  Flug-Ebene mit der Web Animations API). Die Person hat sich bewusst für B entschieden: Man muss
  nicht alles neu erfinden
- **Zielbild:** Sichtbar animiert werden: eigene Karte legen, Bot-Karte legen, Karten ziehen (auch
  Strafen) und das Austeilen zu Rundenbeginn. Das **Hauptproblem ist das zu schnelle Tempo**. Das
  Epic gilt für den Bot-Modus und für Mehrspieler
- **Leitplanken:** `src/game/reducer.ts` bleibt die einzige Quelle der Wahrheit. Animationen werden
  aus `state.events` abgeleitet, wie in `src/sound/soundForTransition.ts`. Motion regelt nur, *wie*
  sich etwas bewegt. *Wann* sich etwas bewegt (Tempo, Warteschlange), steuern wir selbst

## Fakten (vom Agenten recherchiert)

- Bot-Verzögerung heute: 1000 ms im Browser (`src/hooks/useBotTurns.ts`) und eigenständig ebenfalls
  1000 ms auf dem Server (`server/src/table.ts`, `BOT_TURN_DELAY_MS`). Im Mehrspieler-Modus
  bestimmt der Server das Tempo
- Zugzeit im Mehrspieler-Modus: 60 s (`TURN_TIME_MS`), der Server misst sie
- Bestehende Animations-Tokens: `--duration-fast` 150 ms und `--duration-medium` 280 ms; bei
  `prefers-reduced-motion` stehen beide auf 0 ms (`src/styles/_tokens.scss`)
- Jeder Spielstand enthält `events` mit den Ereignissen des letzten Übergangs (`played`, `drew`,
  `took-penalty`, …)

## Design-Tree dieser Runde

| # | Frage | Empfehlung | Antwort |
| --- | --- | --- | --- |
| Q1 | Stack-Ergänzung | Paket `motion` als einzige neue Abhängigkeit; sonst bleibt der Stack unverändert | Ja |
| Q2 | Design-Basis | Bestehende Tokens weiterverwenden, neue Dauer-Tokens dort ergänzen | Ja |
| Q3 | Tempo | Flug ca. 450 ms, danach weiterhin 1 s Bot-Bedenkzeit, mehrere Karten im Abstand von 150 ms | **Nein**: 1,5 s sind zu schnell, der Bot soll wie ein Mensch wirken. Weiter in Spec 8 |
| Q4 | Mehrspieler-Takt | Eine gemeinsame Konstante für Browser und Server; der Browser spielt Spielstände in einer Warteschlange ab | Ja |
| Q5 | Eingaben während Animation | Gesperrt, bis die Warteschlange leer ist | Ja |
| Q6 | Kartenseiten im Flug | Gelegte Karten offen; zum Gegner verdeckt; in die eigene Hand verdeckt mit Umdrehen bei Ankunft | Ja |
| Q7 | Austeilen | Reihum, 80 ms pro Karte, nicht überspringbar | Ja |
| Q8 | Reduzierte Bewegung | Systemeinstellung beachten, kein eigener Schalter | Ja |

## Beschlüsse

- `motion` ist die einzige neue Abhängigkeit (Q1)
- Die bestehenden Tokens werden weiterverwendet, neue Zeitwerte kommen nach `_tokens.scss` (Q2)
- Browser und Server nutzen eine gemeinsame Zeit-Konstante; der Browser spielt Spielstände in einer
  Warteschlange ab (Q4)
- Eingaben sind gesperrt, solange die Warteschlange nicht leer ist (Q5)
- Gelegte Karten fliegen offen, Gegner-Ziehkarten verdeckt, eigene Ziehkarten verdeckt und drehen sich
  bei Ankunft um (Q6)
- Ausgeteilt wird reihum mit 80 ms pro Karte, nicht überspringbar (Q7)
- Nur die Systemeinstellung „Bewegung reduzieren“ zählt, es gibt keinen eigenen Schalter (Q8)
- Flugdauer pro Karte ca. 450 ms, mehrere Karten im Abstand von 150 ms (unstrittiger Teil von Q3)

## Frontier / Nächste Runde

Siehe Spec 8: menschlich wirkende Bot-Bedenkzeit, Zugzeit im Mehrspieler-Modus, Zuschnitt.
Keine eigenen Zusatzpunkte der Teilnehmerin / des Teilnehmers.

## Änderungsprotokoll

| Spec | Inhalt | Status |
| --- | --- | --- |
| Spec 1 | Stack, Regel-Lücken, UX-Grundlagen | Antworten eingearbeitet |
| Spec 2 | React-Anbindung, Tests, Styling, Build | Antworten eingearbeitet; Frontier leer |
| Spec 3 | „Tres!“-Ruf ohne Zeitdruck | Antworten eingearbeitet; Frontier leer |
| Spec 4 | Epic 3a: Bot-Schwierigkeit & Sound | Antworten eingearbeitet; Frontier leer |
| Spec 5 | Epic 3b: Accounts & Statistik | Antworten eingearbeitet; Frontier leer |
| Spec 6 | Epic 3c: Multiplayer | Antworten eingearbeitet; Frontier leer |
| Spec 7 | Epic 4: Sichtbare Kartenbewegungen | Fragen gestellt (Runde 1) |
