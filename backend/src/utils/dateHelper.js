// Helper for Indian Date and Time formatting
export const getTodayDateStr = () => {
  const d = new Date()
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  return `${dd}/${mm}/${yyyy}`
}

export const getTimeStr = () => {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

/** Apply fromDate/toDate (YYYY-MM-DD) against a DD/MM/YYYY string field via $expr. */
export function applyDateRangeFilter(query, field, fromDate, toDate) {
  if (!fromDate && !toDate) return query
  const parsed = {
    $dateFromString: {
      dateString: `$${field}`,
      format: '%d/%m/%Y',
      onError: null,
      onNull: null,
    },
  }
  const parts = []
  if (fromDate) {
    parts.push({ $gte: [parsed, new Date(`${fromDate}T00:00:00`)] })
  }
  if (toDate) {
    parts.push({ $lte: [parsed, new Date(`${toDate}T23:59:59`)] })
  }
  const rangeExpr = parts.length === 1 ? parts[0] : { $and: parts }
  if (query.$expr) {
    query.$expr = { $and: [query.$expr, rangeExpr] }
  } else {
    query.$expr = rangeExpr
  }
  return query
}
