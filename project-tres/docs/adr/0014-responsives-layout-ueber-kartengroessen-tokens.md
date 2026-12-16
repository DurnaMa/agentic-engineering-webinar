# 0014 - Responsives Layout über Kartengrößen-Tokens statt eigenem Mobil-Layout

## Status
Akzeptiert

## Kontext
Auf Handys passte der Spieltisch nicht auf den Bildschirm: Im Hochformat lag die Hand unterhalb
des sichtbaren Bereichs, im Querformat fehlte sie ganz. Dadurch waren die Kartenflüge (Epic 4)
nur halb zu sehen. Spec 10 legt Option A fest: Das bestehende Layout wird mit CSS responsiv
gemacht, statt ein zweites Layout in React zu pflegen. Offen war, wie die Karten mitwachsen und
wie die Flug-Ebene die neue Kartengröße erfährt.

Optionen:
1. Feste Kartengrößen je Breakpoint (mehrere Media Queries mit festen rem-Werten).
2. Eine Kartenhöhe als CSS-Variable, die mit `clamp()` der Bildschirmhöhe (`dvh`) folgt. Alle
   anderen Maße (Breite, große Ablagekarte, Schriftgrößen auf der Karte) leiten sich davon ab.
3. Die Kartengröße in React per `ResizeObserver` berechnen.

## Entscheidung
Option 2. `--card-height` folgt der Bildschirmhöhe: `clamp(3.5rem, 12dvh, 6rem)`, im niedrigen
Querformat `19dvh`. Die Variable ist per `@property` als `<length>` registriert. Dadurch liefert
`getComputedStyle` den fertigen Pixelwert, und die Flug-Ebene startet und landet Karten in genau
der Größe, die gerade zu sehen ist. Der Startwert ist in px angegeben, weil `@property` keine
Werte erlaubt, die von der Schriftgröße abhängen.

Dazu kommen:
- Der Tisch ist ein CSS-Grid mit benannten Bereichen. Im niedrigen Querformat stehen Gegner und
  Status links, der Tisch rechts.
- Die Hand scrollt nie. Karten überlappen so weit wie nötig, und von jeder bleibt mindestens
  1,5rem sichtbar. Auf schmalen Handys im Hochformat teilt sich eine Hand mit mehr als 8 Karten
  gleichmäßig auf zwei Reihen auf. Nur die Zahl der Karten kommt dafür aus React (`--hand-gaps`,
  `--hand-narrow-gaps`), die Rechnung macht das Stylesheet.
- Die Breakpoints liegen zentral in `src/styles/_mixins.scss`.

## Konsequenzen
- Es gibt ein einziges Layout. Neue Elemente am Tisch müssen nur einem Grid-Bereich zugeordnet
  werden.
- Kartenflüge passen sich automatisch an jede Bildschirmgröße an, weil Start und Ziel weiterhin
  live gemessen werden.
- Die Werte (`12dvh`, `19dvh`, Faktor 1,35 im Querformat) sind auf die sechs Testgeräte aus
  Spec 10 abgestimmt. Neue Elemente am Tisch können dort wieder zum Scrollen führen und müssen
  auf diesen Größen nachgeprüft werden.
- Sehr kleine Bildschirme (unter etwa 320 px Höhe im Querformat) bleiben eng. Die Karten werden
  nicht kleiner als 3,5rem.
- `@property` braucht aktuelle Browser. In älteren Browsern greift die Flug-Ebene auf die alte
  feste Größe (6rem) zurück, und die Flüge skalieren beim Landen leicht.
