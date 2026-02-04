import { SessionSync } from "@/components/session-sync"
import { AppShell } from "@/components/app-shell"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SessionSync />
      <AppShell>{children}</AppShell>
    </>
  )
}

