# Mario Risk (Mock)

Mock navegable (sin base de datos) en **Next.js App Router** listo para desplegar en **Vercel**.

## Qué incluye
- Login mock + botón **“Continuar como invitado”** (sin restricciones).
- Selección de organización (multi-tenant mock).
- Dashboard (KPIs, Top 5, alertas).
- Sitios: listado + detalle (tabs: zonas, activos, escenarios, evidencias, reportes).
- Activos: listado + detalle (controles checklist, evidencias metadata, escenarios vinculados).
- Amenazas: catálogo + activar/desactivar por sitio.
- Constructor de escenarios + creación en lote (opcional).
- Escenarios: listado + detalle (CARVER inherente y residual) + mitigación.
- Ranking, Catálogo de controles, Plan 30/60/90, Reportes + export CSV.

## Datos (sin BD)
- Todo vive en **LocalStorage** (zustand persist).
- Botón **Reset mock data** en el sidebar para volver al seed inicial.

## Credenciales
- Demo: `demo@demo.com` / `demo`
- Invitado: botón **Continuar como invitado**

## Desarrollo local
```bash
npm run dev
```

Abrir `http://localhost:3000` → te manda a `/login`.

## Deploy en Vercel
- Conecta el repo en Vercel (framework: Next.js)
- Build command: `npm run build`
- Output: default
- Node: **>= 20.9.0** (definido en `package.json`)

## Rutas principales
- Públicas: `/login`, `/org`
- App: `/dashboard`, `/sites`, `/assets`, `/threats`, `/scenario-builder`, `/scenarios`, `/ranking`, `/controls`, `/plans/30-60-90`, `/reports`
