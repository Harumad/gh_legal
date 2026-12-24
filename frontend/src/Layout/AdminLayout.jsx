import { useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { ShieldAlert, ShieldCheck, LogOut, Database } from 'lucide-react'
import useAuthStore from '../Store/AuthStore.js'
import { AdminSidebar } from '../Components/layout/AdminSidebar.jsx'
import { AdminNavProvider } from '../Components/layout/AdminNavContext.jsx'
import { PageLoader } from '../Components/ui/Spinner.jsx'
import { SkipLink } from '../Components/ui/SkipLink.jsx'
import { Logo } from '../Components/layout/Logo.jsx'
import { Toaster } from '../Components/ui/Toast'

export default function AdminLayout() {
  const user = useAuthStore((state) => state.user)
  const profile = useAuthStore((state) => state.profile)
  const loading = useAuthStore((state) => state.loading)
  const logout = useAuthStore((state) => state.logout)
  const [tab, setTab] = useState('overview')

  if (loading) return <PageLoader label="Checking platform access" />
  if (!user) return <Navigate to="/login" replace />

  if (profile?.accountRole !== 'admin') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 text-center shadow-popover">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold">Access restricted</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Platform administration is limited to Super Admins. Your account does not have this role.
          </p>
          <button
            onClick={() => logout()}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </div>
    )
  }

  return (
    <AdminNavProvider tab={tab} setTab={setTab}>
      <div className="flex h-screen flex-col overflow-hidden bg-background">
        <SkipLink />
        <header className="sticky top-0 z-30 flex min-h-14 shrink-0 items-center gap-3 border-b border-border bg-card/85 px-4 backdrop-blur-xl lg:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="hidden leading-tight lg:block">
              <p className="text-sm font-bold">AILegal AI Â· Platform Admin</p>
              <p className="text-[10px] text-muted-foreground">Platform operator console</p>
            </div>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-lg border border-border bg-muted px-2.5 py-1.5 text-xs text-muted-foreground md:flex">
              <Database className="h-3.5 w-3.5" /> Platform-wide
            </span>
            <button
              onClick={() => logout()}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-destructive transition-colors hover:bg-destructive/10"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </header>

        <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
          <AdminSidebar />
          <main id="main" className="min-w-0 flex-1 overflow-y-auto p-4 lg:p-6">
            <div className="mx-auto w-full max-w-7xl">
              <Outlet />
            </div>
          </main>
        </div>

        <footer className="shrink-0 border-t border-border px-6 py-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Logo className="h-3.5 w-3.5" /> AILegal AI â€” internal platform console. Authorized personnel only.
          </span>
        </footer>
        <Toaster />
      </div>
    </AdminNavProvider>
  )
}

