# 0012 - Kartenflüge unabhängig von „Bewegung reduzieren“

## Status
Akzeptiert. Ersetzt den Beschluss Q8 aus Spec 7 und Kriterium 8 aus Spec 9 (Q13) sowie den
`MotionConfig`-Teil von ADR 0010

## Kontext
Ursprünglich sollten die Kartenflüge entfallen, wenn im Betriebssystem „Bewegung reduzieren“ an
ist. Unter Windows ist diese Einstellung oft aktiv, ohne dass man es weiß („Animationseffekte“ aus).
Die Flüge waren dann für viele unsichtbar. Die Teilnehmerin / der Teilnehmer hat entschieden:
Niemand soll dafür eine Einstellung ändern müssen.

## Entscheidung
Die Kartenflüge laufen immer. `useReducedMotion` und `MotionConfig reducedMotion="user"` sind
entfernt. Die übrigen kleinen CSS-Übergänge (Hover, Rahmen) richten sich weiter nach der
Systemeinstellung.

## Konsequenzen
- Alle sehen, wer welche Karte legt und zieht. Das ist das eigentliche Ziel des Epics
- Menschen, die empfindlich auf Bewegung reagieren, können die Flüge nicht mehr abschalten. Die
  Flüge sind kurz (450 ms), es gibt keine Dauer- oder Parallax-Bewegung. Ein eigener Schalter im
  Spiel wäre bei Bedarf eine spätere Erweiterung
