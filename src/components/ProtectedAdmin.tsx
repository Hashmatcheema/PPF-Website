import { useEffect, useState } from "react"
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom"
import { ArrowUpRight, FilePenLine, LogOut, Users } from "lucide-react"
import { AdminCtas } from "@/pages/AdminCtas"
import { AdminTeam } from "@/pages/AdminTeam"
import { ADMIN_AUTH_KEY } from "@/pages/AdminLogin"
import { apiUrl, DISABLE_REMOTE_API } from "@/lib/apiUrl"
import { adminAuthFetchInit, setStoredAdminJwt } from "@/lib/adminSession"
import { cn } from "@/lib/utils"

type AdminTab = "ctas" | "team"

const TABS: {
  id: AdminTab
  label: string
  hint: string
  icon: typeof FilePenLine
}[] = [
  { id: "ctas", label: "Content", hint: "CTAs & poster", icon: FilePenLine },
  { id: "team", label: "Team", hint: "Leadership", icon: Users },
]

export function ProtectedAdmin() {
  const navigate = useNavigate()
  const location = useLocation()
  const [authStatus, setAuthStatus] = useState<"loading" | "ok" | "unauthorized">(
    !DISABLE_REMOTE_API
      ? "loading"
      : typeof sessionStorage !== "undefined" && sessionStorage.getItem(ADMIN_AUTH_KEY)
        ? "ok"
        : "unauthorized"
  )
  const [activeTab, setActiveTab] = useState<AdminTab>("ctas")

  useEffect(() => {
    if (DISABLE_REMOTE_API) return
    const url = apiUrl("/api/admin/me")
    fetch(url, adminAuthFetchInit())
      .then((res) => {
        setAuthStatus(res.ok ? "ok" : "unauthorized")
      })
      .catch(() => setAuthStatus("unauthorized"))
  }, [])

  const handleLogout = async () => {
    if (!DISABLE_REMOTE_API) {
      try {
        await fetch(
          apiUrl("/api/admin/logout"),
          adminAuthFetchInit({ method: "POST" })
        )
      } catch {
        /* best effort */
      }
      setStoredAdminJwt(null)
    } else {
      try {
        sessionStorage.removeItem(ADMIN_AUTH_KEY)
      } catch {
        /* storage unavailable */
      }
    }
    navigate("/admin/login", { replace: true })
  }

  if (authStatus === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg)]">
        <p className="text-[var(--color-text-muted)]">Checking auth…</p>
      </div>
    )
  }
  if (authStatus === "unauthorized") {
    return <Navigate to="/admin/login" state={{ from: location }} replace />
  }

  const activeMeta = TABS.find((t) => t.id === activeTab) ?? TABS[0]

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[var(--color-bg)]/85 backdrop-blur-2xl">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--color-accent)]/45 to-transparent"
          aria-hidden
        />

        {/* Desktop: three-column command bar */}
        <div className="mx-auto hidden max-w-6xl items-center gap-8 px-8 py-4 lg:grid lg:grid-cols-[1fr_auto_1fr]">
          <div className="flex min-w-0 items-center gap-4">
            <div
              className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-bg-elevated)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
              aria-hidden
            >
              <span className="font-display text-sm font-bold tracking-tight text-[var(--color-accent)]">
                PPF
              </span>
              <span className="absolute -bottom-px left-2 right-2 h-px bg-[var(--color-accent)]/50" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-[11px] font-semibold uppercase tracking-[0.32em] text-[var(--color-label-red)]">
                Pak-Palestine Forum
              </p>
              <p className="mt-0.5 font-display text-lg font-semibold tracking-tight text-[var(--color-text)]">
                Admin
              </p>
            </div>
          </div>

          <nav
            className="justify-self-center"
            aria-label="Admin sections"
          >
            <div className="relative inline-flex items-stretch rounded-2xl border border-white/[0.09] bg-black/25 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              {TABS.map((tab) => {
                const Icon = tab.icon
                const active = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative inline-flex min-w-[9.5rem] flex-col items-start gap-0.5 rounded-xl px-5 py-2.5 text-left transition-all duration-200",
                      active
                        ? "bg-[var(--color-surface)] text-[var(--color-text)] shadow-[0_10px_28px_-16px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.07)] ring-1 ring-white/12"
                        : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]",
                    )}
                  >
                    <span className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight">
                      <Icon
                        className={cn(
                          "h-3.5 w-3.5",
                          active ? "text-[var(--color-accent)]" : "opacity-60 group-hover:opacity-90",
                        )}
                        strokeWidth={2.25}
                        aria-hidden
                      />
                      {tab.label}
                    </span>
                    <span
                      className={cn(
                        "pl-5 text-[10px] font-medium uppercase tracking-[0.16em]",
                        active ? "text-[var(--color-text-muted)]" : "text-white/30",
                      )}
                    >
                      {tab.hint}
                    </span>
                  </button>
                )
              })}
            </div>
          </nav>

          <div className="flex items-center justify-end gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-[var(--color-text)] transition hover:border-[var(--color-accent)]/40 hover:bg-[var(--color-accent)]/10"
            >
              View site
              <ArrowUpRight className="h-4 w-4 text-[var(--color-accent)]" strokeWidth={2.25} aria-hidden />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[var(--color-text-muted)] transition hover:bg-white/[0.05] hover:text-[var(--color-text)]"
            >
              <LogOut className="h-4 w-4" strokeWidth={2.25} aria-hidden />
              Log out
            </button>
          </div>
        </div>

        {/* Mobile / tablet bar */}
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-4 sm:px-6 lg:hidden">
          <div className="min-w-0 shrink-0">
            <p className="font-display text-[10px] font-semibold uppercase tracking-[0.28em] text-[var(--color-label-red)]">
              PPF
            </p>
            <p className="mt-0.5 truncate font-display text-sm font-semibold tracking-tight text-[var(--color-text)]">
              Admin
            </p>
          </div>

          <nav className="mx-auto flex min-w-0 flex-1 justify-center" aria-label="Admin sections">
            <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.04] p-1">
              {TABS.map((tab) => {
                const Icon = tab.icon
                const active = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-[var(--color-surface)] text-[var(--color-text)] ring-1 ring-white/10"
                        : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]",
                    )}
                  >
                    <Icon
                      className={cn("h-3.5 w-3.5", active ? "text-[var(--color-accent)]" : "opacity-70")}
                      strokeWidth={2.25}
                      aria-hidden
                    />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-xs font-semibold text-[var(--color-text)]"
            >
              Site
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--color-accent)]" strokeWidth={2.25} aria-hidden />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center rounded-lg p-2 text-[var(--color-text-muted)]"
              aria-label="Log out"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={2.25} />
            </button>
          </div>
        </div>
      </header>

      <div className="relative overflow-hidden border-b border-white/[0.06] bg-[var(--color-bg-elevated)]/35">
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-[var(--color-accent)]/[0.06] to-transparent"
          aria-hidden
        />
        <div
          className={cn(
            "relative mx-auto flex items-end justify-between gap-4 px-4 py-7 sm:px-6 sm:py-9 lg:px-8",
            activeTab === "team" ? "max-w-4xl" : "max-w-3xl lg:max-w-4xl",
          )}
        >
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[var(--color-text-muted)]">
              {activeMeta.hint}
            </p>
            <h1 className="font-display mt-2 text-2xl font-semibold tracking-tight text-[var(--color-text)] sm:text-3xl lg:text-[2.15rem]">
              {activeMeta.label}
            </h1>
          </div>
        </div>
      </div>

      <main
        className={cn(
          "mx-auto px-4 py-8 sm:px-6 sm:py-10 lg:px-8",
          activeTab === "team" ? "max-w-4xl" : "max-w-3xl lg:max-w-4xl",
        )}
      >
        {activeTab === "ctas" ? <AdminCtas /> : <AdminTeam />}
      </main>
    </div>
  )
}
