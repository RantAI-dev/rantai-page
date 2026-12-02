import { randomInt } from "node:crypto"

/** Lowercase letters without i, l, o and digits 2-9: nothing that looks like something else. */
export const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"
export const LINK_CODE_RE = /^[a-hjkmnp-z2-9]{4,6}$/

export function generateCode(length = 5, pick: (max: number) => number = randomInt): string {
  let code = ""
  for (let i = 0; i < length; i++) code += CODE_ALPHABET[pick(CODE_ALPHABET.length)]
  return code
}
