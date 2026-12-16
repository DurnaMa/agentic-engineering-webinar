# Spec 8 – tres Epic 4: Menschliches Bot-Tempo, Zugzeit, Zuschnitt

## Meta

- **Nummer:** 8
- **Erstellt:** 2026-12-16
- **Status:** Antworten eingearbeitet (Runde 2), weiter in Spec 9
- **Quelle:** `spec7.md` (Ausgangslage der Teilnehmerin / des Teilnehmers steht dort)

## Ausgangslage

Die Beschlüsse aus Spec 7 gelten: Motion, Warteschlange, gemeinsame Zeit-Konstante, Eingabesperre,
Kartenseiten, Austeilen und reduzierte Bewegung sind entschieden. Q3 ist abgelehnt, weil 1,5 s pro
Bot-Zug zu schnell sind und der Bot wie ein Mensch wirken soll.

## Design-Tree dieser Runde

| # | Frage | Empfehlung | Antwort |
| --- | --- | --- | --- |
| Q9 | Bedenkzeit der Bots | Zufällig zwischen 2 und 4 s pro Zug, dazu ca. 450 ms Flug | Ja |
| Q10 | Situationsabhängig | Leicht verlängert, wenn der Bot mehrere passende Karten hat; kürzer bei nur einer Option (ziehen müssen) | Ja |
| Q11 | Zugzeit im Mehrspieler-Modus | Der Server startet die 60 s erst, wenn die Animationen dieses Übergangs abgelaufen sind (gemeinsame Funktion berechnet die Dauer aus `events`) | Ja |
| Q12 | Zuschnitt | Zwei Teil-Epics nacheinander: 4a Bot-Modus (Animationen, Tempo), 4b Mehrspieler (Warteschlange, Server-Takt, Zugzeit) | Ja |

## Beschlüsse

- Bot-Bedenkzeit zufällig 2–4 s pro Zug, dazu ca. 450 ms Flug (Q9)
- Bedenkzeit je nach Lage: 1–2 s, wenn keine Wahl besteht (ziehen müssen), etwas länger bei vielen
  passenden Karten (Q10)
- Im Mehrspieler-Modus startet der Server die 60 s Zugzeit erst nach den Animationen des Übergangs.
  Browser und Server nutzen dafür dieselbe Funktion, die die Dauer aus `events` berechnet (Q11)
- Zwei Teil-Epics nacheinander: 4a Bot-Modus, 4b Mehrspieler (Q12)

## Frontier / Nächste Runde

Siehe Spec 9: Akzeptanzkriterien je Teil-Epic.

## Änderungsprotokoll

| Spec | Inhalt | Status |
| --- | --- | --- |
| Spec 1 | Stack, Regel-Lücken, UX-Grundlagen | Antworten eingearbeitet |
| Spec 2 | React-Anbindung, Tests, Styling, Build | Antworten eingearbeitet; Frontier leer |
| Spec 3 | „Tres!“-Ruf ohne Zeitdruck | Antworten eingearbeitet; Frontier leer |
| Spec 4 | Epic 3a: Bot-Schwierigkeit & Sound | Antworten eingearbeitet; Frontier leer |
| Spec 5 | Epic 3b: Accounts & Statistik | Antworten eingearbeitet; Frontier leer |
| Spec 6 | Epic 3c: Multiplayer | Antworten eingearbeitet; Frontier leer |
| Spec 7 | Epic 4: Sichtbare Kartenbewegungen – Grundsatzentscheidungen | Antworten eingearbeitet |
| Spec 8 | Epic 4: Bot-Tempo, Zugzeit, Zuschnitt | Antworten eingearbeitet |
