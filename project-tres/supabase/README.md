# Supabase einrichten (Epic 3b – Accounts & Statistik)

Ohne diese Einrichtung läuft tres einfach als Gast-Spiel weiter – der Button „Anmelden“ erscheint
erst, wenn die Verbindung zu Supabase konfiguriert ist.

## 1. Projekt anlegen

1. Auf <https://supabase.com/dashboard> ein neues Projekt erstellen.
2. **Region: „Central EU (Frankfurt)“** wählen (Datenschutz, siehe Spec 5).
3. Ein starkes Datenbank-Passwort vergeben und im Passwort-Manager speichern (wird für tres nicht
   gebraucht).

## 2. Datenbank-Schema einspielen

1. Im Dashboard **SQL Editor → New query** öffnen.
2. Den kompletten Inhalt von [`001_accounts_and_stats.sql`](./001_accounts_and_stats.sql)
   einfügen und **Run** klicken. Es sollte „Success. No rows returned“ erscheinen.
3. Unter **Table Editor** sind jetzt `profiles` und `player_stats` zu sehen, beide mit dem Hinweis
   „RLS enabled“.

Die Datei ist für ein frisches Projekt gedacht; ein zweites Ausführen bricht ab, weil die Tabellen
schon existieren.

## 3. Authentifizierung einstellen

Unter **Authentication**:

- **Sign In / Providers → Email:** aktiviert lassen.
  - **Minimum password length: 8** eintragen.
  - **Confirm email:** Für das Entwickeln *vorübergehend* ausschalten, solange kein eigenes SMTP
    eingerichtet ist (der eingebaute Versand schafft nur ca. 2 E-Mails/Stunde). Vor dem echten
    Betrieb wieder einschalten.
- **URL Configuration:**
  - **Site URL:** die Adresse, unter der tres läuft, z. B. `https://tres.deine-domain.de/`.
  - **Redirect URLs:** zusätzlich `http://localhost:5173/` (Entwicklung) und
    `http://localhost:4173/` (Vorschau) eintragen. Dorthin führen die Links aus Bestätigungs- und
    Passwort-Mails.

### Eigenes SMTP (später, vor dem echten Betrieb)

**Authentication → Emails → SMTP Settings**: Zugangsdaten deines Mail-Anbieters für eine Adresse
deiner Domain eintragen (z. B. `tres@deine-domain.de`). Danach „Confirm email“ wieder einschalten.
Das Limit liegt dann standardmäßig bei 30 E-Mails pro Stunde und ist unter **Rate Limits**
einstellbar.

## 4. Schlüssel ins Frontend eintragen

1. **Project Settings → API Keys** öffnen.
2. `project-tres/.env.example` nach `project-tres/.env.local` kopieren (diese Datei ist per
   `.gitignore` ausgeschlossen und kommt **nie** ins Git).
3. Eintragen:
   - `VITE_SUPABASE_URL` = Project URL (`https://<id>.supabase.co`)
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = der **Publishable key** (`sb_publishable_…`) bzw. bei älteren
     Projekten der **anon public** Key.
4. **Niemals** den `service_role`- bzw. `secret`-Key verwenden – der umgeht alle Zugriffsregeln.
5. `npm run dev` neu starten (Vite liest `.env.local` nur beim Start).

Der Publishable Key darf öffentlich im Browser stehen: Was er darf, regeln die RLS-Policies und
Funktionsrechte aus Schritt 2.

## 5. Handprüfung (Checkliste)

- [ ] Startbildschirm zeigt „👤 Anmelden“.
- [ ] Registrieren mit neuem Anzeigenamen → (bei abgeschalteter Bestätigung) direkt angemeldet, der
      Button zeigt den Namen. In **Authentication → Users** steht der neue User, in `profiles` die
      Zeile mit dem Anzeigenamen.
- [ ] Zweite Registrierung mit gleichem Anzeigenamen (andere Groß-/Kleinschreibung) → „Dieser
      Anzeigename ist schon vergeben.“
- [ ] Eine Runde auf „Schwer“ spielen → „Mein Konto“ zeigt sie in der Zeile „Schwer“.
- [ ] Runde nach dem ersten eigenen Zug über „Zum Startbildschirm“ verlassen → zählt als Niederlage,
      aktuelle Serie ist 0.
- [ ] Abmelden und mit falschem Passwort anmelden → „E-Mail oder Passwort ist falsch.“
- [ ] (Mit SMTP) „Passwort vergessen?“ → Mail kommt an, Link öffnet tres mit „Neues Passwort
      festlegen“.
- [ ] (Mit Bestätigung an) Registrieren → Hinweis „Bitte bestätige deine E-Mail-Adresse“, Anmelden
      erst nach Klick auf den Link möglich.
- [ ] „Account löschen“ → User verschwindet aus **Authentication → Users**, `profiles` und
      `player_stats` haben keine Zeilen mehr dafür.
- [ ] Sicherheitsprobe im SQL Editor (als Rolle `authenticated` geht das nur über die API): Ein
      direkter `insert`/`update` aus dem Browser auf `player_stats` schlägt fehl – nur die Funktion
      `record_game_result` schreibt.

## Hinweis zum Free-Plan

Kostenlose Projekte werden nach etwa einer Woche ohne Aktivität pausiert und lassen sich im
Dashboard wieder starten. Solange es pausiert ist, meldet tres beim Speichern „Statistik konnte
nicht gespeichert werden.“ – das Spiel selbst läuft weiter.
