# Spec 5 – Adventskalender-Quiz: Epic 3

## Meta

- **Nummer:** 5
- **Erstellt:** 2026-12-13
- **Status:** Antworten eingearbeitet; Frontier leer
- **Quelle:** `project-adventskalender/specs/spec4.md` (offener Zweig aus `spec3.md`, Beschluss 1)

## Ausgangslage

Spec 1–4 sind abgeschlossen, Epic 1 und Epic 2 sind umgesetzt und nach `main`
gemerged. Offen ist einzig der in Spec 3 vertagte Zweig: *„Epic 3 wird nach
Epic 2 anhand von Zeit und Hosting entschieden.“* Kandidaten laut Spec 3:
Profile/Familien-Modus (json-server), Fragen-Editor, Statistik.

Fakten aus dem Repository (Stand 2026-12-13):

- Hosting ist **Netlify, rein statisch** (`netlify.toml`: `publish = "."`).
- `json-server` existiert nur lokal (`npm run backend` im Repo-Root),
  `backend/db.json` ist leer (`{}`). Auf Netlify wäre kein json-server erreichbar.
- Persistenz: genau **ein** Zustand unter dem `localStorage`-Schlüssel
  `advent-calendar-state-v1` (`js/storage.js`, mit `normalizeState`,
  Versionsfeld und Saison-Reset).
- Die Adventssaison läuft (13.12.); Nutzer haben vermutlich bereits Fortschritt
  gespeichert.

## Design-Tree

### Runde 1

#### Q1 – Gegenstand der Grill-Session

**Frage:** Was wird gegrillt – Epic 3 des Adventskalenders, ein neues Projekt
(Sylvester, tres) oder etwas anderes?

**Empfehlung des Agents:** A – den offenen Epic-3-Zweig des Adventskalenders
abschließen.

**Antwort des Nutzers:** **A.**

### Runde 2

#### Q2 – Welches Epic 3

**Frage:** Welches Epic 3 wird gebaut?

- **A – Lokale Profile / Familien-Modus:** mehrere Profile auf einem Gerät,
  Fortschritt pro Profil in `localStorage`, kein Backend. Funktioniert auf Netlify.
- **B – Profile über json-server** (wie im Plan): nur lokal lauffähig; die
  Netlify-Version fiele immer auf `localStorage` zurück.
- **C – Fragen-Editor:** eigene Fragen anlegen/ersetzen.
- **D – Statistik:** z. B. Versuche, Fehlversuche, Lösezeit pro Türchen.
- **E – Kein Epic 3:** Zweig schließen, Projekt ist fertig.

**Empfehlung des Agents:** A – passt zum Ziel „real nutzbar“ und zum statischen
Hosting.

**Antwort des Nutzers:** **A – Lokale Profile / Familien-Modus.**

#### Q3 – Umgang mit bestehendem Fortschritt

**Frage:** Muss Epic 3 so ausgerollt werden, dass bereits gespeicherter
Fortschritt erhalten bleibt (Migration statt Reset)?

**Empfehlung des Agents:** Ja – bestehender Zustand wird verlustfrei
übernommen, kein erzwungener Reset während der laufenden Saison.

**Antwort des Nutzers:** **Ja** (in Runde 3 bestätigt).

### Runde 3

#### Q4 – Profile optional

**Frage:** Sind Profile optional, d. h. wer keine Profile anlegt, nutzt den
Kalender wie bisher (ein unsichtbares Standardprofil), und der Familien-Modus
beginnt erst mit „Profil hinzufügen“?

**Empfehlung des Agents:** Ja – kein Zwang zur Profilanlage.

**Antwort des Nutzers:** **Ja.**

#### Q5 – Profil-Identität

**Frage:** Woraus besteht ein Profil?

**Empfehlung des Agents:** Name (1–20 Zeichen, eindeutig auf dem Gerät) plus
ein Emoji-Avatar aus einer festen Auswahl. Kein PIN/Passwort.

**Antwort des Nutzers:** **Ja.**

#### Q6 – Maximale Profilanzahl

**Frage:** Wie viele Profile pro Gerät?

**Empfehlung des Agents:** Maximal 6.

**Antwort des Nutzers:** **Ja.**

#### Q7 – Pro Profil vs. pro Gerät

**Frage:** Welche Daten gelten pro Profil, welche pro Gerät?

**Empfehlung des Agents:** Pro Profil: gelöste Türchen, Grid-Anordnung,
Finale, Saison/Saison-Dialog. Pro Gerät: Sound-Einstellung und Intro
(einmal pro Gerät).

**Antwort des Nutzers:** **Ja.**

#### Q8 – Profilauswahl und -wechsel

**Frage:** Wie wird das aktive Profil gewählt?

**Empfehlung des Agents:** Ab 2 Profilen erscheint beim Öffnen eine
Profilauswahl (zuletzt genutztes Profil hervorgehoben, Fortschritt „x/24“ je
Profil sichtbar). Wechsel jederzeit über einen Profil-Button im Kopfbereich.
Keine Rangliste.

**Antwort des Nutzers:** **Ja.**

#### Q9 – Profilverwaltung

**Frage:** Welche Verwaltungsfunktionen gibt es?

**Empfehlung des Agents:** Umbenennen, Avatar ändern, Löschen mit
Bestätigungsdialog. Das letzte verbleibende Profil kann nicht gelöscht werden
(dafür gibt es den bestehenden Fortschritts-Reset, der pro Profil wirkt).

**Antwort des Nutzers:** **Ja.**

### Runde 4

#### Q10 – Migration und Benennung des Standardprofils

**Frage:** Wie wird der bestehende Zustand übernommen und wann bekommt das
Standardprofil einen Namen?

**Empfehlung des Agents:** Beim ersten Laden wird `advent-calendar-state-v1`
in ein neues, versioniertes Format überführt: der bisherige Fortschritt wird
das Standardprofil (noch ohne sichtbaren Namen), Sound und Intro wandern auf
Geräteebene. Der alte Schlüssel bleibt bis zum erfolgreichen Speichern des
neuen Formats unangetastet. Beim ersten „Profil hinzufügen“ werden in einem
Dialog beide benannt: das bisherige Profil (vorbelegt „Ich“) und das neue.

**Antwort des Nutzers:** **Ja.**

#### Q11 – Einstieg in den Familien-Modus

**Frage:** Wo liegt der Einstieg, solange es nur das Standardprofil gibt?

**Empfehlung des Agents:** Ein kleiner Profil-Button (👤) im Kopfbereich neben
dem Mute-Schalter; er öffnet die Profilverwaltung mit „Profil hinzufügen“.
Ab 2 Profilen zeigt der Button Avatar und Namen des aktiven Profils.

**Antwort des Nutzers:** **Ja.**

#### Q12 – Tests

**Frage:** Werden Migration und Profil-Logik (Anlegen, Validierung, Limit,
Löschen, Wechsel) mit den bestehenden Vitest-Tests als reine Logik abgedeckt?

**Empfehlung des Agents:** Ja – insbesondere die Migration, da sie echte
Nutzerdaten betrifft.

**Antwort des Nutzers:** **Ja.**

#### Q13 – Epic-Zuschnitt

**Frage:** Wird Epic 3 als ein einzelnes Epic auf einem Branch
(`feature/epic-3-profile`) umgesetzt, mit Review und Merge nach `main` am Ende?

**Empfehlung des Agents:** Ja – Umfang ist überschaubar, ein Epic genügt.

**Antwort des Nutzers:** **Ja.**

## Beschlüsse

1. Diese Grill-Session behandelt Epic 3 des Adventskalenders; die Spec wird als
   `spec5.md` im bestehenden Projektordner fortgeführt.
2. **Epic 3 = lokale Profile / Familien-Modus:** mehrere Profile pro Gerät,
   Fortschritt pro Profil in `localStorage`, kein Backend; läuft auf Netlify.
3. **Bestehender Fortschritt bleibt erhalten:** Migration statt Reset, kein
   erzwungener Reset in der laufenden Saison.
4. **Profile sind optional:** Ohne Profilanlage verhält sich der Kalender wie
   bisher (unsichtbares Standardprofil).
5. **Profil = Name + Emoji-Avatar:** Name 1–20 Zeichen, eindeutig auf dem Gerät;
   Avatar aus fester Emoji-Auswahl; kein PIN/Passwort.
6. **Maximal 6 Profile** pro Gerät.
7. **Pro Profil:** gelöste Türchen, Grid-Anordnung, Finale, Saison und
   Saison-Dialog. **Pro Gerät:** Sound-Einstellung, Intro (einmal pro Gerät).
8. **Profilauswahl:** Ab 2 Profilen bei jedem Öffnen; zuletzt genutztes Profil
   hervorgehoben, Fortschritt „x/24“ je Profil. Wechsel jederzeit über
   Profil-Button im Kopfbereich. Keine Rangliste.
9. **Verwaltung:** Umbenennen, Avatar ändern, Löschen mit Bestätigung; das
   letzte Profil ist nicht löschbar; der Fortschritts-Reset wirkt pro Profil.
10. **Migration:** `advent-calendar-state-v1` wird beim ersten Laden in ein
    neues, versioniertes Format überführt; bisheriger Fortschritt wird das
    (namenlose) Standardprofil, Sound und Intro wandern auf Geräteebene. Der
    alte Schlüssel bleibt bis zum erfolgreichen Speichern des neuen Formats
    unangetastet. Beim ersten „Profil hinzufügen“ werden bisheriges (vorbelegt
    „Ich“) und neues Profil in einem Dialog benannt.
11. **Einstieg:** Profil-Button (👤) im Kopfbereich neben dem Mute-Schalter,
    öffnet die Profilverwaltung; ab 2 Profilen zeigt er Avatar und Namen des
    aktiven Profils und dient als Wechsel-Button.
12. **Tests:** Migration und Profil-Logik (Anlegen, Namensvalidierung, Limit,
    Löschen, Wechsel) werden als reine Logik mit Vitest getestet.
13. **Epic-Zuschnitt:** Ein einzelnes Epic 3 auf `feature/epic-3-profile`;
    Review, Changelog-Eintrag, danach Merge nach `main`. Detail-Gestaltung
    (Dialog-Layout, Emoji-Set) entscheiden `/implement-spec` bzw. `/design`.

## Frontier / Nächste Runde

**Leer.** Alle Zweige des Epic-3-Design-Baums wurden besucht. Die Umsetzung
kann mit `/implement-spec` beginnen, sobald der Nutzer das gemeinsame
Verständnis bestätigt hat.

## Änderungsprotokoll

| Spec | Inhalt | Status |
| --- | --- | --- |
| Spec 1 | Projektwahl, Zielbild, Stack | Antworten eingearbeitet |
| Spec 2 | Datumslogik, Inhalte, Design, Technik | Antworten Q1–Q10 eingearbeitet; Q11 offen |
| Spec 3 | Epic 3, Mini-Game, UX, Hosting, Tests | Antworten eingearbeitet |
| Spec 4 | Abschluss, technische Festlegungen | Antworten eingearbeitet; Frontier leer |
| Spec 5 | Epic 3: lokale Profile / Familien-Modus | Antworten eingearbeitet; Frontier leer |
