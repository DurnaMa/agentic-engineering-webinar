# Spec 2 – Adventskalender-Quiz: Datumslogik, Inhalte, Design und Technik

## Meta

- **Nummer:** 2
- **Erstellt:** 2026-12-12
- **Status:** Antworten Q1–Q10 eingearbeitet; Q11 offen
- **Quelle:** `project-adventskalender/specs/spec1.md`

## Ausgangslage

Spec 1 hat Projekt, Zielbild und Stack festgelegt: Adventskalender-Quiz, real
nutzbar, Vanilla HTML/CSS/JS. Diese Runde klärt die daraus abgeleiteten
Detailentscheidungen: Datumsbetrieb, Zielgruppe, Inhalte, Aufgabentypen, Grid,
Belohnung, Design, Sound, Hosting, Persistenz und Code-Struktur. Das optionale
dritte Epic bleibt als einzige Frage aus dieser Runde offen.

## Design-Tree dieser Runde

### Q1 – Datums-Freischaltung

**Frage:** Soll der echte Adventsbetrieb Standard sein, und was passiert nach dem
24.12.?

**Empfehlung des Agents:** A – Toggle AN als Default, `?dev=1` für Tests,
Saisonende am 31.12.

**Antwort des Nutzers:** **B – Nach dem 24.12. bleibt alles dauerhaft offen.**
Der echte Adventsbetrieb (Toggle AN mit Nachhol-Logik bis heute) ist damit
Default; ab dem 25.12. sind alle 24 Türchen dauerhaft spielbar, es gibt kein
Saisonende am 31.12.

### Q2 – Zielgruppe & Geräte

**Frage:** Für wen und auf welchen Geräten?

**Empfehlung des Agents:** A – Familie mit Kindern, mobile-first.

**Antwort des Nutzers:** **A – Familie mit Kindern (ca. 6–12), mobile-first
(Handy/Tablet), große Touch-Ziele, einfache Sprache, Desktop responsive.**

### Q3 – Inhalte der 24 Türchen

**Frage:** Wer liefert die Aufgaben?

**Empfehlung des Agents:** A – Agent erstellt die 24 Aufgaben, Nutzer reviewt.

**Antwort des Nutzers:** **A – Der Agent erstellt 24 weihnachtliche Aufgaben als
Daten; der Nutzer reviewt und korrigiert nach Epic 1.**

### Q4 – Aufgabentypen & Verteilung

**Frage:** Wie verteilen wir die 24 Türchen?

**Empfehlung des Agents:** A – 16 × `mc`, 5 × `text`, 3 × `speedclick`, kein
Shooter.

**Antwort des Nutzers:** **A – 16 × `mc`, 5 × `text`, 3 × `speedclick`; kein
Shooter.**

### Q5 – Grid-Anordnung

**Frage:** Zufällig oder geordnet?

**Empfehlung des Agents:** A – zufällig, einmal fix pro Spiel, aktuelles Türchen
hervorgehoben.

**Antwort des Nutzers:** **A – Zufällig gemischt, einmal fix pro Spiel (Seed
gespeichert), aktuelles/offenes Türchen klar hervorgehoben.**

### Q6 – Kleine Belohnung

**Frage:** Wie sieht die Belohnung pro Türchen aus?

**Empfehlung des Agents:** A – individuelle Text+Emoji-Belohnung im Dialog.

**Antwort des Nutzers:** **A – Individuelle kurze Text+Emoji-Belohnung direkt im
Erfolgszustand des Dialogs, mit dezenter CSS-Animation; kein separates Overlay.**

### Q7 – Design-Richtung

**Frage:** Welche optische Stimmung?

**Empfehlung des Agents:** A – gemütlich-traditionell.

**Antwort des Nutzers:** **A – Gemütlich-traditionell: Tannengrün, Rot, Gold,
Papieroptik, Serifenschrift, dezente Schneefall-Effekte; nur CSS/SVG/Emoji, keine
externen Bilder.**

### Q8 – Sound

**Frage:** Sollen Geräusche zum Einsatz kommen?

**Empfehlung des Agents:** A – dezente Sounds mit Mute-Button, stummer Start.

**Antwort des Nutzers:** **A – Dezente Sounds (Klick, Glocke, Finale) mit
Mute-Button; startet stumm, wird nach der ersten Interaktion aktivierbar.**

### Q9 – Hosting & Persistenz

**Frage:** Wo läuft der Kalender, wo wird der Fortschritt gespeichert?

**Empfehlung des Agents:** A – statisch + `localStorage`, Storage-Schicht.

**Antwort des Nutzers:** **A – Statisch (GitHub Pages/Netlify) + `localStorage`;
kein Backend in Epic 1/2, Speicherzugriff hinter einer kleinen Storage-Schicht.**

### Q10 – Code-Struktur

**Frage:** Wie soll der Vanilla-Code organisiert sein?

**Empfehlung des Agents:** A – ES-Module mit getrennten Dateien.

**Antwort des Nutzers:** **A – ES-Module (`type="module"`), getrennte Dateien
für Daten, Storage, Spiellogik, UI und Einstieg (`data.js`, `storage.js`,
`game.js`, `ui.js`, `main.js`); lokale Entwicklung über `npx serve`.**

### Q11 – Epic 3

**Frage:** Optionales drittes Epic (Profile/Familien-Modus) einplanen?

**Empfehlung des Agents:** A – nach Epic 2 entscheiden.

**Antwort des Nutzers:** *Keine Antwort erhalten; wird in Runde 3 erneut
gestellt.*

## Beschlüsse

1. **Datumsbetrieb:** `DATE_LOCK_ENABLED` ist standardmäßig **AN**. Im Advent
   gilt die Nachhol-Logik: Türchen bis heute sind der Reihe nach nachholbar,
   zukünftige bleiben verriegelt. Ab dem 25.12. sind alle Türchen dauerhaft
   spielbar. Für Tests gibt es einen Dev-Override (`?dev=1`), der das Datum
   ignoriert. *(Der Dev-Override ist eine technische Festlegung des Agents, keine
   Nutzerentscheidung.)*
2. **Zielgruppe:** Familie mit Kindern (ca. 6–12), mobile-first; große
   Touch-Ziele, einfache Sprache, Desktop responsive.
3. **Inhalte:** Der Agent erstellt 24 weihnachtliche Aufgaben; der Nutzer
   reviewt sie nach Epic 1.
4. **Aufgabentypen:** 16 × `mc`, 5 × `text`, 3 × `speedclick`; kein `shooter`.
5. **Grid:** 24 Kacheln in unregelmäßiger Anordnung, zufällig gemischt, einmal
   fix pro Spiel (Seed in `localStorage`); Türchen 24 ist die größte Kachel. Das
   aktuelle bzw. offene Türchen wird klar hervorgehoben.
6. **Belohnung:** Individuelle Text+Emoji-Belohnung im Erfolgszustand des
   Dialogs, mit dezenter CSS-Animation; kein separates Overlay.
7. **Design:** Gemütlich-traditionell (Tannengrün, Rot, Gold, Papieroptik,
   Serifenschrift, dezenter Schneefall); ausschließlich CSS/SVG/Emoji.
8. **Sound:** Dezente Effekte mit Mute-Button; stummer Start, Aktivierung nach
   der ersten Interaktion.
9. **Hosting & Persistenz:** Statisches Hosting; Fortschritt in `localStorage`
   hinter einer Storage-Schicht. Kein Backend in Epic 1/2.
10. **Code-Struktur:** ES-Module, getrennte Dateien für Daten, Storage, Logik,
    UI und Einstieg; lokale Entwicklung über `npx serve`.
11. **Arbeitsweise:** Die zwei Pflicht-Epics werden vollständig umgesetzt;
    Epic 3 bleibt vorerst offen.

## Frontier / Nächste Runde

- Epic 3: einplanen oder nicht (Wiederholung aus Runde 2).
- Genaue Speedclick-Variante (Reihenfolge vs. Reaktion).
- UX der nachholbaren, aber noch nicht spielbaren Türchen.
- Saison-/Jahres-Reset bei dauerhaft offenem Kalender.
- Ablauf und Dauer des Finales.
- Konkretes Hosting (Netlify vs. GitHub Pages).
- Inhaltliche Tonalität der Fragen.
- Automatisierte Tests für die reine Logik.

## Änderungsprotokoll

| Spec | Inhalt | Status |
| --- | --- | --- |
| Spec 1 | Projektwahl, Zielbild, Stack | Antworten eingearbeitet |
| Spec 2 | Datumslogik, Inhalte, Design, Technik | Antworten Q1–Q10 eingearbeitet; Q11 offen |
