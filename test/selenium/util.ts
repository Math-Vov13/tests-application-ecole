function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toLocalInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Re-rolled once per process start so repeated suite runs land on a different
// day and never collide with bookings a previous run left in Redis.
const RUN_SEED_MINUTES = Date.now() % (60 * 24 * 365);
const FAR_FUTURE_MINUTES = 60 * 24 * 60; // ~60 days out

/**
 * A booking slot for a test. Callers in the same run must pass distinct
 * `offsetMinutes` (spaced further apart than any duration used) so slots
 * for the same room never collide with each other within one run.
 */
export function futureSlot(
  offsetMinutes: number,
  durationMinutes = 60
): { startLocal: string; endLocal: string } {
  const minutesFromNow = FAR_FUTURE_MINUTES + RUN_SEED_MINUTES + offsetMinutes;
  const start = new Date(Date.now() + minutesFromNow * 60_000);
  start.setSeconds(0, 0);
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  return { startLocal: toLocalInputValue(start), endLocal: toLocalInputValue(end) };
}

/** A second slot overlapping the given one by half its duration, for conflict tests. */
export function overlappingSlot(slot: { startLocal: string; endLocal: string }, durationMinutes = 60) {
  const start = new Date(slot.startLocal);
  const shifted = new Date(start.getTime() + (durationMinutes / 2) * 60_000);
  const end = new Date(shifted.getTime() + durationMinutes * 60_000);
  return { startLocal: toLocalInputValue(shifted), endLocal: toLocalInputValue(end) };
}
