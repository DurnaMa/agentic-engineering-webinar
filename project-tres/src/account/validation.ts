export const MIN_PASSWORD_LENGTH = 8
const DISPLAY_NAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Each validator returns a German error text or null when the value is fine. */
export function validateEmail(email: string): string | null {
  return EMAIL_PATTERN.test(email.trim()) ? null : 'Bitte gib eine gültige E-Mail-Adresse ein.'
}

export function validatePassword(password: string): string | null {
  if (password.length >= MIN_PASSWORD_LENGTH) return null
  return `Das Passwort braucht mindestens ${MIN_PASSWORD_LENGTH} Zeichen.`
}

export function validateDisplayName(displayName: string): string | null {
  if (DISPLAY_NAME_PATTERN.test(displayName)) return null
  return 'Der Anzeigename braucht 3–20 Zeichen: Buchstaben, Ziffern oder _.'
}
