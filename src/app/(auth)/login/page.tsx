"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { toast } from "sonner"

import type { SessionUser } from "@/lib/domain/types"
import { useMockStore } from "@/lib/store/mock-store"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const schema = z.object({
  email: z.string().email("Ingresa un email válido."),
  password: z.string().min(1, "Ingresa tu contraseña."),
})

type FormValues = z.infer<typeof schema>

export default function LoginPage() {
  const router = useRouter()
  const setSession = useMockStore((s) => s.setSession)
  const setCurrentOrgId = useMockStore((s) => s.setCurrentOrgId)

  const [loading, setLoading] = useState(false)
  const [recoverOpen, setRecoverOpen] = useState(false)
  const [recoverEmail, setRecoverEmail] = useState("")

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "demo@demo.com", password: "demo" },
  })

  const doLogin = async (values: FormValues) => {
    setLoading(true)
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      })
      const json = (await res.json().catch(() => null)) as
        | { ok: true; session: SessionUser }
        | { ok: false; error?: string }
        | null

      if (!json?.ok) {
        toast.error(json?.error ?? "No se pudo iniciar sesión.")
        return
      }

      setSession(json.session)
      setCurrentOrgId(null)
      toast.success("Sesión iniciada.")
      router.push("/org")
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  const doGuest = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/auth/guest", { method: "POST" })
      const json = (await res.json().catch(() => null)) as
        | { ok: true; session: SessionUser }
        | { ok: false; error?: string }
        | null

      if (!json?.ok) {
        toast.error(json?.error ?? "No se pudo entrar como invitado.")
        return
      }

      setSession(json.session)
      setCurrentOrgId(null)
      toast.success("Entraste como invitado.")
      router.push("/org")
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  const doSso = async () => {
    await doLogin({ email: "demo@demo.com", password: "demo" })
  }

  const doRecover = async () => {
    if (!recoverEmail.trim()) {
      toast.error("Ingresa un email.")
      return
    }
    toast.success("Si el email existe, enviamos instrucciones (mock).")
    setRecoverOpen(false)
  }

  return (
    <Card className="w-full">
      <CardHeader className="space-y-2">
        <CardTitle className="text-2xl">Mario Risk</CardTitle>
        <p className="text-sm text-muted-foreground">
          Mock navegable (sin BD).{" "}
          <Link href="/org" className="underline underline-offset-4">
            Ir a organizaciones
          </Link>
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit(doLogin)}
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...form.register("email")} />
            {form.formState.errors.email?.message ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Contraseña</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              {...form.register("password")}
            />
            {form.formState.errors.password?.message ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.password.message}
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-between">
            <Dialog open={recoverOpen} onOpenChange={setRecoverOpen}>
              <DialogTrigger asChild>
                <Button type="button" variant="link" className="px-0">
                  Recuperar contraseña
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Recuperar contraseña</DialogTitle>
                  <DialogDescription>
                    Flujo mock: no se envía nada real.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-2">
                  <Label htmlFor="recoverEmail">Email</Label>
                  <Input
                    id="recoverEmail"
                    value={recoverEmail}
                    onChange={(e) => setRecoverEmail(e.target.value)}
                    placeholder="tu@email.com"
                  />
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setRecoverOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={doRecover}>Enviar</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={doSso}
            >
              SSO (mock)
            </Button>
          </div>

          <Button className="w-full" disabled={loading} type="submit">
            {loading ? "Entrando..." : "Iniciar sesión"}
          </Button>
        </form>

        <div className="space-y-3">
          <div className="text-center text-xs text-muted-foreground">
            o
          </div>
          <Button
            className="w-full"
            variant="secondary"
            disabled={loading}
            onClick={doGuest}
          >
            Continuar como invitado
          </Button>
          <p className="text-xs text-muted-foreground">
            Credenciales demo: <span className="font-mono">demo@demo.com</span>{" "}
            / <span className="font-mono">demo</span>
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
