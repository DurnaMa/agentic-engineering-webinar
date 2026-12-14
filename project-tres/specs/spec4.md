# Spec 4 – tres Epic 3a: Bot-Schwierigkeitsgrad & Soundeffekte

## Meta

- **Nummer:** 4
- **Erstellt:** 2026-12-14
- **Status:** Antworten eingearbeitet; Frontier leer
- **Quelle:** `project-tres/specs/spec3.md` + Klärung per `/plan-custom-epic`

## Ausgangslage der Teilnehmerin / des Teilnehmers

- **Stack:** DevSecOps
- **Kenntnisstand:** Hat schon Docker-Setups auf Hetzner eingerichtet (länger her), CI mit GitHub
  Actions inkl. Auto-Deploy bei grünem Build, hat mit Supabase und APIs gearbeitet, ist darin aber
  noch nicht handlungssicher.
- **Ressourcen:** kostenloser Supabase-Account; eigene Domain mit HTTPS (Subdomain muss noch
  angelegt werden); **noch kein** Hetzner-Server mit Docker (kommt später); kein Auto-Deploy, solange
  der Server fehlt.
- **Zeit:** mehrere Tage (nach dem Workshop).
- **Zielbild (eigene Worte):** echte Accounts mit Registrierung für besseren Multiplayer und eine
  bessere Statistik; 3–4 Schwierigkeitsstufen für Bots; Soundeffekte.
- **Ressourcen-Einschätzung:** Schwierigkeitsgrad und Sound laufen rein im Browser. Accounts und
  Statistik brauchen Auth und Datenbank (Supabase). Multiplayer braucht einen Vermittler.
- **Supabase Free Plan (Recherche 2026-12-14, offizielle Pricing-Seite maßgeblich):** 50.000 MAU,
  500 MB DB pro Projekt, Realtime ca. 200 gleichzeitige Verbindungen und 2 Mio. Nachrichten pro
  Monat, Pausierung nach 1 Woche Inaktivität. Die Angaben zu Realtime-Verbindungen widersprechen sich
  je nach Quelle. Quellen: https://supabase.com/pricing,
  https://supabase.com/docs/guides/platform/billing-on-supabase,
  https://github.com/orgs/supabase/discussions/33121
- **Gewählter Zuschnitt:** Epic 3 wird geteilt in **3a** Bot-Schwierigkeit + Sound → **3b** Accounts
  + Statistik (Supabase) → **3c** Multiplayer. Jeder Teil wird einzeln geplant, gebaut und reviewt.
- **Gewählte Multiplayer-Architektur (3c):** Option 2: eigener Node-Spielserver in Docker auf
  Hetzner führt den vorhandenen Reducer aus (autoritativ, kein Client sieht fremde Hände), Supabase
  nur für Login und Statistik. Verworfen: Host-Browser (Host sieht alle Hände, Host-Ausfall beendet
  das Spiel) und Edge Functions (für den Stand zu komplex, Supabase-spezifisch).

## Design-Tree dieser Runde

### Q1 – Was unterscheidet die Stufen?
- **Frage:** Wie viele Stufen, und wie spielt jede?
- **Empfehlung:** 3 Stufen. Leicht: zufällige passende Karte, stapelt nur manchmal. Mittel: die
  heutige Heuristik. Schwer: Mittel + nutzt öffentliche Kartenanzahlen der Gegner (z. B.
  Aussetzen/Zieh-Karten gegen den Nächsten, wenn dieser fast fertig ist; Farbwahl-Karten für den
  Schluss aufheben). Nie Blick in fremde Hände.
- **Antwort:** Ja (Empfehlung übernommen).

### Q2 – Wo wird die Stufe gewählt?
- **Empfehlung:** Auf dem Startbildschirm, eine Stufe für alle Bots, Standard „Mittel“.
- **Antwort:** Ja (Empfehlung übernommen).

### Q3 – Einstellungen merken?
- **Empfehlung:** Stufe und Sound an/aus in `localStorage` speichern (nur Einstellungen, kein Spielstand).
- **Antwort:** Ja (Empfehlung übernommen).

### Q4 – Welche Ereignisse klingen?
- **Empfehlung:** Karte gelegt, Karte gezogen, Strafe aufgenommen, „Tres!“ gerufen, Rundenende
  (Sieg/Niederlage unterschiedlich). Gilt für eigene und Bot-Züge.
- **Antwort:** Ja (Empfehlung übernommen).

### Q5 – Woher kommen die Klänge?
- **Empfehlung:** Per Web Audio API im Browser erzeugt, keine Audiodateien. Damit gibt es keine
  Lizenzfragen und keine Downloads.
- **Antwort:** Ja (Empfehlung übernommen).

### Q6 – Steuerung
- **Empfehlung:** Sound standardmäßig an, Ein/Aus-Schalter im Header und auf dem Startbildschirm,
  keine Lautstärkeregelung.
- **Antwort:** Ja (Empfehlung übernommen).

## Beschlüsse

1. **3 Stufen:** Leicht, Mittel (heutige Heuristik), Schwer. Kein Bot sieht fremde Hände.
2. **Auswahl** auf dem Startbildschirm, eine Stufe für alle Bots, Standard „Mittel“.
3. **Einstellungen** (Stufe, Sound an/aus) werden in `localStorage` gespeichert, kein Spielstand.
4. **Klänge** bei: Karte gelegt, gezogen, Strafe aufgenommen, „Tres!“, Rundenende (Sieg/Niederlage
   verschieden) – für eigene und Bot-Züge.
5. **Klangerzeugung** per Web Audio API, keine Audiodateien.
6. **Sound** standardmäßig an, Ein/Aus im Header und auf dem Startbildschirm, keine Lautstärke.
7. **Leicht:** zufällige passende Karte, stapelt bei offener Strafe mit 50 % (wenn möglich), sonst
   aufnehmen; zufällige Farbwahl.
8. **Schwer:** Basis Mittel; hat der oder die Nächste ≤ 2 Karten: Zieh-Karten (+2), dann Aussetzen,
   dann Farbwahl Zieh vier; Farbwahl-Karten sonst erst, wenn nichts anderes passt; Farbwahl = eigene
   häufigste Farbe. Nur öffentliche Infos (Kartenanzahl, Sitzreihenfolge).
9. **Zufall** über eine austauschbare Zufallsquelle, damit alle Stufen per Unit-Test prüfbar sind.

## Frontier / Nächste Runde

**Leer.** Epic 3a ist ausdiskutiert und kann mit `/implement-spec Epic 3a` umgesetzt werden.
Epic 3b (Accounts + Statistik) wird danach in einer eigenen Spec geplant.

Gestellte Fragen der Runde 2:

### Q7 – Regeln für „Leicht“
- **Empfehlung:** Legt eine zufällige passende Karte; bei offener Strafe stapelt er mit 50 %
  Wahrscheinlichkeit (wenn möglich), sonst nimmt er auf; Farbwahl zufällig.
- **Antwort:** Ja (Empfehlung übernommen).

### Q8 – Regeln für „Schwer“
- **Empfehlung:** Basis Mittel. Hat der oder die Nächste höchstens 2 Karten: zuerst Zieh-Karten, dann
  Aussetzen, dann Farbwahl Zieh vier, um ihn oder sie auszubremsen. Farbwahl-Karten sonst erst, wenn
  nichts anderes passt. Bei Farbwahl die eigene häufigste Farbe. Der Bot kennt dafür nur öffentliche
  Infos: Kartenanzahl und Sitzreihenfolge.
- **Antwort:** Ja (Empfehlung übernommen).

### Q9 – Testbarkeit des Zufalls
- **Empfehlung:** Der Zufall von „Leicht“ kommt über eine austauschbare Zufallsquelle (in Tests fest),
  damit jede Stufe per Unit-Test prüfbar ist.
- **Antwort:** Ja (Empfehlung übernommen).

## Änderungsprotokoll

| Spec | Inhalt | Status |
| --- | --- | --- |
| Spec 1 | Stack, Regel-Lücken, UX-Grundlagen | Antworten eingearbeitet |
| Spec 2 | React-Anbindung, Tests, Styling, Build | Antworten eingearbeitet; Frontier leer |
| Spec 3 | „Tres!“-Ruf ohne Zeitdruck | Antworten eingearbeitet; Frontier leer |
| Spec 4 | Epic 3a: Bot-Schwierigkeit & Sound (inkl. Ausgangslage Epic 3) | Antworten eingearbeitet; Frontier leer |
