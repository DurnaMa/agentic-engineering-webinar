# 0001 - Datumsfreischaltung und Saisonmodell

## Status

Akzeptiert

## Kontext

Der Kalender soll im Advent nach Datum freischalten, verpasste Tage nachholbar
machen und nach dem 24. Dezember dauerhaft offen bleiben. Gleichzeitig soll im
neuen Jahr eine frische Saison startbar sein, ohne den alten Fortschritt
ungefragt zu löschen. Der Plan ließ offen, wie der Übergang zwischen den Jahren
und der Zeitraum vor dem 1. Dezember behandelt werden.

## Entscheidung

- Die gespeicherte `season` ist das Jahr, in dem die aktuelle Saison gestartet
  wurde.
- Im Dezember des aktuellen Saisonjahres sind die Türchen bis zum heutigen Tag
  frei; ab dem 25. Dezember sind alle frei.
- Vor dem 1. Dezember ist die aktuelle Saison verriegelt und zeigt den Hinweis
  „Der Kalender startet am 1. Dezember.“
- Eine ältere Saison bleibt dauerhaft offen, bis eine neue Saison gestartet
  oder der Fortschritt manuell zurückgesetzt wird.
- Eine Saison in der Zukunft ist verriegelt.
- `?dev=1` ignoriert die Datumsprüfung vollständig.
- Beim ersten Start mit einer älteren Saison erscheint der Dialog „Neue
  Adventssaison starten?“. Wird er abgelehnt oder geschlossen, merkt sich
  `seasonPromptDismissedYear` das aktuelle Jahr, damit der Dialog nicht bei
  jedem Reload erscheint. Im Folgejahr kann er erneut erscheinen.
- Ein manueller Reset setzt die Saison auf das aktuelle Jahr und löscht den
  Fortschritt.

## Konsequenzen

- Ein neuer Nutzer im Januar sieht den Kalender verriegelt, bis der Dezember
  beginnt. Das entspricht einem echten Adventskalender.
- Wird eine neue Saison gestartet, wird der Fortschritt bewusst zurückgesetzt.
  Der alte Kalender ist dann nicht mehr sichtbar.
- Wird der Dialog abgelehnt, bleibt der alte Kalender vollständig spielbar;
  die Entscheidung lässt sich über den manuellen Reset revidieren.
- Das Storage-Schema erhält das zusätzliche Feld
  `seasonPromptDismissedYear`. Bestehende Zustände werden beim Laden defensiv
  normalisiert, ältere Daten ohne das Feld bleiben gültig.
- Die Datumslogik bleibt als reine Funktion testbar; die UI entscheidet nur,
  wann der Saison-Dialog gezeigt wird.
