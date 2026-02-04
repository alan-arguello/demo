import { SessionSync } from "@/components/session-sync"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      <SessionSync />
      <div className="mx-auto flex min-h-dvh w-full max-w-md items-center px-6 py-10">
        {children}
      </div>
    </div>
  )
}

