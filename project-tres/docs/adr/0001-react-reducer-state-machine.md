# 0001 - Spiellogik als reiner Reducer mit seeded Zufall

## Status
Akzeptiert

## Kontext
Spec 1/2 legen React 19 + TypeScript + Vite + Vitest fest. Die Spielregeln sollen DOM- und
React-frei testbar sein und später (Epic 3) z. B. von einem Server oder Host wiederverwendet
werden. Mischen braucht Zufall, was einen Reducer unrein machen würde.

## Entscheidung
- Alle Regeln leben in `src/game/` als reine Funktionen; Einstieg ist
  `gameReducer(state, action)`, angebunden über `useReducer`.
- Ungültige Aktionen geben den unveränderten State zurück (keine Exceptions im UI-Pfad).
- Der Zufall ist ein seeded PRNG (mulberry32); sein Zustand (`rngState`) liegt im GameState.
  Nur der Seed einer neuen Runde kommt von außen (`NEW_ROUND`).
- Wild-Karten werden mit `chosenColor` in einer einzigen `PLAY_CARD`-Aktion gespielt; die UI
  sammelt die Farbe vorher per Dialog ein. Es gibt keinen Zwischenzustand „Farbwahl offen“.
- Bots bekommen nur eine `BotView` (eigene Hand, Kartenanzahl der anderen, öffentliche Lage).

## Konsequenzen
- Spielabläufe sind deterministisch reproduzierbar und vollständig per Vitest prüfbar.
- Ein Server/Host in Epic 3 kann denselben Reducer ausführen.
- Die UI muss Timer (Bot-Verzögerung) selbst steuern; der Reducer kennt keine Zeit.
