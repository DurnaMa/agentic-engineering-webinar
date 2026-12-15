# tres Spielserver (Epic 3c-1)

Der Spielserver führt die Mehrspieler-Tische: Er prüft Logins über Supabase, wendet die
Spielregeln an (dieselben wie im Browser, aus `src/game`) und schickt jedem nur seine eigenen
Karten. Hintergründe: ADR 0005–0007.

## 1. Datenbank erweitern (einmalig)

Im Supabase **SQL Editor** den Inhalt von [`../supabase/002_multiplayer_stats.sql`](../supabase/002_multiplayer_stats.sql)
ausführen (nach `001_…`). Danach gibt es in „Mein Konto“ die Zeile **„Mehrspieler“**.

## 2. Server konfigurieren

1. `server/.env.example` nach `server/.env` kopieren (per `.gitignore` ausgeschlossen).
2. Eintragen:
   - `SUPABASE_URL`: dieselbe Project URL wie im Frontend.
   - `SUPABASE_SECRET_KEY`: unter **Project Settings → API Keys** der **Secret key**
     (`sb_secret_…`) bzw. bei älteren Projekten `service_role`. **Nur hier eintragen** – niemals
     in `.env.local`, ins Frontend oder ins Git. Wer ihn hat, umgeht alle Zugriffsregeln.
   - `ALLOWED_ORIGINS`: Adressen, von denen das Spiel geöffnet wird. Lokal
     `http://localhost:5173,http://localhost:4173`.
3. In `project-tres/.env.local` (Frontend) ergänzen: `VITE_GAME_SERVER_URL=ws://localhost:8787/ws`
   und `npm run dev` neu starten.

## 3. Lokal starten

**Ohne Docker** (am schnellsten beim Entwickeln):

```bash
npm run server:dev      # startet den Server mit server/.env, neu bei jeder Code-Änderung
npm run dev             # in einem zweiten Terminal: das Spiel auf http://localhost:5173
```

**Mit Docker Compose** (so wie später auf dem Server; Docker Desktop nötig):

```bash
docker compose up --build
```

Prüfen: <http://localhost:8787/health> antwortet mit `ok`.

## 4. Ausprobieren (Checkliste)

- [ ] Angemeldet erscheint auf dem Startbildschirm „Mit Freunden spielen“.
- [ ] „Tisch eröffnen“ zeigt Code und Einladungslink; „Bot hinzufügen“ füllt Plätze auf.
- [ ] Zweiter Browser (privates Fenster, anderer Account) öffnet den Einladungslink, meldet sich an
      und sitzt am Tisch.
- [ ] Host startet die Runde; beide sehen nur ihre eigenen Karten, Züge erscheinen sofort beim
      anderen, die Zugzeit läuft.
- [ ] 60 s nichts tun → der Server zieht bzw. spielt automatisch.
- [ ] Ein Fenster schließen → der andere sieht „hat die Verbindung verloren“. Innerhalb von 60 s
      neu öffnen (gleicher Tab, Neuladen) → Platz und Karten sind wieder da. Später → ein Bot
      übernimmt, in „Mein Konto“ zählt eine Niederlage bei „Mehrspieler“.
- [ ] Rundenende → beide sehen das Ergebnis, der Host kann eine neue Runde starten.

## Hinweise

- Schutz: höchstens 10 Verbindungen pro IP, Login innerhalb von 5 s, Mischen mit
  kryptografischem Zufall (ADR 0008).
- Tische liegen nur im Arbeitsspeicher. Ein Neustart des Servers beendet laufende Runden ohne
  Wertung.
- Online stellen mit HTTPS auf einem Hetzner-Server: [`../deploy/HETZNER.md`](../deploy/HETZNER.md).
