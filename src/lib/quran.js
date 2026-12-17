export const TOTAL_PAGES = 604

export function quranStats(quran) {
  const page = Math.min(TOTAL_PAGES, Math.max(0, parseInt(quran?.page, 10) || 0))
  const hatim = Math.max(0, parseInt(quran?.hatim, 10) || 0)
  return {
    page, hatim,
    left: TOTAL_PAGES - page,
    percent: Math.round((page / TOTAL_PAGES) * 1000) / 10,
    juz: Math.min(30, Math.floor(Math.max(0, page - 1) / 20) + 1),
    lifetime: hatim * TOTAL_PAGES + page,
  }
}

const HISTORY_LIMIT = 30

export function applyQuranUpdate(previous, { page, hatim, note }, date, at) {
  const before = quranStats(previous)
  const next = quranStats({ page, hatim: hatim ?? before.hatim })
  const read = Math.max(0, next.lifetime - before.lifetime)
  const history = { ...(previous?.history ?? {}) }
  history[date] = { page: next.page, read: (history[date]?.read ?? 0) + read }
  const keep = Object.keys(history).sort().slice(-HISTORY_LIMIT)
  return {
    page: next.page, hatim: next.hatim, note: note ?? previous?.note ?? '', updatedAt: at,
    history: Object.fromEntries(keep.map((d) => [d, history[d]])),
  }
}
