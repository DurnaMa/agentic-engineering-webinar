import { Modal } from './Modal'

interface RulesDialogProps {
  open: boolean
  onClose: () => void
}

export function RulesDialog({ open, onClose }: RulesDialogProps) {
  return (
    <Modal open={open} title="Wie spielt man?" onClose={onClose}>
      <ul className="rules">
        <li>Ziel: Als Erste:r alle Handkarten loswerden.</li>
        <li>Lege eine Karte in derselben Farbe oder mit derselben Zahl bzw. demselben Symbol.</li>
        <li>Farbwahl-Karten (✦, +4) passen immer – du bestimmst danach die Farbe.</li>
        <li>
          Nur wenn nichts passt, ziehst du eine Karte. Passt sie, darfst du sie sofort legen oder
          behalten.
        </li>
        <li>
          ⊘ Aussetzen: Der oder die Nächste setzt aus. ⇄ Richtungswechsel (zu zweit wie Aussetzen).
        </li>
        <li>+2 / +4: Der oder die Nächste muss 2 bzw. 4 Karten aufnehmen und setzt aus.</li>
        <li>
          Stapeln: Auf eine offene Strafe darfst du eine gleich hohe oder höhere Zieh-Karte legen,
          egal welche Farbe – die Strafen addieren sich. +2 auf +4 geht nicht.
        </li>
        <li>Bei offener Strafe gilt nur: stapeln oder „Strafe aufnehmen“.</li>
        <li>Es gibt keine Anfechtung der +4.</li>
        <li>
          „Tres!“: Hast du nur noch 2 Karten, drücke in deinem Zug in Ruhe „Tres!“ und lege dann die
          vorletzte Karte. Vergessen? Dann geht es noch, bis der oder die Nächste zieht – sonst gibt
          es 2 Strafkarten.
        </li>
        <li>Jede Farbe hat ein eigenes Zeichen: ● Koralle, ▲ Safran, ■ Petrol, ◆ Indigo.</li>
      </ul>
      <div className="modal__actions">
        <button type="button" className="button button--primary" onClick={onClose} autoFocus>
          Verstanden
        </button>
      </div>
    </Modal>
  )
}
