import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

import { ADMIN_LOCALES } from "@/i18n/admin-locale"
import { ADMIN_NAMESPACES, loadAdminMessages } from "@/i18n/admin-messages"

function keys(value: unknown, prefix = ""): string[] {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return Object.entries(value).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k))
  }
  return [prefix]
}

const read = (locale: string, ns: string) =>
  JSON.parse(readFileSync(join(process.cwd(), "src/messages", locale, `${ns}.json`), "utf8"))

describe("admin messages", () => {
  for (const ns of ADMIN_NAMESPACES) {
    it(`${ns}.json has the same keys in English and Indonesian`, () => {
      expect(keys(read("id", ns)).sort()).toEqual(keys(read("en", ns)).sort())
    })
  }

  it("loads every admin namespace for each locale", async () => {
    for (const locale of ADMIN_LOCALES) {
      const messages = await loadAdminMessages(locale)
      expect(Object.keys(messages).sort()).toEqual([...ADMIN_NAMESPACES].sort())
      expect(messages.admin).toEqual(read(locale, "admin"))
    }
  })

  it("keeps the Indonesian short labels as short as the English", () => {
    const en = read("en", "admin")
    const id = read("id", "admin")
    for (const key of Object.keys(en.nav)) {
      // Sidebar rows are one line in a 14rem sidebar.
      expect(id.nav[key].length, key).toBeLessThanOrEqual(24)
    }
    expect(id.shell.language.short).toEqual(en.shell.language.short)
  })
})
