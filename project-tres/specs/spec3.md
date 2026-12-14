# Spec 3 – tres: „Tres!“-Ruf ohne Zeitdruck

## Meta

- **Nummer:** 3
- **Erstellt:** 2026-12-14
- **Status:** Antworten eingearbeitet; Frontier leer
- **Quelle:** `project-tres/specs/spec2.md` + Nutzer-Feedback zum Review von Epic 2

## Ausgangslage

In Epic 2 öffnete sich das Ruf-Fenster erst nach dem Legen der vorletzten Karte und schloss mit dem
nächsten Bot-Zug (ca. 1 s). Nutzer-Feedback: Für einen menschlichen Spieler ist das zu schnell. Für
Menschen soll keine Zeit ablaufen.

## Design-Tree dieser Runde

### Q1 – Ruf ohne Zeitdruck
- **Frage:** Wie funktioniert der Ruf ohne Zeitdruck, und wie kann man ihn dann noch vergessen?
- **Optionen:** (a) Ruf schon vor dem Legen; (b) Bots warten, bis „Tres!“ oder „Weiter“ geklickt
  wird; (c) Ruf automatisch, keine Strafe.
- **Empfehlung:** (a)
- **Antwort:** (a) Ruf vor dem Legen.

## Beschlüsse

1. Hat der Mensch im **eigenen Zug genau 2 Handkarten**, ist der „Tres!“-Button bereits aktiv. Der
   eigene Zug hat kein Zeitlimit, man ruft also in Ruhe und legt dann die vorletzte Karte.
2. Ein vorab gerufenes „Tres!“ gilt nur für diesen Zug. Endet der Zug ohne dass man auf 1 Karte kommt
   (z. B. durch Ziehen), verfällt der Ruf.
3. Wer die vorletzte Karte **ohne vorherigen Ruf** legt, hat wie bisher bis zum Zugbeginn des nächsten
   Spielers Zeit (Nachruf-Fenster). Danach gibt es 2 Strafkarten.
4. Bots rufen weiterhin automatisch. Die Regel aus Plan Abschnitt 3.6 wird damit erweitert, nicht
   ersetzt.
5. Das Regel-Overlay erklärt den Ruf.

## Frontier / Nächste Runde

**Leer.**

## Änderungsprotokoll

| Spec | Inhalt | Status |
| --- | --- | --- |
| Spec 1 | Stack, Regel-Lücken, UX-Grundlagen | Antworten eingearbeitet |
| Spec 2 | React-Anbindung, Tests, Styling, Build | Antworten eingearbeitet; Frontier leer |
| Spec 3 | „Tres!“-Ruf ohne Zeitdruck | Antworten eingearbeitet; Frontier leer |
