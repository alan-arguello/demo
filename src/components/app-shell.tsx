"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import {
  BarChart3,
  Building2,
  CalendarClock,
  FileText,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Wand2,
} from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import {
  getOrgById,
  useMockStore,
  type MockData,
} from "@/lib/store/mock-store"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"

type NavItem = {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/sites", label: "Sitios", icon: Building2 },
  { href: "/assets", label: "Activos", icon: BoxesIcon },
  { href: "/threats", label: "Amenazas", icon: ShieldAlert },
  { href: "/scenario-builder", label: "Constructor", icon: Wand2 },
  { href: "/scenarios", label: "Escenarios", icon: ListChecks },
  { href: "/ranking", label: "Ranking", icon: BarChart3 },
  { href: "/controls", label: "Controles", icon: ShieldCheck },
  { href: "/plans/30-60-90", label: "Plan 30/60/90", icon: CalendarClock },
  { href: "/reports", label: "Reportes", icon: FileText },
]

function BoxesIcon(props: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-4", props.className)}
      aria-hidden
    >
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  )
}

function getCurrentOrg(data: MockData, currentOrgId: string | null) {
  return getOrgById(data, currentOrgId)
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [resetOpen, setResetOpen] = useState(false)

  const session = useMockStore((s) => s.session)
  const currentOrgId = useMockStore((s) => s.currentOrgId)
  const data = useMockStore((s) => s.data)
  const resetData = useMockStore((s) => s.resetData)
  const setSession = useMockStore((s) => s.setSession)
  const setCurrentOrgId = useMockStore((s) => s.setCurrentOrgId)

  const currentOrg = useMemo(
    () => getCurrentOrg(data, currentOrgId),
    [currentOrgId, data]
  )

  const userLabel = session?.isGuest ? "Invitado" : session?.email ?? "Usuario"
  const roleLabel = session?.role ?? "—"

  const doLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" })
    setSession(null)
    setCurrentOrgId(null)
    toast.success("Sesión cerrada.")
    router.push("/login")
    router.refresh()
  }

  const doReset = () => {
    resetData()
    toast.success("Datos mock reiniciados.")
    setResetOpen(false)
  }

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto flex min-h-dvh w-full max-w-[1600px]">
        <aside className="hidden w-64 flex-col border-r bg-card md:flex">
          <div className="flex items-center gap-2 px-5 py-4">
            <div className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
              MR
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold">Mario Risk</div>
              <div className="text-xs text-muted-foreground">Mock</div>
            </div>
          </div>
          <Separator />
          <nav className="flex flex-1 flex-col gap-1 p-3">
            {NAV.map((item) => {
              const Icon = item.icon
              const active =
                pathname === item.href || pathname.startsWith(item.href + "/")
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                    active && "bg-accent text-accent-foreground"
                  )}
                >
                  <Icon className="size-4" />
                  {item.label}
                </Link>
              )
            })}
          </nav>
          <div className="p-3">
            <Dialog open={resetOpen} onOpenChange={setResetOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full">
                  <RefreshCw className="size-4" />
                  Reset mock data
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Reiniciar datos</DialogTitle>
                  <DialogDescription>
                    Esto reemplaza los datos locales por el seed inicial.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setResetOpen(false)}
                  >
                    Cancelar
                  </Button>
                  <Button onClick={doReset}>Reiniciar</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-background/80 px-4 py-3 backdrop-blur md:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" className="md:hidden">
                    <Menu className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  <DropdownMenuLabel>Navegación</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {NAV.map((item) => (
                    <DropdownMenuItem key={item.href} asChild>
                      <Link href={item.href}>{item.label}</Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">
                  {currentOrg?.name ?? "—"}
                </div>
                <div className="truncate text-xs text-muted-foreground">
                  Organización
                </div>
              </div>

              <Button
                variant="ghost"
                className="hidden md:inline-flex"
                onClick={() => router.push("/org")}
              >
                Cambiar
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="md:hidden"
                onClick={() => setResetOpen(true)}
              >
                <RefreshCw className="size-4" />
                Reset
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">
                    <span className="max-w-[180px] truncate">{userLabel}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuLabel className="space-y-1">
                    <div className="text-sm">{userLabel}</div>
                    <div className="text-xs font-normal text-muted-foreground">
                      Rol: {roleLabel}
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push("/org")}>
                    Cambiar organización
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={doLogout}>
                    <LogOut className="size-4" />
                    Cerrar sesión
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="min-w-0 flex-1 px-4 py-6 md:px-6">{children}</main>
        </div>
      </div>
    </div>
  )
}
