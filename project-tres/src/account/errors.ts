import { AccountError, type AccountErrorCode } from './types'

export const ERROR_MESSAGES: Record<AccountErrorCode, string> = {
  'invalid-credentials': 'E-Mail oder Passwort ist falsch.',
  'email-not-confirmed': 'Bitte bestätige zuerst deine E-Mail-Adresse.',
  'email-taken': 'Für diese E-Mail-Adresse gibt es schon einen Account.',
  'display-name-taken': 'Dieser Anzeigename ist schon vergeben.',
  'weak-password': 'Das Passwort ist zu schwach.',
  'rate-limited': 'Zu viele Versuche. Bitte warte kurz und versuche es erneut.',
  'not-signed-in': 'Du bist nicht angemeldet.',
  network: 'Keine Verbindung zum Server. Bitte später erneut versuchen.',
  unknown: 'Etwas ist schiefgelaufen. Bitte versuche es erneut.',
}

export function accountError(code: AccountErrorCode): AccountError {
  return new AccountError(code, ERROR_MESSAGES[code])
}

/** User-facing text for any thrown value. */
export function errorMessage(error: unknown): string {
  return error instanceof AccountError ? error.message : ERROR_MESSAGES.unknown
}
