function cell(value: unknown): string {
  if (value == null) return ''
  if (typeof value === 'object') return ''
  const text = String(value).replace(/"/g, '""')
  return /[",\n]/.test(text) ? `"${text}"` : text
}

export function downloadCsv(rows: Record<string, unknown>[], filename: string) {
  if (!rows.length) return
  const keys = Array.from(
    new Set(rows.flatMap((row) => Object.keys(row).filter((key) => typeof row[key] !== 'object')))
  )
  const lines = [
    keys.join(','),
    ...rows.map((row) => keys.map((key) => cell(row[key])).join(',')),
  ]
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${filename}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
