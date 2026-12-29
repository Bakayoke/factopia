/** Server clock minus device clock, in ms. Phones can be minutes off. */
let offsetMs = 0

/** Call when a message stamped with the server's time arrives. */
export function syncServerClock(sentAt: number | undefined) {
  if (typeof sentAt === 'number' && Number.isFinite(sentAt)) offsetMs = sentAt - Date.now()
}

/** Current time on the server's clock. Use for anything compared with `endsAt`. */
export function serverNow() {
  return Date.now() + offsetMs
}
