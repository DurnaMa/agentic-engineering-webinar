# Spec 9 – tres Epic 4: Akzeptanzkriterien & Zusammenfassung

## Meta

- **Nummer:** 9
- **Erstellt:** 2026-12-16
- **Status:** Abgeschlossen; Frontier leer
- **Quelle:** `spec7.md` (Ausgangslage, Grundsatzentscheidungen), `spec8.md` (Tempo, Zugzeit, Zuschnitt)

## Ausgangslage

Alle Gestaltungsfragen sind entschieden. Offen sind nur noch die überprüfbaren Akzeptanzkriterien
je Teil-Epic.

## Design-Tree dieser Runde

### Q13 – Akzeptanzkriterien Epic 4a (Bot-Modus)

**Empfehlung:**

1. `motion` ist installiert; die App ist in `MotionConfig reducedMotion="user"` eingebettet
2. Eine eigene Karte fliegt sichtbar (ca. 450 ms) von der Hand auf den Ablagestapel
3. Eine Bot-Karte fliegt offen vom Platz des Bots auf den Ablagestapel
4. Gezogene Karten fliegen vom Ziehstapel zum Ziel: zum Gegner verdeckt, in die eigene Hand
   verdeckt und bei Ankunft umgedreht. Mehrere Karten (Strafen) fliegen nacheinander im Abstand
   von 150 ms
5. Zu Rundenbeginn wird reihum ausgeteilt, 80 ms pro Karte
6. Die Bot-Bedenkzeit liegt zufällig bei 2–4 s, bei „ziehen müssen“ bei 1–2 s. Sie startet erst,
   wenn die vorherige Animation fertig ist
7. Solange Animationen laufen, lassen sich Handkarten und Knöpfe nicht bedienen
8. Mit „Bewegung reduzieren“ erscheinen Karten ohne Flug, die Bedenkzeit der Bots bleibt
9. Die Spiellogik (`src/game/`) ist unverändert. Die Animations-Ereignisse und die Bedenkzeit sind
   als reine Funktionen per Unit-Test abgedeckt
10. `npm run test`, `npm run lint` und `npm run build` laufen durch; die Funktion ist manuell im
    Browser geprüft

**Antwort:** Ja (bestätigt durch Start von `/implement-spec` für Epic 4a)

### Q14 – Akzeptanzkriterien Epic 4b (Mehrspieler)

**Empfehlung:**

1. Alle Animationen aus 4a laufen auch im Mehrspieler-Modus
2. Der Browser spielt eintreffende Spielstände in einer Warteschlange nacheinander ab. Keine Karte
   „springt“, auch wenn zwei Updates kurz hintereinander kommen
3. Die Server-Bots nutzen dieselbe Bedenkzeit-Logik wie im Bot-Modus (gemeinsamer Code)
4. Der Server startet die 60 s Zugzeit erst nach der berechneten Animationsdauer. Browser und Server
   nutzen dieselbe Funktion; die Timer-Anzeige stimmt mit dem Server überein
5. Wer nach einem Verbindungsabbruch neu lädt, sieht den aktuellen Stand sofort ohne nachträgliche
   Animationen
6. Server-Tests für Bot-Takt und Zugzeit sind ergänzt; `npm run test`, `lint` und `build` sowie
   `server:build` laufen durch; ein Spiel mit 2 Browserfenstern ist manuell geprüft

**Antwort:** Ja (bestätigt durch Start von `/implement-spec` für Epic 4a)

## Zusammenfassung für `/implement-spec`

- **Stack:** React 19 + TypeScript + SCSS (Vite), neu dazu nur `motion`. Supabase und
  WebSocket-Server bleiben unverändert in ihrer Rolle
- **Design-Basis:** Die bestehenden Tokens aus `src/styles/_tokens.scss` gelten weiter. Neue Zeitwerte
  (Flug, Abstand, Austeilen) kommen dort hinzu
- **Leitplanke:** `src/game/reducer.ts` bleibt die einzige Quelle der Wahrheit. Animationen werden aus
  `state.events` abgeleitet
- **Reihenfolge:** Epic 4a (Bot-Modus), danach Review, danach Epic 4b (Mehrspieler)
- **ADR:** Die Wahl von Motion statt einer eigenen Flug-Ebene wird als ADR festgehalten

## Beschlüsse

- Akzeptanzkriterien 4a gemäß Q13, Akzeptanzkriterien 4b gemäß Q14
- Gemeinsames Verständnis bestätigt; Umsetzung startet mit Epic 4a

## Frontier / Nächste Runde

Leer.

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
