# Changelog – tres

## [2026-12-16] Epic 5 – Mobil & Statistik

- Auf dem Handy passt der ganze Tisch ohne Scrollen auf den Bildschirm, im Hoch- wie im Querformat
- Im Querformat stehen Gegner und Status links und der Tisch rechts, die Hand liegt unten über die ganze Breite
- Karten passen ihre Größe der Bildschirmhöhe an, die Kartenflüge sind dadurch auch auf dem Handy vollständig zu sehen
- Viele Handkarten schieben sich zusammen statt seitlich zu scrollen; auf schmalen Handys verteilen sie sich auf zwei Reihen
- Auf kleinen Bildschirmen zeigt die Kopfzeile nur Symbole (Konto, Sound, Regeln, Verlassen) in einer Zeile, mit Tooltip
- Die Statistik in „Mein Konto“ erscheint auf dem Handy als Karte je Modus statt als enge Tabelle
- Lange Dialoge wie die Regeln scrollen innen und passen so auch im Querformat auf den Bildschirm

## [2026-12-16] Epic 4b – Sichtbare Kartenbewegungen im Mehrspieler-Modus

- Auch am Mehrspieler-Tisch fliegen die Karten sichtbar: Legen, Ziehen, Strafen und Austeilen
- Züge der anderen werden nacheinander gezeigt, nichts springt mehr
- Bots am Tisch überlegen wie Menschen (1–4 Sekunden), genau wie beim Spiel gegen Bots
- Deine 60 Sekunden Zugzeit laufen erst, wenn alle Karten gelandet sind
- Nach dem Neuladen siehst du sofort den aktuellen Stand, ohne dass alte Züge nachgespielt werden
- Hinweis: Damit das Tempo stimmt, muss der Spielserver neu eingespielt werden (siehe `deploy/HETZNER.md`)

## [2026-12-16] Epic 4a – Sichtbare Kartenbewegungen (Spiel gegen Bots)

- Karten fliegen sichtbar über den Tisch: deine Karte auf den Ablagestapel, Bot-Karten offen vom Platz des Bots
- Gezogene Karten und Strafkarten fliegen nacheinander vom Stapel; Karten für dich drehen sich bei der Ankunft um
- Zu Rundenbeginn werden die Karten reihum ausgeteilt
- Bots überlegen wie Menschen: 2–4 Sekunden, wenn sie eine Wahl haben, 1–2 Sekunden, wenn sie ziehen müssen
- Solange Karten fliegen, ist nichts anklickbar; das Rundenende erscheint erst, wenn die letzte Karte gelandet ist
- Die Kartenflüge laufen immer, ohne dass man im Betriebssystem etwas einstellen muss
- Besser sichtbar, wer dran ist: Bist du dran, heben sich deine passenden Karten an und leuchten sanft; der Ziehstapel leuchtet, wenn du ziehen musst; beim Bot, der gerade überlegt, pulsieren die Kartenrücken
- Hinweis: Im Mehrspieler-Modus ändert sich noch nichts, das folgt mit Epic 4b

## [2026-12-16] E-Mails im tres-Design

- Deutsche Bestätigungs- und Passwort-Mail im tres-Look (Vorlagen zum Einfügen ins Supabase-Dashboard, Anleitung in `supabase/README.md`)

## [2026-12-15] Epic 3c-2 – Online stellen

- Fertiges Setup, um tres mit HTTPS unter der eigenen Subdomain auf einem Hetzner-Server zu betreiben (Spiel und Mehrspieler-Server unter einer Adresse)
- Schritt-für-Schritt-Anleitung `deploy/HETZNER.md`: Server, Firewall, sicherer SSH-Zugang, automatische Updates, Docker, Supabase-Einstellungen, Updates einspielen
- Zusätzlicher Schutz im Browser durch strenge Sicherheits-Header

## [2026-12-14] Epic 3c-1 – Mehrspieler

- „Mit Freunden spielen“ (mit Account): privaten Tisch eröffnen und per Code oder Einladungslink mit 2–4 Plätzen spielen
- Host füllt freie Plätze mit Bots auf und startet die Runden
- Jede Person sieht nur ihre eigenen Karten; 60 Sekunden Zugzeit mit Anzeige, danach zieht der Server automatisch
- Verbindung weg? 60 Sekunden zum Zurückkommen (Seite neu laden reicht), danach übernimmt ein Bot
- Mehrspieler-Runden erscheinen in „Mein Konto“ in der neuen Zeile „Mehrspieler“
- Eigener Spielserver mit Docker-Compose-Setup und Anleitung (`server/README.md`)

## [2026-12-14] Statistik: Niederlagen

- „Mein Konto“ zeigt jetzt auch verlorene Runden je Schwierigkeit und gesamt
- Anleitung für die Sicherheitsprobe im Supabase SQL-Editor ergänzt

## [2026-12-14] Epic 3b – Accounts & Statistik

- Optionaler Account mit E-Mail, Passwort und eindeutigem Anzeigenamen – ohne Account weiterhin als Gast spielbar
- „Mein Konto“ mit Statistik: gespielte und gewonnene Runden samt Siegquote je Schwierigkeit, aktuelle und längste Siegesserie
- Wer eine begonnene Runde verlässt, bekommt sie als Niederlage gewertet
- Abmelden, Passwort vergessen (Link per E-Mail) und Account löschen inklusive aller Daten
- Datenschutzhinweis bei der Registrierung; Hinweis, falls die Statistik nicht gespeichert werden konnte
- Anleitung und SQL-Datei zum Einrichten des Supabase-Projekts (`supabase/README.md`)

## [2026-12-14] Epic 3a – Bot-Schwierigkeit & Soundeffekte

- Drei Schwierigkeitsstufen für die Bots, wählbar auf dem Startbildschirm: Leicht, Mittel, Schwer
- „Schwer“ bremst gezielt, wer kurz vor dem Ziel ist (+2, Aussetzen, +4); „Leicht“ spielt zufällig und stapelt nur manchmal
- Soundeffekte für Karte legen, ziehen, Strafen, „Tres!“ sowie Sieg und Niederlage
- Sound-Schalter auf dem Startbildschirm und im Spiel
- Schwierigkeit und Sound-Einstellung werden im Browser gespeichert

## [2026-12-14] Epic 2 – Bots & „Tres!“-Ruf

- Bots spielen jetzt mit Strategie: Sonderkarten zuerst, sie halten ihre häufigste Farbe, Farbwahl-Karten heben sie sich auf
- Bots stapeln bei offener Strafe immer, wenn sie können (+2 vor +4), und sehen nie fremde Karten
- „Tres!“-Ruf ohne Zeitdruck: Mit 2 Handkarten rufst du in deinem Zug in Ruhe „Tres!“ und legst dann die vorletzte Karte; wer es vergisst, kann bis zum nächsten Zug nachrufen, sonst gibt es 2 Strafkarten
- Das Regel-Overlay erklärt jetzt auch den „Tres!“-Ruf
- Bots rufen „Tres!“ automatisch
- Erklär-Tooltips für alle Sonderkarten (Hover und Tastatur-Fokus)
- Accessibility: Der aktive Gegner ist auch per Text markiert („ist dran“); nach dem eigenen Zug springt der Tastatur-Fokus sinnvoll weiter
- Hinweis: Eine Auswahl des Schwierigkeitsgrads (Stretch-Ziel) ist nicht enthalten

## [2026-12-14] Epic 1 – Spiel-Kern & Regeln

- Startbildschirm: Anzahl der Bots (1–3) wählen und Spiel starten
- Vollständiges Kartenspiel mit 108 Karten: 7 Handkarten pro Person, Startkarte ist immer eine Zahl
- Alle Regeln spielbar: Farbe/Zahl/Symbol legen, Aussetzen, Richtungswechsel, +2, Farbwahl, +4
- Stapeln von +2/+4 mit aufaddierten Strafen, alternativ „Strafe aufnehmen“
- Ziehen nur ohne passende Karte; passende gezogene Karte sofort legen oder behalten
- Automatisches Nachmischen bei leerem Nachziehstapel
- Gewinn-Anzeige mit „Neue Runde“ und „Zum Startbildschirm“
- „Wie spielt man?“-Overlay mit Kurzreferenz (Bots pausieren, solange es offen ist)
- Platzhalter-Bots, die mit kurzer Verzögerung ziehen (die echte Bot-Heuristik folgt in Epic 2)
- Eigenes Kartendesign: vier Farben mit festen Formen (● ▲ ■ ◆), responsive ab 360 px
- Hinweis: „Tres!“-Ruf, Bot-Heuristik und der vollständige Accessibility-Durchgang folgen in Epic 2
