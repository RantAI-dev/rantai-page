"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { Eye, EyeOff } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"

type Problem = { kind: "invalid" } | { kind: "unavailable" } | { kind: "locked"; minutes: number }

export function LoginForm({ className, ...props }: React.ComponentProps<"div">) {
  const t = useTranslations("admin.login")
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [visible, setVisible] = useState(false)
  const [loading, setLoading] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState<Problem | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    setProblem(null)

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      })
      if (res.ok) {
        router.push("/admin")
        return
      }
      if (res.status === 429) {
        const seconds = Number(res.headers.get("Retry-After")) || 900
        setProblem({ kind: "locked", minutes: Math.max(1, Math.ceil(seconds / 60)) })
      } else if (res.status === 401) {
        setProblem({ kind: "invalid" })
        setPassword("")
      } else {
        setProblem({ kind: "unavailable" })
      }
    } catch {
      setProblem({ kind: "unavailable" })
    }
    setLoading(false)
    input.current?.focus()
  }

  const message =
    problem?.kind === "locked"
      ? t("tooMany", { minutes: problem.minutes })
      : problem
        ? t(problem.kind)
        : null

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
          <CardDescription>{t("description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="password" className="sr-only">
                  {t("password")}
                </FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    id="password"
                    ref={input}
                    type={visible ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t("password")}
                    required
                    autoFocus
                    autoComplete="current-password"
                    aria-invalid={problem?.kind === "invalid" || undefined}
                    aria-describedby={message ? "login-problem" : undefined}
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      type="button"
                      size="icon-xs"
                      aria-label={visible ? t("hide") : t("show")}
                      aria-pressed={visible}
                      onClick={() => setVisible((v) => !v)}
                    >
                      {visible ? <EyeOff /> : <Eye />}
                    </InputGroupButton>
                  </InputGroupAddon>
                </InputGroup>
                <p
                  id="login-problem"
                  role="alert"
                  className="min-h-5 text-sm text-destructive"
                >
                  {message}
                </p>
              </Field>
              <Field>
                <Button type="submit" className="w-full" disabled={loading || password.length === 0}>
                  {loading ? t("signingIn") : t("signIn")}
                </Button>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
