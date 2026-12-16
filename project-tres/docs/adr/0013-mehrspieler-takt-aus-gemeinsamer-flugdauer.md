# 0013 - Mehrspieler-Takt aus gemeinsamer Flugdauer und Warteschlange im Browser

## Status
Akzeptiert

## Kontext
Im Mehrspieler-Modus bestimmt der Server das Tempo. Bisher zog er Bots nach fester 1 s und
startete die 60 s Zugzeit sofort. Mit den Kartenflügen aus Epic 4a wären Bots schneller als die
Animationen gewesen, und Spieler:innen hätten Zugzeit verloren, während ihre Strafkarten noch
fliegen (Spec 8 Q11, Spec 9 Q14).

## Entscheidung
- `calculateTransitionDurationMs(state)` in `src/pacing/flights.ts` berechnet aus den Ereignissen
  eines Zugs, wie lange die Flüge dauern. Sie nutzt dieselbe Planung wie der Browser und ist für
  jeden Sitzplatz gleich
- Der Server wartet diese Dauer ab und startet erst dann die Bot-Bedenkzeit (`botThinkTimeMs`, wie
  im Bot-Modus) bzw. die 60 s Zugzeit. Die Zugzeit-Anzeige zeigt dabei höchstens 60 s
- Der Browser zeigt Spielstände über eine kleine Warteschlange nacheinander an
  (`src/pacing/stateQueue.ts`). Der nächste Stand kommt erst, wenn alle Karten des aktuellen
  gelandet sind. Liegen mehr als 3 Stände in der Schlange, werden ältere übersprungen
- Wer mitten in einer Runde neu lädt, sieht den aktuellen Stand sofort, ohne Flüge. Ausgeteilt wird
  animiert nur, wenn man die Runde vom Warteraum aus beginnt

## Konsequenzen
- Browser und Server rechnen mit denselben Zahlen; ändert man das Tempo in `pacing.ts`, gilt es
  überall (nach neuem Server-Deployment)
- Server und Browser müssen dieselbe Version haben, sonst passen Zugzeit und Animation nicht genau
  zusammen
- Kommt man mit der Anzeige weit zurück (z. B. kurzer Verbindungsabbruch), fehlen beim Aufholen
  einzelne Flüge. Der Spielstand selbst ist immer korrekt
