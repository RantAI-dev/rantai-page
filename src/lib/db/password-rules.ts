export const MIN_PASSWORD_LENGTH = 16
export const MIN_PASSPHRASE_WORDS = 4
const MIN_WORD_LENGTH = 3

/**
 * The admin password must be at least 16 characters, or a passphrase of
 * four or more words (each 3+ characters) separated by spaces or dashes.
 * Returns an error message, or null when the password is acceptable.
 */
export function checkPasswordStrength(password: string): string | null {
  if (password.length >= MIN_PASSWORD_LENGTH) return null
  const words = password.split(/[\s-]+/).filter(Boolean)
  if (words.length >= MIN_PASSPHRASE_WORDS && words.every((w) => w.length >= MIN_WORD_LENGTH)) return null
  return `Use at least ${MIN_PASSWORD_LENGTH} characters, or a passphrase of ${MIN_PASSPHRASE_WORDS}+ words (3+ letters each) separated by spaces or dashes.`
}
