import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8")
const messages = (locale: string) => JSON.parse(read(`src/messages/${locale}/admin.json`))

describe("theme switch", () => {
  it("has its labels in both languages: the navbar button and the full choice in ⌘K", () => {
    for (const locale of ["en", "id"]) {
      const shell = messages(locale).shell
      for (const key of ["label", "toDark", "toLight"]) expect(typeof shell.theme[key], `${locale} ${key}`).toBe("string")
      for (const mode of ["light", "dark", "system"])
        expect(typeof shell.palette.theme[mode], `${locale} ${mode}`).toBe("string")
    }
  })

  it("lives in one place: the navbar, not the sidebar footer", () => {
    expect(read("src/components/admin/shell/admin-navbar.tsx")).toContain("<ThemeToggle />")
    expect(read("src/components/admin/shell/sign-out-button.tsx")).not.toContain("next-themes")
    for (const locale of ["en", "id"]) expect(messages(locale).shell.account.theme).toBeUndefined()
  })
})
