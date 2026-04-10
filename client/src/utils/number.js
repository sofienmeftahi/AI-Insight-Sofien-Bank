export function toNumberIfPossible(value) {
  if (typeof value === 'number') return value
  if (typeof value !== 'string') return value
  const parsed = Number(value.replace(/,/g, '').trim())
  return Number.isNaN(parsed) ? value : parsed
}

export function isNumericLike(value) {
  return typeof toNumberIfPossible(value) === 'number'
}
