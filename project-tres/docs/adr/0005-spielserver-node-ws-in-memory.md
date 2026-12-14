# 0005 - Spielserver: Node + ws, gemeinsamer Regel-Code, Zustand im Arbeitsspeicher

## Status
Akzeptiert

## Kontext
Epic 3c (Spec 6) braucht einen autoritativen Spielserver. Zu entscheiden waren Laufzeit,
WebSocket-Bibliothek, wie der Server an die Spielregeln kommt und wo Tische gespeichert werden.
Optionen u. a.: Socket.IO vs. `ws`; Regeln kopieren vs. teilen; Tische in Redis/DB vs. im Speicher.

## Entscheidung
- **Node 24 + TypeScript**, WebSocket mit **`ws`** (schlank, ohne eigenes Protokoll; der Browser
  nutzt das native `WebSocket`). Socket.IO wäre ein zusätzliches Protokoll ohne Nutzen hier.
- Der Server importiert `src/game` und `src/multiplayer/protocol.ts` direkt. **esbuild** bündelt
  `server/src/main.ts` zu einer einzigen Datei für den Container; `tsx` startet ihn in der
  Entwicklung. Ein eigener `tsconfig.server.json` prüft die Typen (ohne DOM).
- Die Tisch-Logik (`Table`, `Lobby`) ist frei von Netzwerk-Code; Uhr und Zufall werden injiziert
  und sind so mit Vitest testbar. `server.ts` macht nur HTTP/WebSocket.
- Tische leben **nur im Arbeitsspeicher** (Spec 6, Q16). Ein Neustart beendet sie ohne Wertung.
- Schutzmaßnahmen: Origin-Allowlist beim WebSocket-Upgrade, Login als erste Nachricht (sonst
  Abbruch nach 10 s), max. 4 KB pro Nachricht, Token-Bucket-Rate-Limit, Heartbeat, max. 500
  Verbindungen, strenge Validierung jeder Client-Nachricht.
- Läuft die 60-s-Zugzeit ab, nimmt der Server die Strafe auf bzw. zieht (und behält). Ist Ziehen
  nach den Regeln nicht erlaubt, weil eine Karte passt, macht er einen Zug wie ein mittlerer Bot.

## Konsequenzen
- Ein einzelner Prozess, einfach zu betreiben; horizontal skalieren ginge nur mit gemeinsamem
  Zustand (z. B. Redis) – für private Tische unter Freunden nicht nötig.
- Regeländerungen wirken automatisch in Browser und Server.
- Updates des Servers beenden laufende Runden.
