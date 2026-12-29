export function scheduledRequest(header: string | null, secret?: string) {
  return !!secret?.trim() && header === 'Bearer ' + secret
}

export function needsRefresh(now: Date, catalog: string, channels: string) {
  if (now.getUTCHours() < 5) return false
  const today = now.toISOString().slice(0, 10)
  return !catalog.startsWith(today) || !channels.startsWith(today)
}
