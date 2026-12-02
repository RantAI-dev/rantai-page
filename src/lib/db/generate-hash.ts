import bcrypt from "bcryptjs"
import { checkPasswordStrength } from "./password-rules"

/** Reads one line from the terminal without echoing it. */
function askHidden(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process
    if (!stdin.isTTY) {
      reject(new Error("Run this in an interactive terminal: the password is typed without echo."))
      return
    }
    stdout.write(prompt)
    let value = ""
    const finish = (fn: () => void) => {
      stdin.setRawMode(false)
      stdin.pause()
      stdin.removeListener("data", onData)
      stdout.write("\n")
      fn()
    }
    const onData = (chunk: Buffer) => {
      for (const ch of chunk.toString("utf8")) {
        if (ch === "\r" || ch === "\n" || ch === "\u0004") return finish(() => resolve(value))
        if (ch === "\u0003") return finish(() => reject(new Error("Cancelled.")))
        if (ch === "\u007f" || ch === "\b") value = value.slice(0, -1)
        else if (ch >= " ") value += ch
      }
    }
    stdin.setRawMode(true)
    stdin.resume()
    stdin.on("data", onData)
  })
}

async function main() {
  const password = await askHidden("New admin password: ")
  const problem = checkPasswordStrength(password)
  if (problem) throw new Error(problem)
  if (password !== (await askHidden("Type it again: "))) throw new Error("The two entries differ.")

  console.log(await bcrypt.hash(password, 12))
  console.error("Set it as ADMIN_PASSWORD_HASH in Vercel (Production), pasted as-is. In .env.local escape every $ as \\$.")
}

main().catch((err: Error) => {
  console.error(err.message)
  process.exit(1)
})
