# 0004 - Einzelspieler-Ergebnisse meldet der Browser

## Status
Akzeptiert

## Kontext
Ohne eigenen Server läuft die Partie gegen Bots komplett im Browser. Nur der Browser weiß, wer
gewonnen hat. Spec 5 (Q5) hat entschieden, das zu akzeptieren.

## Entscheidung
Der Browser ruft am Rundenende (und bei Abbruch einer begonnenen Runde als Niederlage)
`record_game_result` auf. Die Datenbank prüft Format und Berechtigung, kann aber nicht prüfen, ob die
Runde wirklich gewonnen wurde.

## Konsequenzen
- Ein technisch versierter Nutzer kann seine **eigene** Statistik schönen. Fremde Daten sind über RLS
  und die Funktionsrechte geschützt.
- Das ist für eine private Einzelspieler-Statistik vertretbar; Ranglisten wären damit nicht fair.
- Ab Epic 3c meldet der Spielserver die Multiplayer-Ergebnisse selbst (serverseitig vertrauenswürdig).
