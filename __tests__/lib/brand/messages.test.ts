import { describe, expect, it } from "vitest"

import en from "@/messages/en/brand.json"
import id from "@/messages/id/brand.json"

type Tree = { [key: string]: string | Tree }

function keys(tree: Tree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([k, v]) =>
    typeof v === "string" ? [`${prefix}${k}`] : keys(v, `${prefix}${k}.`)
  )
}

function leaves(tree: Tree, prefix = ""): [string, string][] {
  return Object.entries(tree).flatMap(([k, v]) =>
    typeof v === "string" ? [[`${prefix}${k}`, v] as [string, string]] : leaves(v, `${prefix}${k}.`)
  )
}

describe("brand messages", () => {
  it("has the same keys in English and Indonesian", () => {
    expect(keys(id as Tree).sort()).toEqual(keys(en as Tree).sort())
  })

  it("uses the same placeholders in both languages", () => {
    const idMap = new Map(leaves(id as Tree))
    for (const [key, value] of leaves(en as Tree)) {
      const names = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
      expect(names(idMap.get(key) ?? ""), key).toEqual(names(value))
    }
  })

  it("has no empty strings", () => {
    for (const [key, value] of [...leaves(en as Tree), ...leaves(id as Tree)]) expect(value.trim(), key).not.toBe("")
  })
})
