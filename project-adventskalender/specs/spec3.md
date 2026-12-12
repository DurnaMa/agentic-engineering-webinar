# Spec 3 – Adventskalender-Quiz: Epic 3, Mini-Game, UX und Tests

## Meta

- **Nummer:** 3
- **Erstellt:** 2026-12-12
- **Status:** Antworten eingearbeitet
- **Quelle:** `project-adventskalender/specs/spec2.md`

## Ausgangslage

Spec 2 hat Datumsbetrieb, Zielgruppe, Inhalte, Design, Hosting und Code-Struktur
festgelegt. Offen waren das optionale dritte Epic, die genaue Speedclick-Variante,
die UX der nachholbaren Türchen, der Saison-Reset, der Finale-Ablauf, das konkrete
Hosting, die inhaltliche Tonalität und die Frage nach automatisierten Tests.

## Design-Tree dieser Runde

### Q1 – Epic 3

**Frage:** Optionales drittes Epic einplanen?

**Empfehlung des Agents:** A – nach Epic 2 entscheiden.

**Antwort des Nutzers:** **A – Nach Epic 2 entscheiden.** Kandidaten sind Profile
(json-server), ein eigener Fragen-Editor oder eine Statistik.

### Q2 – Speedclick-Variante

**Frage:** Reihenfolge- oder Reaktionsspiel?

**Empfehlung des Agents:** A – Merk-/Reihenfolgespiel.

**Antwort des Nutzers:** **A – Merk-/Reihenfolgespiel:** 5 Symbole erscheinen
kurz in einer Reihenfolge, danach werden sie in genau dieser Reihenfolge
angeklickt; großzügige Zeit (ca. 20 s), unbegrenzte Versuche.

### Q3 – Nachhol-UX

**Frage:** Wie sollen datumsmäßig freigeschaltete, aber noch nicht spielbare
Türchen aussehen?

**Empfehlung des Agents:** A – anklickbar mit Hinweis.

**Antwort des Nutzers:** **A – Anklickbar, aber ein Klick zeigt den freundlichen
Hinweis „Löse zuerst Türchen N“.** Zukünftige Türchen bleiben verriegelt und
nicht anklickbar.

### Q4 – Saison-Reset

**Frage:** Was passiert im nächsten Jahr bei dauerhaft offenem Kalender?

**Empfehlung des Agents:** A – Nachfrage „Neue Adventssaison starten?“.

**Antwort des Nutzers:** **A – Beim ersten Start in einem neuen Jahr fragt die App
„Neue Adventssaison starten?“ und setzt den Fortschritt nach Bestätigung zurück.**
Der manuelle Reset bleibt zusätzlich erhalten.

### Q5 – Finale-Ablauf

**Frage:** Wie soll das Finale ablaufen?

**Empfehlung des Agents:** A – automatisch, 15–20 s, mit Wiederholen.

**Antwort des Nutzers:** **A – Automatisch nach der richtigen Antwort, ca. 15–20 s
(Schneefall, fallende Kugeln, leuchtender Baum/Stern, „Frohe Weihnachten“),
danach Buttons „Nochmal ansehen“ und „Zum Kalender“;
`prefers-reduced-motion` reduziert die Animation.**

### Q6 – Konkretes Hosting

**Frage:** Netlify oder GitHub Pages?

**Empfehlung des Agents:** A – Netlify.

**Antwort des Nutzers:** **A – Netlify** (Git-Integration oder Drag-and-Drop),
Publish-Verzeichnis `project-adventskalender/`.

### Q7 – Inhaltliche Tonalität

**Frage:** Allgemein weihnachtlich, christlich-traditionell oder gemischt?

**Empfehlung des Agents:** A – allgemein weihnachtlich/winterlich.

**Antwort des Nutzers:** **A – Allgemein weihnachtlich/winterlich:** Bräuche,
Tiere, Lieder, Schnee, Geschenke, Adventskranz; kein konfessioneller Schwerpunkt.
Traditionelle Bräuche bleiben als Kulturthemen möglich.

### Q8 – Automatisierte Tests

**Frage:** Tests für die reine Logik?

**Empfehlung des Agents:** A – kleine Vitest-Suite für reine Logik.

**Antwort des Nutzers:** **A – Kleine Vitest-Suite nur für die reine Logik**
(Fortschritt, Datums-/Nachhol-Logik, Antwortnormalisierung); die App bleibt
Vanilla ohne Build, Vitest ist reine Dev-Dependency.

## Beschlüsse

1. **Epic 3:** Wird nach Epic 2 anhand von Zeit und Hosting entschieden.
   Kandidaten: Profile/Familien-Modus, Fragen-Editor, Statistik. Kein fester
   Bestandteil der Pflicht-Epics.
2. **Speedclick:** Merk-/Reihenfolgespiel mit 5 Symbolen, ca. 20 s Zeit,
   unbegrenzten Versuchen und einer zugänglichen Alternative bei
   `prefers-reduced-motion`.
3. **Nachhol-UX:** Datumsmäßig freigeschaltete, aber wartende Türchen sind
   anklickbar und erklären per Hinweis, welches Türchen zuerst gelöst werden
   muss. Zukünftige Türchen sind verriegelt und nicht anklickbar.
4. **Saison-Reset:** Beim ersten Start in einem neuen Jahr erscheint der Dialog
   „Neue Adventssaison starten?“; nach Bestätigung wird der Fortschritt
   zurückgesetzt. Der manuelle Reset bleibt.
5. **Finale:** Startet automatisch nach Türchen 24, dauert ca. 15–20 s, zeigt
   Schneefall, fallende Kugeln, Baum/Stern und „Frohe Weihnachten“; danach
   „Nochmal ansehen“ und „Zum Kalender“. `prefers-reduced-motion` wird
   respektiert.
6. **Hosting:** Netlify, Publish-Verzeichnis `project-adventskalender/`.
7. **Inhaltliche Tonalität:** Allgemein weihnachtlich/winterlich und
   konfessionsneutral; traditionelle Bräuche als Kulturthemen sind erlaubt.
8. **Tests:** Vitest nur für reine Logik; keine DOM-/UI-Tests. Die App selbst
   bleibt ohne Build-Schritt.

## Frontier / Nächste Runde

- Sichtbare Fortschrittsanzeige (Balken, Zähler oder keine).
- Einstieg/Onboarding beim ersten Besuch.
- App-Titel und Untertitel.
- Bestätigung der Konsequenz „Fortschritt pro Gerät, kein Sync“ aus
  `localStorage`.

## Änderungsprotokoll

| Spec | Inhalt | Status |
| --- | --- | --- |
| Spec 1 | Projektwahl, Zielbild, Stack | Antworten eingearbeitet |
| Spec 2 | Datumslogik, Inhalte, Design, Technik | Antworten Q1–Q10 eingearbeitet; Q11 offen |
| Spec 3 | Epic 3, Mini-Game, UX, Hosting, Tests | Antworten eingearbeitet |
