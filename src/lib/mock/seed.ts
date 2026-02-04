import type {
  Asset,
  CarverEvaluation,
  Control,
  Evidence,
  MitigationAction,
  Organization,
  Scenario,
  Site,
  Threat,
  Zone,
} from "@/lib/domain/types"
import { carverBand, carverTotal } from "@/lib/domain/carver"

export type SeedData = {
  orgs: Organization[]
  sites: Site[]
  zones: Zone[]
  assets: Asset[]
  threats: Threat[]
  scenarios: Scenario[]
  evidences: Evidence[]
  evaluations: CarverEvaluation[]
  controls: Control[]
  actions: MitigationAction[]
}

const daysFromNowIso = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()

export function makeSeedData(): SeedData {
  const orgs: Organization[] = [
    { id: "org_acme", name: "ACME Corp" },
    { id: "org_nova", name: "Nova Energy" },
  ]

  const sites: Site[] = [
    {
      id: "site_mty",
      orgId: "org_acme",
      name: "Planta Monterrey",
      country: "México",
      city: "Monterrey",
      type: "Manufactura",
      responsible: "Laura García",
      status: "active",
      address: "Av. Industrial 1200, Monterrey, NL",
      contact: {
        name: "Recepción MTY",
        email: "mty@acme.example",
        phone: "+52 81 0000 0000",
      },
      contextText:
        "Operación 24/7 con dependencia de red OT/IT. Proveedores externos con acceso controlado.",
      contextTags: ["OT", "24/7", "proveedores"],
    },
    {
      id: "site_cdmx",
      orgId: "org_acme",
      name: "Centro CDMX",
      country: "México",
      city: "CDMX",
      type: "Oficinas",
      responsible: "Miguel Torres",
      status: "active",
      address: "Paseo Reforma 100, CDMX",
      contact: {
        name: "Front desk",
        email: "cdmx@acme.example",
        phone: "+52 55 0000 0000",
      },
      contextText:
        "Oficinas administrativas. Alto volumen de visitas y datos sensibles en TI.",
      contextTags: ["visitas", "datos", "TI"],
    },
    {
      id: "site_gdl",
      orgId: "org_acme",
      name: "Hub Guadalajara",
      country: "México",
      city: "Guadalajara",
      type: "Logística",
      responsible: "Sofía Pérez",
      status: "inactive",
      address: "Carretera 45, GDL",
      contact: {
        name: "Seguridad",
        email: "gdl@acme.example",
        phone: "+52 33 0000 0000",
      },
      contextText: "Operación parcial. Reapertura en evaluación.",
      contextTags: ["logística", "parcial"],
    },
    {
      id: "site_hou",
      orgId: "org_nova",
      name: "Refinería Houston",
      country: "Estados Unidos",
      city: "Houston",
      type: "Energía",
      responsible: "James Hill",
      status: "active",
      address: "200 Energy Pkwy, Houston, TX",
      contact: {
        name: "Operations",
        email: "hou@nova.example",
        phone: "+1 713 000 0000",
      },
      contextText:
        "Alta criticidad operacional. Integración con proveedores de mantenimiento.",
      contextTags: ["alta criticidad", "proveedores"],
    },
    {
      id: "site_mia",
      orgId: "org_nova",
      name: "Centro Miami",
      country: "Estados Unidos",
      city: "Miami",
      type: "Oficinas",
      responsible: "Ana Ruiz",
      status: "active",
      address: "10 Brickell Ave, Miami, FL",
      contact: {
        name: "Admin",
        email: "mia@nova.example",
        phone: "+1 305 000 0000",
      },
      contextText: "Oficinas regionales con TI distribuida.",
      contextTags: ["regional", "TI"],
    },
  ]

  const zones: Zone[] = [
    {
      id: "zone_mty_ot",
      siteId: "site_mty",
      name: "Zona OT",
      type: "Operación",
      schedule: "24/7",
      criticality: 5,
      notes: "Acceso solo con autorización del responsable OT.",
    },
    {
      id: "zone_mty_it",
      siteId: "site_mty",
      name: "Centro de datos",
      type: "TI",
      schedule: "24/7",
      criticality: 4,
      notes: "Acceso por biométrico y bitácora.",
    },
    {
      id: "zone_cdmx_floor",
      siteId: "site_cdmx",
      name: "Piso 12",
      type: "Oficinas",
      schedule: "9-18",
      criticality: 3,
      notes: "Acceso con gafete.",
    },
    {
      id: "zone_cdmx_net",
      siteId: "site_cdmx",
      name: "Cuarto de red",
      type: "TI",
      schedule: "9-18",
      criticality: 4,
      notes: "Llave bajo resguardo.",
    },
    {
      id: "zone_hou_control",
      siteId: "site_hou",
      name: "Sala de control",
      type: "Operación",
      schedule: "24/7",
      criticality: 5,
      notes: "Acceso restringido y monitoreo CCTV.",
    },
    {
      id: "zone_mia_floor",
      siteId: "site_mia",
      name: "Piso principal",
      type: "Oficinas",
      schedule: "9-18",
      criticality: 3,
      notes: "Visitantes con acompañamiento.",
    },
  ]

  const assets: Asset[] = [
    {
      id: "asset_scada",
      siteId: "site_mty",
      zoneId: "zone_mty_ot",
      name: "Servidor SCADA",
      category: "OT",
      owner: "Equipo OT",
      description: "Servidor para supervisión y control de procesos.",
      dependencies: ["Red OT", "Energía eléctrica"],
      rtoHours: 4,
      rpoHours: 1,
      existingControls: [
        { id: "ac_scada_1", label: "Segmentación de red", checked: true },
        { id: "ac_scada_2", label: "Backups semanales", checked: false },
      ],
      evidenceIds: [],
    },
    {
      id: "asset_ad",
      siteId: "site_cdmx",
      zoneId: "zone_cdmx_net",
      name: "Active Directory",
      category: "TI",
      owner: "Infra TI",
      description: "Directorio corporativo para identidades y acceso.",
      dependencies: ["Red corporativa", "DNS"],
      rtoHours: 8,
      rpoHours: 4,
      existingControls: [
        { id: "ac_ad_1", label: "MFA para admin", checked: true },
        { id: "ac_ad_2", label: "Auditoría de cambios", checked: true },
      ],
      evidenceIds: [],
    },
    {
      id: "asset_erp",
      siteId: "site_cdmx",
      zoneId: "zone_cdmx_floor",
      name: "ERP Finanzas",
      category: "Aplicación",
      owner: "Finanzas",
      description: "Sistema ERP para facturación y contabilidad.",
      dependencies: ["AD", "Base de datos"],
      rtoHours: 24,
      rpoHours: 12,
      existingControls: [{ id: "ac_erp_1", label: "Roles por función", checked: true }],
      evidenceIds: [],
    },
    {
      id: "asset_plc",
      siteId: "site_hou",
      zoneId: "zone_hou_control",
      name: "PLC Línea 3",
      category: "OT",
      owner: "Operaciones",
      description: "Controlador lógico programable de línea crítica.",
      dependencies: ["Red OT", "Ingeniería"],
      rtoHours: 2,
      rpoHours: 1,
      existingControls: [
        { id: "ac_plc_1", label: "Acceso físico restringido", checked: true },
      ],
      evidenceIds: [],
    },
    {
      id: "asset_mail",
      siteId: "site_mia",
      zoneId: "zone_mia_floor",
      name: "Correo corporativo",
      category: "TI",
      owner: "Infra TI",
      description: "Servicio de email y colaboración.",
      dependencies: ["Internet", "Identidad"],
      rtoHours: 12,
      rpoHours: 4,
      existingControls: [
        { id: "ac_mail_1", label: "Antiphishing", checked: true },
        { id: "ac_mail_2", label: "SPF/DKIM", checked: true },
      ],
      evidenceIds: [],
    },
  ]

  const allSiteIds = sites.map((s) => s.id)
  const activeEverywhere: Record<string, boolean> = Object.fromEntries(
    allSiteIds.map((id) => [id, true])
  )

  const threats: Threat[] = [
    {
      id: "thr_ransom",
      name: "Ransomware",
      type: "Ciber",
      description: "Cifrado de sistemas y extorsión.",
      categories: ["TI", "operación"],
      activeBySite: { ...activeEverywhere },
    },
    {
      id: "thr_phishing",
      name: "Phishing dirigido",
      type: "Ciber",
      description: "Suplantación para robo de credenciales.",
      categories: ["identidad", "correo"],
      activeBySite: { ...activeEverywhere },
    },
    {
      id: "thr_ot_intrusion",
      name: "Intrusión en red OT",
      type: "Ciber",
      description: "Acceso no autorizado a sistemas de control industrial.",
      categories: ["OT", "red"],
      activeBySite: { ...activeEverywhere },
    },
    {
      id: "thr_vendor",
      name: "Acceso indebido de proveedor",
      type: "Operativo",
      description: "Proveedor con acceso excesivo o sin monitoreo.",
      categories: ["proveedores", "acceso"],
      activeBySite: { ...activeEverywhere },
    },
    {
      id: "thr_power",
      name: "Falla eléctrica prolongada",
      type: "Físico",
      description: "Interrupción de energía que afecta operación y TI.",
      categories: ["infraestructura"],
      activeBySite: { ...activeEverywhere },
    },
    {
      id: "thr_flood",
      name: "Inundación",
      type: "Físico",
      description: "Daños por agua en instalaciones críticas.",
      categories: ["clima"],
      activeBySite: { ...activeEverywhere },
    },
    {
      id: "thr_theft",
      name: "Robo de equipo",
      type: "Físico",
      description: "Sustracción de laptops/servidores/medios.",
      categories: ["activos", "físico"],
      activeBySite: { ...activeEverywhere },
    },
    {
      id: "thr_data_leak",
      name: "Fuga de información",
      type: "Ciber",
      description: "Exfiltración de datos sensibles.",
      categories: ["datos", "cumplimiento"],
      activeBySite: { ...activeEverywhere },
    },
    {
      id: "thr_misconfig",
      name: "Mala configuración",
      type: "Operativo",
      description: "Cambios sin control que degradan seguridad/operación.",
      categories: ["cambio", "config"],
      activeBySite: { ...activeEverywhere },
    },
    {
      id: "thr_fire",
      name: "Incendio",
      type: "Físico",
      description: "Evento que compromete disponibilidad de zona crítica.",
      categories: ["seguridad", "infraestructura"],
      activeBySite: { ...activeEverywhere },
    },
  ]

  const scenarios: Scenario[] = [
    {
      id: "scn_scada_ransom",
      siteId: "site_mty",
      assetId: "asset_scada",
      threatId: "thr_ransom",
      situationalContext: "existe acceso remoto temporal para mantenimiento",
      event: "un atacante despliega ransomware en el servidor SCADA",
      operationalImpact: "la planta detiene producción por pérdida de control",
      legalImpact: "incumplimiento de contratos de entrega",
      financialImpact: "pérdidas por paro y recuperación",
      evidenceIds: [],
      createdAt: daysFromNowIso(-14),
    },
    {
      id: "scn_ad_phishing",
      siteId: "site_cdmx",
      assetId: "asset_ad",
      threatId: "thr_phishing",
      situationalContext: "usuarios reciben correos de RRHH",
      event: "un usuario entrega credenciales en un sitio falso",
      operationalImpact: "se comprometen cuentas y accesos",
      financialImpact: "costos de respuesta a incidente",
      evidenceIds: [],
      createdAt: daysFromNowIso(-10),
    },
    {
      id: "scn_erp_leak",
      siteId: "site_cdmx",
      assetId: "asset_erp",
      threatId: "thr_data_leak",
      situationalContext: "el ERP contiene datos fiscales y bancarios",
      event: "un actor interno exporta información sin autorización",
      operationalImpact: "afecta procesos de facturación",
      legalImpact: "riesgo regulatorio y contractual",
      financialImpact: "multas y daño reputacional",
      evidenceIds: [],
      createdAt: daysFromNowIso(-7),
    },
    {
      id: "scn_plc_intrusion",
      siteId: "site_hou",
      assetId: "asset_plc",
      threatId: "thr_ot_intrusion",
      situationalContext: "segmentación OT incompleta por proyectos recientes",
      event: "intruso modifica lógica del PLC",
      operationalImpact: "riesgo a seguridad y paro de línea",
      legalImpact: "incidentes de seguridad industrial",
      financialImpact: "pérdidas por paro y auditorías",
      evidenceIds: [],
      createdAt: daysFromNowIso(-20),
    },
    {
      id: "scn_mail_phish",
      siteId: "site_mia",
      assetId: "asset_mail",
      threatId: "thr_phishing",
      situationalContext: "alta rotación de personal temporal",
      event: "campaña de phishing evade filtros",
      operationalImpact: "compromiso de cuentas de correo",
      financialImpact: "fraude por pagos",
      evidenceIds: [],
      createdAt: daysFromNowIso(-3),
    },
  ]

  const evaluations: CarverEvaluation[] = [
    (() => {
      const scores = { c: 9, a: 8, r: 9, v: 8, e: 8, rec: 7 }
      const total = carverTotal(scores)
      return {
        id: "eval_scada_inh",
        scenarioId: "scn_scada_ransom",
        kind: "inherent",
        scores,
        total,
        band: carverBand(total),
        notes: "Alta criticidad por impacto operativo.",
        createdAt: daysFromNowIso(-13),
      }
    })(),
    (() => {
      const scores = { c: 6, a: 7, r: 6, v: 6, e: 7, rec: 6 }
      const total = carverTotal(scores)
      return {
        id: "eval_ad_inh",
        scenarioId: "scn_ad_phishing",
        kind: "inherent",
        scores,
        total,
        band: carverBand(total),
        createdAt: daysFromNowIso(-9),
      }
    })(),
    (() => {
      const scores = { c: 10, a: 9, r: 9, v: 9, e: 8, rec: 8 }
      const total = carverTotal(scores)
      return {
        id: "eval_plc_inh",
        scenarioId: "scn_plc_intrusion",
        kind: "inherent",
        scores,
        total,
        band: carverBand(total),
        createdAt: daysFromNowIso(-19),
      }
    })(),
  ]

  const controls: Control[] = [
    {
      id: "ctl_mfa",
      name: "MFA",
      category: "Identidad",
      description: "Autenticación multifactor en accesos críticos.",
      enabled: true,
    },
    {
      id: "ctl_seg",
      name: "Segmentación de red",
      category: "Red",
      description: "Separación OT/IT con reglas de firewall.",
      enabled: true,
    },
    {
      id: "ctl_backup",
      name: "Backups",
      category: "Continuidad",
      description: "Copias de seguridad probadas y protegidas.",
      enabled: true,
    },
    {
      id: "ctl_awareness",
      name: "Awareness",
      category: "Personas",
      description: "Capacitación contra phishing y mejores prácticas.",
      enabled: true,
    },
  ]

  const actions: MitigationAction[] = [
    {
      id: "act_scada_30_1",
      scenarioId: "scn_scada_ransom",
      title: "Aislar accesos remotos y rotar credenciales",
      horizon: 30,
      dueDate: daysFromNowIso(-2),
      status: "doing",
      controlId: "ctl_seg",
      createdAt: daysFromNowIso(-12),
    },
    {
      id: "act_scada_60_1",
      scenarioId: "scn_scada_ransom",
      title: "Implementar backups inmutables y prueba de restauración",
      horizon: 60,
      dueDate: daysFromNowIso(10),
      status: "todo",
      controlId: "ctl_backup",
      createdAt: daysFromNowIso(-12),
    },
    {
      id: "act_ad_30_1",
      scenarioId: "scn_ad_phishing",
      title: "Ajustar políticas MFA para administradores",
      horizon: 30,
      dueDate: daysFromNowIso(3),
      status: "todo",
      controlId: "ctl_mfa",
      createdAt: daysFromNowIso(-8),
    },
    {
      id: "act_plc_90_1",
      scenarioId: "scn_plc_intrusion",
      title: "Completar segmentación OT y monitoreo de cambios",
      horizon: 90,
      dueDate: daysFromNowIso(-1),
      status: "todo",
      controlId: "ctl_seg",
      createdAt: daysFromNowIso(-18),
    },
  ]

  return {
    orgs,
    sites,
    zones,
    assets,
    threats,
    scenarios,
    evidences: [],
    evaluations,
    controls,
    actions,
  }
}
