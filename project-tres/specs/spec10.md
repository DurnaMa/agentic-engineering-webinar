# Spec 10 – tres Epic 5: Mobil & Statistik

## Meta

- **Nummer:** 10
- **Erstellt:** 2026-12-16
- **Status:** Abgeschlossen
- **Quelle:** Eigenes Epic, im Plan nicht vorgegeben. Klärung über `/plan-custom-epic`, baut auf `spec9.md` auf

## Ausgangslage der Teilnehmerin / des Teilnehmers

- **Stack des Projekts:** React 19, TypeScript, SCSS (Vite) mit Design-Tokens in `src/styles/_tokens.scss`.
  Dazu Motion für die Kartenflüge (Epic 4)
- **Kenntnisstand responsives CSS:** Fortgeschritten. Responsive Seiten mit Flexbox und Grid wurden
  schon gebaut
- **Ressourcen:** Kein Zusatzbedarf, die Änderungen laufen rein im Browser. Die Statistik-Daten
  kommen unverändert aus Supabase
- **Zielbild (eigene Worte, per Auswahl):** Auf dem Handy passt alles **ohne Scrollen** auf den
  Bildschirm, das **Querformat** ist gut spielbar, und die **Kartenflüge** sind gut sichtbar. Die
  Statistik in „Mein Konto“ ist auf dem Handy zu eng
- **Gewählte Option:** A. Das bestehende Layout wird responsiv gemacht (`100dvh`, Grid, Kartengrößen
  über CSS-Variablen mit `clamp()`, eigene Anordnung für niedrige Querformate, kompakte Kopfzeile,
  Statistik als gestapelte Karten auf schmalen Bildschirmen). Verworfen wurde B, ein eigenes
  React-Layout für Handys: Zwei Layouts doppelt zu pflegen ist unnötig

## Fakten (Bestandsaufnahme durch den Agenten, 2026-12-16)

| Gerät (CSS-px) | Befund |
| --- | --- |
| 360×640 hoch | Die Kopfzeile braucht 3 Zeilen (bis 213 px), die Hand liegt bei 797–909 px und damit ganz außerhalb des Bildschirms |
| 390×844 hoch | Die Hand ist unten abgeschnitten (Seite 888 px hoch) |
| 844×390 quer | Der Inhalt braucht 708 px Höhe, die Hand (ab 582 px) ist nicht sichtbar |
| 820×1180 Tablet | Alles passt |

- Die Statistik ist eine Tabelle mit 5 Spalten (`src/account/AccountDialog.tsx`)
- Die Flug-Ebene misst Start und Ziel live im DOM. Ein anderes Layout ändert an den Flügen nichts

## Design-Tree dieser Runde

| # | Frage | Empfehlung | Antwort |
| --- | --- | --- | --- |
| Q1 | Stack | Unverändert; nur SCSS und kleine Markup-Anpassungen, keine neue Abhängigkeit | Ja |
| Q2 | Design-Basis | Bestehende Tokens; neu nur Größen-Tokens für Karten (abhängig von der Bildschirmhöhe) | Ja |
| Q3 | Hochformat | Passt ebenfalls ohne Scrollen; kein Hinweis „bitte drehen“ | Ja |
| Q4 | Kopfzeile auf kleinen Bildschirmen | Eine Zeile mit Symbol-Knöpfen (mit Beschriftung für Screenreader und Tooltip) | Ja |
| Q5 | Viele Handkarten | Karten schieben sich überlappend zusammen, statt seitlich zu scrollen | Ja |
| Q6 | Testgeräte | 360×640, 390×844, 667×375, 844×390, 820×1180, 1280×800 | Ja |
| Q7 | Statistik | Unter ca. 30rem (480 px) Breite gestapelte Karten je Modus, sonst Tabelle | Ja |
| Q8 | Zuschnitt | Ein Epic 5 (Layout + Statistik), da die Statistik klein ist | Ja |

## Beschlüsse

1. **Stack** bleibt React 19, TypeScript und SCSS. Es kommt keine neue Abhängigkeit dazu
2. **Design-Basis** bleibt unverändert (Tokens in `_tokens.scss`). Neu sind nur Größen-Tokens für
   Karten, die von der Bildschirmhöhe abhängen
3. **Hoch- und Querformat** passen beide ohne Scrollen. Es gibt keinen Hinweis „bitte drehen“
4. **Kopfzeile auf kleinen Bildschirmen:** eine Zeile mit Symbol-Knöpfen, jeweils mit `aria-label`
   und Tooltip
5. **Viele Handkarten** rücken überlappend zusammen. Es gibt kein seitliches Scrollen, jede Karte
   bleibt antippbar und ihr Eckwert sichtbar
6. **Testgeräte:** 360×640, 390×844, 667×375, 844×390, 820×1180 und 1280×800
7. **Statistik:** Unter etwa 30rem Breite erscheint je Modus eine Karte, sonst bleibt die Tabelle.
   Die Daten bleiben unverändert
8. **Zuschnitt:** ein einziges Epic 5 für Layout und Statistik

## Runde 2 – Akzeptanzkriterien

| # | Frage | Empfehlung | Antwort |
| --- | --- | --- | --- |
| Q9 | Akzeptanzkriterien Epic 5 | Siehe Liste unten | Ja (durch Start von `/implement-spec Epic 5`) |

**Vorgeschlagene Akzeptanzkriterien Epic 5:**

1. Auf allen 6 Testgeräten sind Kopfzeile, Gegner, Ablage und Stapel, Statuszeile sowie die eigene
   Hand (inklusive „Karte ziehen“) **gleichzeitig sichtbar**, ohne vertikales oder horizontales
   Scrollen. Das gilt im Bot-Modus, am Mehrspieler-Tisch (mit Zugzeit-Anzeige) und mit 3 Gegnern
2. Auch mit **15 Handkarten** bleibt die Hand ohne Scrollen sichtbar, und jede Karte ist antippbar
   (mindestens 24 px breit sichtbar)
3. Im **Querformat** (667×375, 844×390) ist jede Karte mindestens etwa 40 px breit, und Wert und
   Farbsymbol sind lesbar
4. **Kartenflüge** starten und landen auf allen Testgeräten genau an Stapel, Ablage, Gegner und Hand.
   Kein Flug läuft aus dem sichtbaren Bereich heraus
5. Auf kleinen Bildschirmen braucht die **Kopfzeile eine Zeile**. Die Knöpfe sind mindestens 44×44 px
   groß und haben `aria-label` und Tooltip
6. Die **Statistik** erscheint unter 30rem Breite als Karten je Modus, ohne horizontales Scrollen. Für
   Screenreader bleibt sie verständlich
7. Dialoge (Regeln, Farbwahl, Rundenende, Konto, Verlassen) passen auf allen Testgeräten in den
   Bildschirm und scrollen bei Bedarf intern
8. Desktop (1280×800) und Tablet sehen nicht schlechter aus als vorher
9. Alle bestehenden Tests, Lint und Build laufen weiter durch

## Frontier / Nächste Runde

Leer. Umsetzung mit `/implement-spec Epic 5` auf dem Branch `feature/epic-5-mobile-layout`.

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
| Spec 9 | Epic 4: Akzeptanzkriterien & Zusammenfassung | Abgeschlossen; Frontier leer |
| Spec 10 | Epic 5: Mobil & Statistik | Abgeschlossen; Frontier leer |
