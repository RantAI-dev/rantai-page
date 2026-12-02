import { describe, it, expect } from "vitest"
import { checkPasswordStrength } from "@/lib/db/password-rules"

describe("checkPasswordStrength", () => {
  it("accepts 16+ characters", () => {
    expect(checkPasswordStrength("a".repeat(16))).toBeNull()
  })
  it("rejects short passwords", () => {
    expect(checkPasswordStrength("short123")).not.toBeNull()
    expect(checkPasswordStrength("a".repeat(15))).not.toBeNull()
    expect(checkPasswordStrength("")).not.toBeNull()
  })
  it("accepts a passphrase of 4+ words split by spaces or dashes", () => {
    expect(checkPasswordStrength("red fox runs far")).toBeNull()
    expect(checkPasswordStrength("red-fox-runs-far")).toBeNull()
  })
  it("rejects too few or too short words", () => {
    expect(checkPasswordStrength("red fox runs")).not.toBeNull()
    expect(checkPasswordStrength("a b c d")).not.toBeNull()
  })
})
