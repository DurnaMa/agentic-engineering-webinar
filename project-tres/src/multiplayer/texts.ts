import type { ServerErrorCode } from './protocol'
import type { LeaveReason } from './useMultiplayer'

export const SERVER_ERROR_TEXTS: Record<ServerErrorCode, string> = {
  unauthorized: 'Deine Anmeldung ist abgelaufen. Bitte melde dich neu an.',
  'table-not-found': 'Diesen Tisch gibt es nicht (mehr). Prüfe den Code.',
  'table-full': 'Der Tisch ist schon voll.',
  'table-started': 'An diesem Tisch läuft schon eine Runde.',
  'not-host': 'Das darf nur die Person, die den Tisch eröffnet hat.',
  'invalid-message': 'Das ging gerade nicht.',
  'rate-limited': 'Etwas langsamer, bitte.',
  'not-enough-players': 'Für eine Runde braucht ihr mindestens 2 Plätze.',
}

export const LEAVE_TEXTS: Record<LeaveReason, string> = {
  left: 'Du hast den Tisch verlassen.',
  closed: 'Der Tisch wurde geschlossen.',
  replaced:
    'Deine Verbindung war zu lange weg – ein Bot hat deinen Platz übernommen. Die Runde zählt als Niederlage.',
}
