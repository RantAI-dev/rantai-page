import { LoginForm } from "./_components/login-form"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { AdminIntlProvider } from "@/components/admin/admin-intl-provider"
import { LanguageToggle } from "@/components/admin/shell/language-toggle"

export default function LoginPage() {
  return (
    <AdminIntlProvider>
      <div className="relative flex min-h-screen items-center justify-center bg-background px-4">
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
        </div>
        <LoginForm className="w-full max-w-sm" />
      </div>
    </AdminIntlProvider>
  )
}
