# 0007 - Mehrspieler-Statistik schreibt der Server mit geheimem Schlüssel

## Status
Akzeptiert

## Kontext
Im Einzelspiel meldet der Browser Ergebnisse selbst (ADR 0004). Im Mehrspieler kennt der Server
das Ergebnis verlässlich. Er braucht dafür Schreibrechte in Supabase, die kein Browser haben darf.

## Entscheidung
- Neue Funktion `record_multiplayer_result(p_user_id, p_won)`, `security definer`, ausführbar
  **nur** von `service_role`. Der Spielserver ruft sie mit dem geheimen Schlüssel aus seiner
  `.env` auf; der Schlüssel kommt nie ins Git oder Frontend.
- Mehrspieler-Runden landen in der Kategorie `multiplayer` (eigene Zeile „Mehrspieler“); die
  Siegesserie zählt über alle Runden.
- Logins prüft der Server mit `auth.getUser(token)` bei Supabase und lädt den Anzeigenamen.

## Konsequenzen
- Mehrspieler-Ergebnisse sind nicht vom Browser fälschbar.
- Der geheime Schlüssel ist ein hoher Wert: Server-Härtung (Epic 3c-2) ist Pflicht.
- Fällt Supabase aus, gehen Ergebnisse verloren (nur Log-Eintrag); das Spiel läuft weiter.
