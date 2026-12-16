# 0011 - Flug- und Bedenkzeiten in TypeScript statt in den CSS-Tokens

## Status
Akzeptiert

## Kontext
In Spec 7 (Q2) war beschlossen, neue Zeitwerte in `src/styles/_tokens.scss` zu ergänzen. Die
Kartenflüge werden aber aus JavaScript gesteuert (Motion, Sperre, Bot-Takt). In Epic 4b muss außerdem
der Server mit denselben Zahlen rechnen, um die 60 s Zugzeit erst nach den Animationen zu starten.
CSS-Variablen kann der Server nicht lesen.

## Entscheidung
Flugdauer (450 ms), Abstand beim Ziehen (150 ms) und Abstand beim Austeilen (80 ms) stehen in
`src/pacing/pacing.ts`. Die Bot-Bedenkzeit (1–2 s ohne Wahl, 2–4 s mit Wahl) steht in
`src/pacing/botThinkTime.ts`. Die CSS-Tokens bleiben für reine CSS-Übergänge zuständig.

## Konsequenzen
- Eine einzige Quelle für alle Zeitwerte, die Browser und künftig auch der Server nutzen
- Wer das Tempo ändern will, ändert es an einer Stelle in TypeScript, nicht in SCSS
- Abweichung von Spec 7 / Q2; die Design-Tokens für Farben, Abstände usw. gelten unverändert
