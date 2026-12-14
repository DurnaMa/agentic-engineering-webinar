# 0003 - Supabase-Datenmodell: Lesen per RLS, Schreiben nur über Funktionen

## Status
Akzeptiert

## Kontext
Epic 3b (Spec 5) bringt Accounts und Statistik über Supabase. Der Browser spricht direkt mit
Supabase, einen eigenen Server gibt es noch nicht. Optionen für die Statistik:
1. Jede Runde als eigene Zeile speichern und Statistik/Serien beim Lesen berechnen.
2. Zähler-Tabellen, die der Browser per `insert`/`update` direkt ändert.
3. Zähler-Tabellen, die nur über abgesicherte Datenbankfunktionen (`security definer`) geändert werden.

## Entscheidung
Option 3:
- `profiles` (Anzeigename, aktuelle/längste Serie) und `player_stats` (gespielt/gewonnen je
  Schwierigkeit). RLS erlaubt nur das **Lesen der eigenen** Zeilen; es gibt keine Insert-, Update-
  oder Delete-Policies.
- Geschrieben wird ausschließlich über `record_game_result(difficulty, won)`. Die Funktion prüft die
  Eingaben und erhöht die Zähler atomar. `delete_my_account()` löscht das eigene Konto, die Daten
  verschwinden per `on delete cascade`.
- Das Profil legt ein Trigger beim Anlegen des Users an (Anzeigename aus den Registrierungsdaten).
- Alle `security definer`-Funktionen setzen `search_path = ''`, und die Ausführungsrechte sind auf
  `authenticated` beschränkt.

## Konsequenzen
- Der Browser kann Zähler nicht beliebig setzen (z. B. „1000 Siege“), sondern nur einzelne Runden
  melden. Die Daten bleiben konsistent (`won <= played`, Serien passen).
- Die Statistik bleibt klein (wenige Zeilen pro Nutzer) und schnell lesbar.
- Ein Partieverlauf ist nicht vorhanden; ein späterer Verlauf bräuchte eine neue Tabelle.
- Schema-Änderungen laufen über SQL-Dateien in `project-tres/supabase/`.
