# 0002 - Barriereärmere Merkspiel-Variante

## Status

Akzeptiert

## Kontext

Das Merkspiel (`speedclick`) verlangt, sich eine kurze Reihenfolge einzuprägen
und sie innerhalb eines Zeitlimits nachzuklicken. Das ist für Kinder, ältere
Menschen und Personen mit motorischen Einschränkungen deutlich schwerer als für
andere. Die Spec verlangt eine faire Zeit und, wenn möglich, eine zugänglichere
Alternative.

## Entscheidung

- Die Zielsequenz wird deterministisch aus dem Tag abgeleitet und bleibt über
  Versuche und Reloads gleich.
- Die Sequenz wird drei Sekunden lang angezeigt; danach startet die Eingabe.
- Pro Versuch laufen 20 Sekunden. Es gibt unbegrenzte Versuche; nach einem
  Fehler oder Timeout wird die Sequenz erneut gezeigt.
- Ein „Reihenfolge nochmal ansehen“-Button erlaubt das erneute Anzeigen während
  der Eingabe.
- Die „Erleichterte Variante“ hält die Sequenz während der Eingabe sichtbar und
  deaktiviert das Zeitlimit. Sie wird vor dem Start bewusst gewählt.
- Die Symbole sind normale Buttons und damit per Tastatur bedienbar.
- `prefers-reduced-motion` deaktiviert die Einblend- und Finale-Animationen.

## Konsequenzen

- Das Merkspiel bleibt für die Zielgruppe spielbar, ist aber in der
  erleichterten Variante eher eine Zuordnungs- als eine Merkaufgabe. Das ist für
  einen Familien-Adventskalender ein bewusster Kompromiss.
- Die 20-Sekunden-Grenze gilt nur pro Versuch, nicht für das gesamte Türchen.
- Die deterministische Sequenz macht das Verhalten reproduzierbar und die
  Sequenzlogik ohne DOM testbar.
- Der zusätzliche Button und die Checkbox vergrößern die Aufgabenansicht, halten
  die Bedienung aber auch auf schmalen Bildschirmen überschaubar.
