/** Pure helpers that decide what a user may do with an event or booking. Kept UI-free so they are easy to test. */

/** @returns {'started' | 'sold-out' | 'open'} */
export function eventStatus(event, now = new Date()) {
  if (new Date(event.dateTime) <= now) return 'started';
  if (event.seatsAvailable <= 0) return 'sold-out';
  return 'open';
}

export const canBook = (event, now = new Date()) => eventStatus(event, now) === 'open';

/** A booking can be cancelled while it is confirmed and its event has not started. */
export function canCancel(booking, now = new Date()) {
  return booking.status === 'confirmed' && new Date(booking.event.dateTime) > now;
}
