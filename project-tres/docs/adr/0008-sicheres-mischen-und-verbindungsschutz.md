# 0008 - Sicheres Mischen und Verbindungsschutz im Mehrspieler

## Status
Akzeptiert

## Kontext
Die Sicherheitsprüfung von Epic 3c-1 ergab:

- Das Spiel mischt mit einem 32-Bit-Seed (mulberry32). Gegen Bots ist das egal. Im Mehrspieler
  kennt aber jede Person ihre 7 Karten und kann offline alle 2^32 Seeds durchprobieren. Damit
  wären alle Hände und künftigen Ziehungen bekannt. Das Schwärzen des Spielstands (ADR 0006)
  schützt davor nicht.
- 500 Verbindungen ohne Login hätten den Server für alle blockiert. Mehrere Login-Nachrichten
  pro Verbindung liefen parallel. Eine Sitzung lebte länger als ihr Token.

## Entscheidung
- **Mischen:** Der Server mischt den Stapel mit `crypto.randomInt` (`server/src/secureDeck.ts`).
  Bevor der Nachziehstapel leer werden kann, füllt er ihn selbst sicher gemischt aus dem
  Ablagestapel auf. Das vorhersagbare Neu-Mischen des Reducers kommt so im Mehrspieler nie zum
  Zug.
- Der Reducer bleibt unverändert und rein. `createRoundForSeats` nimmt optional einen fertig
  gemischten Stapel an. Das Einzelspiel nutzt weiter den Seed.
- **Verbindungen:**
  - Höchstens 10 pro IP und höchstens 100 gleichzeitig ohne Login, insgesamt weiterhin 500.
  - 5 s Zeit für den Login, pro Verbindung genau ein Login-Versuch.
  - Die Verbindung endet, wenn das Token abläuft (Code 4002). Der Browser verbindet sich dann
    automatisch mit frischem Token neu.
  - Die Client-IP aus `X-Forwarded-For` wird nur mit `TRUST_PROXY=1` verwendet, also hinter dem
    eigenen Caddy (Epic 3c-2).
  - Verstöße gegen das Rate-Limit verfallen bei normalem Verhalten wieder.

## Konsequenzen
- Hände sind nicht mehr berechenbar. Mehrspieler-Runden lassen sich dafür nicht per Seed
  nachstellen; Tests prüfen Eigenschaften statt fester Kartenfolgen.
- Mehrere Personen hinter einem Router teilen sich die 10 Verbindungen pro IP. Für private Tische
  mit höchstens 4 Plätzen reicht das.
- Hinter einem Proxy ohne `TRUST_PROXY=1` hätten alle die IP des Proxys. Die Anleitung zu
  Epic 3c-2 muss das setzen.
