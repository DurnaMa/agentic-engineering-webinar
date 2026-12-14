# Spec 5 – tres Epic 3b: Accounts & Statistik (Supabase)

## Meta

- **Nummer:** 5
- **Erstellt:** 2026-12-14
- **Status:** Antworten eingearbeitet; Frontier leer
- **Quelle:** `project-tres/specs/spec4.md` (Ausgangslage Epic 3, Zuschnitt 3a → 3b → 3c)

## Ausgangslage

Epic 3a ist umgesetzt und gemerged. Laut Spec 4 folgt Epic 3b: Accounts und Statistik mit dem
kostenlosen Supabase-Account. Es gibt noch keinen eigenen Server, Multiplayer (3c) kommt später auf
Hetzner. Der Kenntnisstand ist DevSecOps: Supabase und APIs sind bekannt, aber noch nicht sicher.

Recherche (2026-12-14):
- Der eingebaute E-Mail-Versand von Supabase ist laut offizieller Doku nur zum Testen gedacht,
  aktuell 2 E-Mails pro Stunde, ohne Zustellgarantie. Mit eigenem SMTP liegt das Limit standardmäßig
  bei 30 pro Stunde (einstellbar). Laut Drittquellen stellt der eingebaute Versand nur an
  Team-Mitglieder zu (nicht offiziell verifiziert). Quellen:
  https://supabase.com/docs/guides/auth/auth-smtp, https://supabase.com/docs/guides/auth/rate-limits,
  https://supabase.com/docs/guides/deployment/going-into-prod

## Design-Tree dieser Runde

### Q1 – Spielen ohne Account
- **Empfehlung:** Das Spiel bleibt ohne Account voll spielbar (Gast). Der Account ist optional und
  schaltet nur die Statistik frei.
- **Antwort:** Ja (Empfehlung übernommen).

### Q2 – Login-Art & E-Mail-Versand
- **Empfehlung:** E-Mail + Passwort. Für die Bestätigungs-E-Mails eigenes SMTP über die eigene Domain
  einrichten (der eingebaute Versand ist zu stark begrenzt). Bis das SMTP steht, die E-Mail-Bestätigung
  in Supabase vorübergehend deaktivieren, nur zum Entwickeln.
- **Antwort:** Ja (Empfehlung übernommen).

### Q3 – Anzeigename
- **Empfehlung:** Bei der Registrierung wird ein eindeutiger Anzeigename gewählt (3–20 Zeichen,
  Buchstaben/Ziffern/_). Er wird für Statistik und später für den Multiplayer gebraucht.
- **Antwort:** Ja (Empfehlung übernommen).

### Q4 – Was zählt die Statistik?
- **Empfehlung:** Pro Account: gespielte und gewonnene Runden, Siegquote, aufgeschlüsselt nach
  Schwierigkeit, dazu längste Siegesserie und aktuelle Serie. Kein detaillierter Partieverlauf.
- **Antwort:** Ja (Empfehlung übernommen).

### Q5 – Vertrauen in die Ergebnisse
- **Empfehlung:** Ohne eigenen Server meldet der Browser das Rundenergebnis selbst. Ein geschickter
  Nutzer könnte also eigene Siege fälschen, aber nur in seiner eigenen Statistik. Die
  Datenbank-Zugriffsregeln (RLS) verhindern, dass man fremde Daten ändert. Akzeptiert für 3b; ab 3c
  schreibt der Spielserver die Multiplayer-Ergebnisse. Als ADR festhalten.
- **Antwort:** Ja (Empfehlung übernommen).

### Q6 – Account-Verwaltung
- **Empfehlung:** Abmelden, Passwort zurücksetzen und Account löschen (inkl. aller Daten, wegen
  DSGVO). Löschen läuft über eine abgesicherte Datenbankfunktion, weil der Browser Konten nicht
  selbst löschen darf.
- **Antwort:** Ja (Empfehlung übernommen).

### Q7 – Datenschutz
- **Empfehlung:** Das Supabase-Projekt liegt in der EU-Region Frankfurt. Bei der Registrierung steht ein
  kurzer Datenschutzhinweis (welche Daten, wofür, löschbar). Gespeichert werden nur E-Mail,
  Anzeigename und Spielzähler.
- **Antwort:** Ja (Empfehlung übernommen).

### Q8 – Konfiguration & Schlüssel
- **Empfehlung:** Supabase-URL und öffentlicher Schlüssel kommen über Vite-Umgebungsvariablen in
  `.env.local` (nicht im Git). Der öffentliche Schlüssel darf im Browser stehen, geschützt wird über
  RLS. Der geheime Service-Schlüssel kommt nie ins Frontend. Fehlt die Konfiguration, blendet das
  Spiel die Account-Funktionen aus und läuft als Gast weiter.
- **Antwort:** Ja (Empfehlung übernommen).

### Q9 – Datenbank-Setup
- **Empfehlung:** Tabellen, RLS-Regeln und Funktionen als SQL-Datei im Repo
  (`project-tres/supabase/`). Du führst sie im SQL-Editor von Supabase aus, eine kurze Anleitung liegt
  bei. Kein Supabase CLI nötig.
- **Antwort:** Ja (Empfehlung übernommen).

### Q10 – Tests
- **Empfehlung:** Die Supabase-Anbindung steckt hinter einer Schnittstelle (z. B. `StatsStore`).
  Tests laufen gegen eine In-Memory-Variante, ganz ohne Netzwerk. Gegen das echte Supabase-Projekt
  wird von Hand geprüft (Checkliste in der Anleitung).
- **Antwort:** Ja (Empfehlung übernommen).

## Beschlüsse

1. **Gast-Modus bleibt:** ohne Account voll spielbar, Account optional, nur für die Statistik.
2. **E-Mail + Passwort**; Bestätigungs-E-Mails über eigenes SMTP der eigenen Domain; bis dahin
   E-Mail-Bestätigung zum Entwickeln vorübergehend aus.
3. **Eindeutiger Anzeigename** (3–20 Zeichen, Buchstaben/Ziffern/_) bei der Registrierung.
4. **Statistik:** gespielt, gewonnen, Siegquote je Schwierigkeit; längste und aktuelle Siegesserie.
5. **Client meldet Ergebnisse** (fälschbar nur für die eigene Statistik), RLS schützt fremde Daten;
   als ADR festhalten. Ab 3c schreibt der Server Multiplayer-Ergebnisse.
6. **Account-Verwaltung:** Abmelden, Passwort zurücksetzen, Account inkl. Daten löschen (abgesicherte
   DB-Funktion).
7. **Datenschutz:** Supabase-Region Frankfurt, Hinweis bei Registrierung, nur E-Mail, Anzeigename,
   Zähler.
8. **Konfiguration** über `.env.local` (nicht im Git), nur öffentlicher Schlüssel im Frontend; ohne
   Konfiguration läuft das Spiel als Gast.
9. **DB-Setup** als SQL-Datei in `project-tres/supabase/` + Anleitung, Ausführung im SQL-Editor.
10. **Tests** gegen eine In-Memory-Variante hinter einer Schnittstelle; Handprüfung per Checkliste.
11. **Oberfläche:** Button „Anmelden“ (Startbildschirm + Header) → Dialog Anmelden/Registrieren;
    angemeldet zeigt er den Anzeigenamen und öffnet „Mein Konto“ (Statistik, Abmelden, Löschen).
12. **Statistik-Anzeige:** Tabelle je Schwierigkeit + Gesamt, darunter aktuelle und längste Serie.
13. **Gast-Runden** zählen nicht nachträglich.
14. **Abbruch** einer begonnenen Runde (≥ 1 eigener Zug) zählt als Niederlage.
15. **Speicherfehler:** kurzer Hinweis, keine Nachsende-Warteschlange.
16. **Passwort** mindestens 8 Zeichen (Supabase + Formular).
17. **Passwort vergessen** per E-Mail-Link zurück ins Spiel → Dialog „Neues Passwort festlegen“.
18. **Anzeigename** in 3b nicht änderbar.
19. **Nach der Registrierung:** mit aktiver E-Mail-Bestätigung Hinweis „Bitte bestätige deine
    E-Mail-Adresse“, sonst direkt angemeldet; das Spiel erkennt das an der Supabase-Antwort.

## Frontier / Nächste Runde

**Leer.** Epic 3b ist ausdiskutiert und kann mit `/implement-spec Epic 3b` umgesetzt werden.
Technische Details (Datenmodell, Berechnung der Serien, Struktur der Supabase-Anbindung) entscheidet
der Agent während der Umsetzung und hält sie als ADR fest.

Gestellte Fragen (Runde 3):

### Q18 – Anzeigename ändern
- **Empfehlung:** In 3b nicht änderbar (nur bei Registrierung). Ändern kommt erst, wenn es gebraucht
  wird (YAGNI).
- **Antwort:** Ja (Empfehlung übernommen).

### Q19 – Hinweis nach der Registrierung
- **Empfehlung:** Ist die E-Mail-Bestätigung aktiv, zeigt das Spiel nach der Registrierung „Bitte
  bestätige deine E-Mail-Adresse“, und der Login geht erst danach. Ist sie (zum Entwickeln) aus, ist
  man direkt angemeldet. Das Spiel erkennt beides automatisch an der Antwort von Supabase.
- **Antwort:** Ja (Empfehlung übernommen).

Runde 2:

### Q11 – Oberfläche für Login & Konto
- **Empfehlung:** Button „Anmelden“ auf Startbildschirm und im Header öffnet einen Dialog mit
  „Anmelden“ / „Registrieren“. Angemeldet zeigt der Button den Anzeigenamen und öffnet „Mein Konto“
  (Statistik, Abmelden, Account löschen).
- **Antwort:** Ja (Empfehlung übernommen).

### Q12 – Darstellung der Statistik
- **Empfehlung:** Im Dialog „Mein Konto“: Tabelle je Schwierigkeit (gespielt, gewonnen, Quote) plus
  Gesamtzeile, darunter aktuelle und längste Siegesserie.
- **Antwort:** Ja (Empfehlung übernommen).

### Q13 – Gast-Runden vor dem Login
- **Empfehlung:** Zählen nicht nachträglich. Nur Runden, die angemeldet gespielt werden, landen in der
  Statistik.
- **Antwort:** Ja (Empfehlung übernommen).

### Q14 – Abgebrochene Runden
- **Empfehlung:** Wer eine begonnene Runde (mindestens ein eigener Zug) über „Zum Startbildschirm“
  verlässt, bekommt sie als Niederlage gewertet. So kann man Serien nicht durch Abbrechen schützen.
  Vor dem ersten Zug zählt der Abbruch nicht.
- **Antwort:** Ja (Empfehlung übernommen).

### Q15 – Fehler beim Speichern
- **Empfehlung:** Ein kurzer Hinweis „Statistik konnte nicht gespeichert werden“, das Spiel läuft
  weiter. Keine Warteschlange für späteres Nachsenden.
- **Antwort:** Ja (Empfehlung übernommen).

### Q16 – Passwort-Regeln
- **Empfehlung:** Mindestens 8 Zeichen, eingestellt in Supabase und zusätzlich im Formular geprüft.
- **Antwort:** Ja (Empfehlung übernommen).

### Q17 – Passwort-Zurücksetzen
- **Empfehlung:** „Passwort vergessen?“ schickt einen Link per E-Mail. Der Link führt zurück ins Spiel
  und öffnet dort den Dialog „Neues Passwort festlegen“. Funktioniert zuverlässig erst mit eigenem SMTP.
- **Antwort:** Ja (Empfehlung übernommen).

## Änderungsprotokoll

| Spec | Inhalt | Status |
| --- | --- | --- |
| Spec 1 | Stack, Regel-Lücken, UX-Grundlagen | Antworten eingearbeitet |
| Spec 2 | React-Anbindung, Tests, Styling, Build | Antworten eingearbeitet; Frontier leer |
| Spec 3 | „Tres!“-Ruf ohne Zeitdruck | Antworten eingearbeitet; Frontier leer |
| Spec 4 | Epic 3a: Bot-Schwierigkeit & Sound | Antworten eingearbeitet; Frontier leer |
| Spec 5 | Epic 3b: Accounts & Statistik | Antworten eingearbeitet; Frontier leer |
