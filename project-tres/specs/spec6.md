# Spec 6 – tres Epic 3c: Multiplayer

## Meta

- **Nummer:** 6
- **Erstellt:** 2026-12-14
- **Status:** Antworten eingearbeitet; Frontier leer
- **Quelle:** `project-tres/specs/spec5.md`, Architekturwahl aus `spec4.md`

## Ausgangslage

Epic 3a (Bot-Stufen, Sound) und 3b (Accounts, Statistik über Supabase) sind auf `main`. Laut Spec 4
läuft der Multiplayer über einen **eigenen Node-Spielserver in Docker auf Hetzner**. Er führt den
bestehenden Reducer aus und ist damit die einzige Quelle der Wahrheit. Supabase bleibt für Login und
Statistik zuständig.

Stand der Teilnehmerin/des Teilnehmers (2026-12-14): `.env.local` mit Supabase ist eingerichtet, die
Subdomain steht. Ein Hetzner-Server mit Docker existiert noch nicht. Auto-Deploy über GitHub Actions
ist vorerst nicht gewünscht (Spec 4).

## Design-Tree dieser Runde

### Q1 – Wer spielt mit?
- **Empfehlung:** Ein Tisch hat 2–4 Plätze. Die Person, die den Tisch eröffnet (Host), kann freie
  Plätze vor dem Start mit Bots auffüllen. Die Bot-Stufe wählt der Host.
- **Antwort:** Ja (Empfehlung übernommen).

### Q2 – Wie findet man sich?
- **Empfehlung:** Nur private Tische. Der Host bekommt einen kurzen Code und einen Einladungslink zum
  Teilen. Keine öffentliche Lobby und kein Matchmaking mit Fremden.
- **Antwort:** Ja (Empfehlung übernommen).

### Q3 – Account-Pflicht
- **Empfehlung:** Für den Multiplayer ist ein Account nötig. Der Server prüft den Supabase-Login bei
  jeder Verbindung, und am Tisch steht der Anzeigename. Gegen Bots bleibt Gast-Spielen möglich.
- **Antwort:** Ja (Empfehlung übernommen).

### Q4 – Verbindung Browser ↔ Server
- **Empfehlung:** WebSocket. Der Server schickt nach jedem Zug den neuen Spielstand.
- **Antwort:** Ja (Empfehlung übernommen).

### Q5 – Server-Technik & Code-Aufteilung
- **Empfehlung:** Node + TypeScript im Ordner `project-tres/server/`. Die Spielregeln
  (`src/game/`) werden gemeinsam genutzt und nicht kopiert. Tests laufen wie im Frontend mit Vitest.
- **Antwort:** Ja (Empfehlung übernommen).

### Q6 – Verdeckte Karten
- **Empfehlung:** Jeder Browser bekommt nur seine eigenen Karten, von den anderen nur die Anzahl.
  Nachziehstapel und Zufallszustand bleiben auf dem Server, damit niemand schummeln kann.
- **Antwort:** Ja (Empfehlung übernommen).

### Q7 – Zeitlimit pro Zug
- **Empfehlung:** Bisher gilt bewusst kein Zeitdruck (Spec 3). Am Mehrspieler-Tisch würde ein
  abwesender Spieler aber alle blockieren. Daher: **60 Sekunden pro Zug** mit sichtbarer Restzeit.
  Danach zieht der Server automatisch eine Karte bzw. nimmt die Strafe auf. Der „Tres!“-Ruf bleibt
  ohne eigenen Timer (Ruf vor dem Legen wie bisher).
- **Antwort:** Ja (Empfehlung übernommen).

### Q8 – Verbindungsabbruch
- **Empfehlung:** Wer die Verbindung verliert, hat 60 Sekunden zum Wiederkommen (Neuladen oder Link)
  und findet seinen Platz samt Karten vor. Danach übernimmt ein Bot den Platz bis Rundenende.
- **Antwort:** Ja (Empfehlung übernommen).

### Q9 – Chat
- **Empfehlung:** Kein Chat (nichts zu moderieren, kein Missbrauch). Höchstens später kurze
  vorgefertigte Reaktionen, aber nicht in 3c.
- **Antwort:** Ja (Empfehlung übernommen).

### Q10 – Umfang Betrieb in 3c
- **Empfehlung:** 3c liefert Dockerfile, `docker-compose.yml` und eine Schritt-für-Schritt-Anleitung
  für den Hetzner-Server. Entwickelt und getestet wird lokal mit Docker Compose. Das Einrichten des
  Servers machst du selbst nach Anleitung. Auto-Deploy kommt später.
- **Antwort:** Ja (Empfehlung übernommen).

## Beschlüsse

1. **Tische mit 2–4 Plätzen**; der Host füllt freie Plätze vor dem Start mit Bots auf und wählt deren Stufe.
2. **Nur private Tische** über Code und Einladungslink; keine öffentliche Lobby.
3. **Account-Pflicht im Multiplayer**; der Server prüft den Supabase-Login. Gegen Bots weiter als Gast.
4. **WebSocket** zwischen Browser und Server.
5. **Node + TypeScript** in `project-tres/server/`, Spielregeln aus `src/game/` gemeinsam genutzt, Vitest.
6. **Nur eigene Karten** an jeden Browser; Stapel und Zufall bleiben auf dem Server.
7. **60 s pro Zug** mit sichtbarer Restzeit, danach automatisch ziehen bzw. Strafe aufnehmen; „Tres!“ ohne Timer.
8. **60 s zum Wiederkommen** nach Verbindungsabbruch, danach übernimmt ein Bot bis Rundenende.
9. **Kein Chat.**
10. **Betrieb:** Dockerfile, Compose und Hetzner-Anleitung; lokal mit Docker Compose entwickeln; Server-Einrichtung durch die Person selbst; kein Auto-Deploy.
11. **Mehrspieler-Statistik** schreibt der Server; eigene Zeile „Mehrspieler“; Serie über alle Runden; Abbruch/Bot-Ersatz = Niederlage.
12. **Caddy** als Reverse-Proxy mit automatischem HTTPS; Spiel und `/ws` unter der Subdomain.
13. **Absicherung:** Firewall 22/80/443, SSH nur mit Schlüssel, kein Root-Login, Auto-Updates, Container ohne Root, Secrets nur in Server-`.env`; Rate-Limit, max. 1 offener Tisch pro Account.
14. **Warteraum:** Start ab 2 belegten Plätzen; Gehen vor dem Start möglich; Host geht weiter; Verfall nach 30 min Inaktivität.
15. **Nach der Runde:** Host startet neue Runde am selben Tisch; Gehen gibt den Platz frei.
16. **Neustart** beendet Tische ohne Wertung; nur Arbeitsspeicher.
17. **Regeln** identisch zum Einzelspiel, „Tres!“-Strafe automatisch.
18. **Zuschnitt:** 3c-1 Spielserver + Multiplayer im Browser (lokal mit Docker Compose); 3c-2 Betrieb
    (Caddy/HTTPS, Absicherung, Hetzner-Anleitung). Einzeln bauen, reviewen, mergen.
19. **Server → Supabase** über `record_multiplayer_result`, nur mit dem geheimen Server-Schlüssel
    aufrufbar; Schlüssel nur in der Server-`.env`; neue SQL-Datei `002_…sql`.
20. **Einstieg:** Button „Mit Freunden spielen“ (angemeldet + Server konfiguriert) mit „Tisch
    eröffnen“ / „Code eingeben“; Einladungslink öffnet den Beitritt direkt.

## Frontier / Nächste Runde

**Leer.** Als Nächstes `/implement-spec Epic 3c-1`, danach `/implement-spec Epic 3c-2`.
Technische Details (Nachrichtenformat, Projektstruktur, Bibliotheken) entscheidet der Agent während
der Umsetzung und hält sie als ADR fest.

Gestellte Fragen (Runde 3):

### Q18 – Zuschnitt
- **Empfehlung:** Epic 3c in zwei Teile schneiden: **3c-1** Spielserver + Multiplayer im Browser,
  lokal lauffähig mit Docker Compose; **3c-2** Betrieb: Caddy/HTTPS, Absicherung,
  Hetzner-Anleitung. Jeder Teil wird einzeln gebaut, reviewt und gemerged.
- **Antwort:** Ja (Empfehlung übernommen).

### Q19 – Wie schreibt der Server in Supabase?
- **Empfehlung:** Eine neue Datenbankfunktion `record_multiplayer_result`, die **nur** mit dem
  geheimen Server-Schlüssel (service_role/secret key) aufrufbar ist. Der Schlüssel liegt nur in der
  `.env` des Servers, nie im Browser oder im Git. Neue SQL-Datei `002_…sql`.
- **Antwort:** Ja (Empfehlung übernommen).

### Q20 – Einstieg im Spiel
- **Empfehlung:** Auf dem Startbildschirm ein Button „Mit Freunden spielen“ (nur angemeldet und wenn
  ein Spielserver konfiguriert ist) mit „Tisch eröffnen“ / „Code eingeben“. Ein Einladungslink
  öffnet direkt den Beitritt (nach dem Anmelden).
- **Antwort:** Ja (Empfehlung übernommen).

Gestellte Fragen (Runde 2):

### Q11 – Multiplayer-Statistik
- **Empfehlung:** Der Server schreibt die Ergebnisse (vertrauenswürdig, anders als im
  Einzelspiel). In „Mein Konto“ steht eine eigene Zeile „Mehrspieler“. Die Siegesserie zählt über
  alle Runden. Wer abbricht oder per Zeit/Abbruch vom Bot ersetzt wird, bekommt eine Niederlage.
- **Antwort:** Ja (Empfehlung übernommen).

### Q12 – Webserver & HTTPS
- **Empfehlung:** Caddy als Reverse-Proxy im Compose-Setup. Er holt das HTTPS-Zertifikat
  automatisch, liefert das Spiel aus und leitet `/ws` an den Spielserver weiter, alles unter deiner
  Subdomain.
- **Antwort:** Ja (Empfehlung übernommen).

### Q13 – Absicherung des Servers
- **Empfehlung:** Hetzner-Firewall nur für Ports 22/80/443, SSH nur per Schlüssel, kein Root-Login,
  automatische Sicherheitsupdates, Container ohne Root-Rechte, Secrets nur in einer `.env` auf dem
  Server. Im Spielserver: Begrenzung der Nachrichtenrate und max. 1 offener Tisch pro Account.
- **Antwort:** Ja (Empfehlung übernommen).

### Q14 – Warteraum
- **Empfehlung:** Der Host startet, sobald mindestens 2 Plätze belegt sind (Menschen oder Bots).
  Vor dem Start kann jeder wieder gehen. Geht der Host, wird die nächste Person Host. Ein Tisch ohne
  Aktivität verfällt nach 30 Minuten.
- **Antwort:** Ja (Empfehlung übernommen).

### Q15 – Nach der Runde
- **Empfehlung:** Der Host startet eine neue Runde am selben Tisch; wer nicht mehr will, verlässt den
  Tisch und sein Platz wird frei.
- **Antwort:** Ja (Empfehlung übernommen).

### Q16 – Server-Neustart
- **Empfehlung:** Laufende Tische leben nur im Arbeitsspeicher. Ein Neustart (z. B. Update) beendet
  sie, ohne dass jemand eine Niederlage bekommt. Kein Speichern in einer Datenbank.
- **Antwort:** Ja (Empfehlung übernommen).

### Q17 – Regeln am Mehrspieler-Tisch
- **Empfehlung:** Exakt dieselben Regeln wie im Einzelspiel, inklusive automatischer „Tres!“-Strafe.
  Es gibt kein „Erwischen“ durch Mitspieler.
- **Antwort:** Ja (Empfehlung übernommen).

## Änderungsprotokoll

| Spec | Inhalt | Status |
| --- | --- | --- |
| Spec 1 | Stack, Regel-Lücken, UX-Grundlagen | Antworten eingearbeitet |
| Spec 2 | React-Anbindung, Tests, Styling, Build | Antworten eingearbeitet; Frontier leer |
| Spec 3 | „Tres!“-Ruf ohne Zeitdruck | Antworten eingearbeitet; Frontier leer |
| Spec 4 | Epic 3a: Bot-Schwierigkeit & Sound | Antworten eingearbeitet; Frontier leer |
| Spec 5 | Epic 3b: Accounts & Statistik | Antworten eingearbeitet; Frontier leer |
| Spec 6 | Epic 3c: Multiplayer | Antworten eingearbeitet; Frontier leer |
