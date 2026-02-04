export function toCsv(headers: string[], rows: Array<Array<string | number>>) {
  const escape = (value: string | number) => {
    const s = String(value ?? "")
    const needsQuotes = /[",\n]/.test(s)
    const escaped = s.replaceAll('"', '""')
    return needsQuotes ? `"${escaped}"` : escaped
  }

  const lines = [
    headers.map(escape).join(","),
    ...rows.map((r) => r.map(escape).join(",")),
  ]
  return lines.join("\n")
}

export function downloadTextFile(params: {
  filename: string
  content: string
  mimeType?: string
}) {
  const blob = new Blob([params.content], {
    type: params.mimeType ?? "text/plain;charset=utf-8",
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = params.filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function parseCsv(text: string) {
  // Minimal CSV parser (comma-separated, supports quoted fields).
  const rows: string[][] = []
  let currentRow: string[] = []
  let currentField = ""
  let inQuotes = false

  const pushField = () => {
    currentRow.push(currentField)
    currentField = ""
  }
  const pushRow = () => {
    rows.push(currentRow)
    currentRow = []
  }

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const next = text[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"'
        i++
        continue
      }
      if (ch === '"') {
        inQuotes = false
        continue
      }
      currentField += ch
      continue
    }

    if (ch === '"') {
      inQuotes = true
      continue
    }
    if (ch === ",") {
      pushField()
      continue
    }
    if (ch === "\n") {
      pushField()
      pushRow()
      continue
    }
    if (ch === "\r") continue
    currentField += ch
  }

  pushField()
  if (currentRow.length > 1 || currentRow[0] !== "") pushRow()
  return rows
}
