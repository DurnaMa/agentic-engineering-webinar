# 0003 - Profil-Datenmodell und Migration des Speicherformats

## Status

Akzeptiert

## Kontext

Epic 3 (Spec 5) führt lokale Profile ein. Bisher lag genau ein Zustand unter
`advent-calendar-state-v1` im `localStorage`, der Fortschritt (gelöste Türchen,
Grid-Seed, Saison, Saison-Dialog) und Geräte-Einstellungen (Sound, Intro)
mischte. Die Saison läuft bereits, echte Nutzer haben also gespeicherten
Fortschritt, der laut Spec 5 verlustfrei übernommen werden muss.

Optionen:

1. Pro Profil einen eigenen `localStorage`-Schlüssel plus einen Index-Schlüssel.
2. Ein einziger, versionierter Schlüssel mit allen Profilen und den
   Geräte-Einstellungen.
3. Den v1-Schlüssel um ein Profil-Array erweitern und weiterverwenden.

## Entscheidung

Option 2: ein neuer Schlüssel `advent-calendar-state-v2` mit dem Format

```json
{
  "version": 2,
  "device": { "soundEnabled": false, "introSeen": true },
  "activeProfileId": "…",
  "profiles": [
    {
      "id": "…",
      "name": null,
      "avatar": "🦌",
      "season": 2026,
      "solvedDays": [1, 2],
      "gridSeed": 123,
      "seasonPromptDismissedYear": null
    }
  ]
}
```

- Ein Profil enthält seinen eigenen Fortschritt; die bestehenden
  Fortschrittsfunktionen (`solveDay`, Datumslogik, Saison-Reset) arbeiten
  unverändert auf dem Profilobjekt.
- `activeProfileId` ist zugleich das „zuletzt genutzte Profil“.
- `name: null` kennzeichnet das unsichtbare Standardprofil (Profile optional).
- Alle Modell-Operationen sind reine Funktionen in `js/logic/profiles.js`
  und werden mit Vitest getestet; `js/storage.js` macht nur noch Ein-/Ausgabe.
- Migration beim Laden: Fehlt v2, wird v1 gelesen und in ein v2-Objekt mit
  einem namenlosen Standardprofil überführt. v1 wird erst entfernt, nachdem v2
  geschrieben und erfolgreich zurückgelesen wurde. Schlägt das Speichern fehl,
  bleibt v1 unverändert und die Migration wird beim nächsten Laden wiederholt.

## Konsequenzen

- Ein Schreibvorgang speichert immer den gesamten Zustand atomar; es gibt keine
  inkonsistenten Zwischenstände zwischen mehreren Schlüsseln.
- Bei höchstens 6 Profilen à 24 Türchen bleibt der Zustand winzig, das
  Neu-Schreiben des ganzen Objekts kostet nichts.
- Ein Rückweg auf eine ältere App-Version würde den v2-Schlüssel ignorieren;
  das ist akzeptiert, da nur eine Version ausgeliefert wird.
- Weil jeder Schreibvorgang den ganzen Zustand schreibt, liest das Spiel vor
  jeder Änderung den gespeicherten Stand neu ein und reagiert auf das
  `storage`-Event. So überschreibt ein veralteter zweiter Tab keine Profile,
  die in einem anderen Tab angelegt wurden. Das aktive Profil bleibt pro Tab
  erhalten.
- Zukünftige Formatänderungen folgen demselben Muster (neuer Schlüssel,
  Migration, altes Format erst nach erfolgreichem Schreiben entfernen).
