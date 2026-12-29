import { format, addMinutes, parseISO } from 'date-fns'

/** Format wait time: "12 min" or "1h 5 min" */
export function formatWait(minutes) {
  if (!minutes && minutes !== 0) return '—'
  const m = Math.round(minutes)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  const rem = m % 60
  return rem === 0 ? `${h}h` : `${h}h ${rem}m`
}

/** Format LocalDateTime string → "3:45 PM" */
export function formatTime(dt) {
  if (!dt) return '—'
  try {
    return format(typeof dt === 'string' ? parseISO(dt) : dt, 'h:mm a')
  } catch { return '—' }
}

/** Format LocalDateTime → "Apr 22, 3:45 PM" */
export function formatDateTime(dt) {
  if (!dt) return '—'
  try {
    return format(typeof dt === 'string' ? parseISO(dt) : dt, 'MMM d, h:mm a')
  } catch { return '—' }
}

/** Format seconds to "2m 30s" */
export function formatSeconds(sec) {
  if (!sec) return '—'
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

/** Status → badge CSS class */
export function statusBadge(status) {
  const map = {
    OPEN: 'badge-open', PAUSED: 'badge-paused', CLOSED: 'badge-closed',
    WAITING: 'badge-waiting', CALLED: 'badge-called',
    IN_SERVICE: 'badge-service', COMPLETED: 'badge-done', SKIPPED: 'badge-done',
  }
  return map[status] || 'badge'
}

/** Status human label */
export function statusLabel(status) {
  const map = {
    OPEN: 'Open', PAUSED: 'Paused', CLOSED: 'Closed',
    WAITING: 'Waiting', CALLED: 'Called!', IN_SERVICE: 'In Service',
    COMPLETED: 'Completed', SKIPPED: 'Skipped', MISSED: 'Missed',
  }
  return map[status] || status
}

/** Error message from axios error */
export function getErrorMessage(err) {
  return err?.response?.data?.message || err?.message || 'Something went wrong'
}

/** 0-23 → "3 PM" */
export function hourLabel(h) {
  if (h === 0)  return '12 AM'
  if (h === 12) return '12 PM'
  return h < 12 ? `${h} AM` : `${h - 12} PM`
}
