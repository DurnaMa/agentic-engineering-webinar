# 0006 - Protokoll: Server schickt geschwärzten Spielstand

## Status
Akzeptiert

## Kontext
Browser und Server müssen den Spielstand austauschen. Möglich waren eigene „Ansichts“-Typen für
den Browser oder derselbe `GameState`, den auch das lokale Spiel nutzt. Die Karten-IDs verraten die
Karte (`red-7-a`), also dürfen fremde Karten nicht einmal als ID übertragen werden.

## Entscheidung
- Der Server schickt nach jeder Änderung jedem Platz einen eigenen `TableSnapshot` mit einem
  **geschwärzten `GameState`** (`redactForViewer`): fremde Hände und Nachziehstapel als neutrale
  Platzhalter in richtiger Anzahl, Zufallszustand 0, fremde gezogene Karte unbekannt.
- So nutzt das Online-Spiel dieselben Komponenten wie das lokale (`GameTable` mit `viewerIndex`).
- Der Browser schickt nur Aktionen **ohne** Sitzplatz; der Server setzt immer den Platz des
  Absenders ein. Ungültige Züge verwirft der Reducer wie im lokalen Spiel.
- `gameVersion` zählt Spielschritte, damit der Browser bei reinen Tisch-Änderungen (z. B. jemand
  verbindet sich neu) keine Sounds doppelt abspielt.
- Die Nachrichtentypen liegen in `src/multiplayer/protocol.ts` und werden von beiden Seiten genutzt.

## Konsequenzen
- Der komplette Stand je Änderung ist etwas mehr Datenvolumen als Diffs, aber robust bei
  Verbindungsabbrüchen (jede Nachricht ist vollständig).
- Neue Felder im `GameState` müssen bei geheimen Daten in `redactForViewer` bedacht werden
  (Test sichert ab, dass keine fremde Karten-ID durchrutscht).
