import { describe, expect, it } from "vitest"

import { crc32, zipStore } from "@/lib/brand/studio/zip"

describe("stored zip", () => {
  it("computes the standard CRC-32", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926)
  })

  it("writes entries a ZIP reader can find", () => {
    const a = new TextEncoder().encode("hello")
    const b = new Uint8Array([1, 2, 3, 4])
    const z = zipStore([
      { name: "a.txt", data: a },
      { name: "b.png", data: b },
    ])
    const v = new DataView(z.buffer)
    // Local header of the first entry
    expect(v.getUint32(0, true)).toBe(0x04034b50)
    expect(v.getUint32(18, true)).toBe(5)
    expect(new TextDecoder().decode(z.slice(30, 35))).toBe("a.txt")
    expect(new TextDecoder().decode(z.slice(35, 40))).toBe("hello")
    // End of central directory: two entries, directory where it says
    const end = z.length - 22
    expect(v.getUint32(end, true)).toBe(0x06054b50)
    expect(v.getUint16(end + 10, true)).toBe(2)
    const dirOffset = v.getUint32(end + 16, true)
    expect(v.getUint32(dirOffset, true)).toBe(0x02014b50)
    expect(dirOffset).toBe(30 + 5 + 5 + 30 + 5 + 4)
  })
})
