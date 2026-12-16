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

- [x] Startbildschirm zeigt „👤 Anmelden“.
- [x] Registrieren mit neuem Anzeigenamen → (bei abgeschalteter Bestätigung) direkt angemeldet, der
      Button zeigt den Namen. In **Authentication → Users** steht der neue User, in `profiles` die
      Zeile mit dem Anzeigenamen.
- [x] Zweite Registrierung mit gleichem Anzeigenamen (andere Groß-/Kleinschreibung) → „Dieser
      Anzeigename ist schon vergeben.“
- [x] Eine Runde auf „Schwer“ spielen → „Mein Konto“ zeigt sie in der Zeile „Schwer“.
- [ ] Runde nach dem ersten eigenen Zug über „Zum Startbildschirm“ verlassen → zählt als Niederlage,
      aktuelle Serie ist 0.
- [x] Abmelden und mit falschem Passwort anmelden → „E-Mail oder Passwort ist falsch.“
- [x] (Mit SMTP) „Passwort vergessen?“ → Mail kommt an, Link öffnet tres mit „Neues Passwort
      festlegen“.
- [x] (Mit Bestätigung an) Registrieren → Hinweis „Bitte bestätige deine E-Mail-Adresse“, Anmelden
      erst nach Klick auf den Link möglich.
- [x] „Account löschen“ → User verschwindet aus **Authentication → Users**, `profiles` und
      `player_stats` haben keine Zeilen mehr dafür.
- [ ] Sicherheitsprobe (siehe Abschnitt 6): Direktes Schreiben in die Tabellen wird abgelehnt.

## 6. Sicherheitsprobe im SQL Editor

Damit prüfst du, dass ein angemeldeter Nutzer die Zähler **nicht** direkt ändern kann, sondern nur
über `record_game_result`. Du brauchst dafür keinen eigenen Server.

1. Unter **Authentication → Users** die **User UID** deines Test-Accounts kopieren.
2. Im **SQL Editor** eine neue Query mit folgendem Inhalt öffnen, `DEINE-USER-ID` an beiden Stellen
   ersetzen und **Run** klicken:

```sql
begin;
-- So tun, als käme die Anfrage vom Browser eines angemeldeten Nutzers:
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"DEINE-USER-ID","role":"authenticated"}', true);

-- Schummelversuch: 99 Siege direkt eintragen
insert into public.player_stats (user_id, difficulty, played, won)
values ('DEINE-USER-ID', 'easy', 99, 99);
rollback;
```

**Erwartet:** Fehler `permission denied for table player_stats`. Dann ist alles richtig abgesichert.
Das `rollback` sorgt dafür, dass in keinem Fall etwas gespeichert bleibt.

3. Gegenprobe, dass der erlaubte Weg funktioniert (wird ebenfalls zurückgerollt):

```sql
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"DEINE-USER-ID","role":"authenticated"}', true);
select public.record_game_result('easy', true);
select difficulty, played, won from public.player_stats;
rollback;
```

**Erwartet:** Die Zeile `easy` zeigt eine gespielte und gewonnene Runde mehr; nach dem `rollback`
ist sie wieder verschwunden.

## Hinweis zum Free-Plan

Kostenlose Projekte werden nach etwa einer Woche ohne Aktivität pausiert und lassen sich im
Dashboard wieder starten. Solange es pausiert ist, meldet tres beim Speichern „Statistik konnte
nicht gespeichert werden.“ – das Spiel selbst läuft weiter.

## 5. E-Mail-Vorlagen (deutsch, im tres-Design)

Im Ordner [`email-templates/`](./email-templates/) liegen fertige HTML-Vorlagen. Unter
**Authentication → Emails → Templates** jeweils Betreff und Inhalt ersetzen:

| Vorlage im Dashboard | Betreff | Datei |
| --- | --- | --- |
| **Confirm signup** | `Bestätige deine E-Mail-Adresse für tres` | [`confirm-signup.html`](./email-templates/confirm-signup.html) |
| **Reset password** | `Neues Passwort für tres` | [`reset-password.html`](./email-templates/reset-password.html) |

Den kompletten Dateiinhalt in das Feld **Message body** kopieren und **Save** klicken. Die
Platzhalter wie `{{ .ConfirmationURL }}` füllt Supabase beim Versand selbst aus – nicht ändern.
Die Vorlagen nutzen nur Inline-Styles und keine externen Bilder, damit sie in Gmail, Outlook und
auf dem Handy gleich aussehen.

Der Absendername („Supabase Auth“) lässt sich nur mit eigenem SMTP ändern (siehe oben).
