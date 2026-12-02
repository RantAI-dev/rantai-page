import { createLoginGuard } from "./login-attempts"
import { createPgStore } from "./login-attempts-pg"

export const loginGuard = createLoginGuard(createPgStore())
