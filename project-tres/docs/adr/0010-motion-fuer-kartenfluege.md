# 0010 - Motion für Kartenflüge, Flug-Ebene statt `layoutId`

## Status
Akzeptiert

## Kontext
Kartenbewegungen (legen, ziehen, austeilen) sollen sichtbar werden (Spec 7–9). Zur Wahl standen eine
eigene Flug-Ebene mit der Web Animations API (empfohlen) und die Bibliothek Motion. Die
Teilnehmerin / der Teilnehmer hat sich bewusst für Motion entschieden: Man muss nicht alles selbst
erfinden.

Motion bietet `layoutId`: Ein Element fliegt automatisch von der alten zur neuen Stelle, wenn ein
anderes Element mit derselben `layoutId` verschwindet. Bei tres gibt es den Startpunkt aber oft gar
nicht als eigenes Element: Gegnerkarten und der Ziehstapel werden nur als Rückseite bzw. als Zahl
angezeigt.

## Entscheidung
- Motion (`motion/react`) übernimmt die eigentliche Bewegung: Position, Größe und das Umdrehen
  einer Karte (`motion.div` mit `initial`/`animate`, Keyframes mit `times`)
- Statt `layoutId` gibt es eine Flug-Ebene über dem Tisch. Welche Karte von wo nach wo fliegt,
  berechnet eine reine Funktion aus `state.events` (`src/pacing/flights.ts`). Start- und Zielpunkt
  werden über `data-*`-Anker im DOM gemessen
- `MotionConfig reducedMotion="user"` umschließt die App. Zusätzlich schaltet `useReducedMotion` die
  Flüge ganz ab
- Der Ablauf (Warteschlange, Sperre, Bot-Bedenkzeit) läuft über eine aus den Flügen berechnete
  Gesamtdauer, nicht über Callbacks von Motion

## Konsequenzen
- Eine neue Abhängigkeit, das Haupt-Bundle wächst um etwa 39 kB (gzip)
- Die Flugplanung ist ohne Browser testbar und kann in Epic 4b vom Server wiederverwendet werden,
  um die Animationsdauer zu berechnen
- Ändert sich die Fenstergröße während eines Flugs oder wird die Hand mobil gescrollt, kann eine
  Karte kurz an einer leicht falschen Stelle starten. Das ist ein Schönheitsfehler, der Spielstand
  ist davon nie betroffen
- Die Projekt-Faustregel „dezente Transitions statt Animationsbibliotheken“ wird für dieses Feature
  bewusst aufgehoben
