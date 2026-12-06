/** "6 декември 2026" — always in Macedonian, independent of the browser. */
const MONTHS = ['јануари', 'февруари', 'март', 'април', 'мај', 'јуни', 'јули', 'август', 'септември', 'октомври', 'ноември', 'декември']

export function formatDate(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

/** Average rating with one decimal ("4,8") and the count, from approved rows. */
export function ratingSummary(reviews = []) {
  if (!reviews.length) return null
  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
  return { average: Math.round(avg * 10) / 10, count: reviews.length }
}

/** "1 мислење" / "5 мислења" */
export function reviewsLabel(n) {
  return `${n} ${n === 1 ? 'мислење' : 'мислења'}`
}
