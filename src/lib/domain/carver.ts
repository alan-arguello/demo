import type { CarverBand, CarverScores } from "@/lib/domain/types"

export function clampScore(value: number) {
  if (!Number.isFinite(value)) return 1
  return Math.min(10, Math.max(1, Math.round(value)))
}

export function carverTotal(scores: CarverScores) {
  return (
    clampScore(scores.c) +
    clampScore(scores.a) +
    clampScore(scores.r) +
    clampScore(scores.v) +
    clampScore(scores.e) +
    clampScore(scores.rec)
  )
}

export function carverBand(total: number): CarverBand {
  if (total <= 20) return "Bajo"
  if (total <= 35) return "Medio"
  if (total <= 50) return "Alto"
  return "Crítico"
}

export function formatScenarioPreview(input: {
  situationalContext: string
  event: string
  operationalImpact: string
  legalImpact?: string
  financialImpact?: string
}) {
  const parts: string[] = []
  parts.push(`Dado ${input.situationalContext || "…"},`)
  parts.push(`ocurre ${input.event || "…"},`)
  parts.push(`afecta ${input.operationalImpact || "…"} `)

  const tail: string[] = []
  if (input.legalImpact) tail.push(`impacto legal: ${input.legalImpact}`)
  if (input.financialImpact)
    tail.push(`impacto financiero: ${input.financialImpact}`)

  if (tail.length > 0) {
    parts.push(`causando ${tail.join(" y ")}.`)
  } else {
    parts.push("causando impactos operativos.")
  }

  return parts.join(" ")
}

