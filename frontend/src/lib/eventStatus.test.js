import { canBook, canCancel, eventStatus } from './eventStatus';

const now = new Date('2030-01-01T12:00:00Z');
const event = (over = {}) => ({ dateTime: '2030-02-01T12:00:00Z', seatsAvailable: 5, ...over });

describe('eventStatus', () => {
  it('is open for a future event with seats', () => expect(eventStatus(event(), now)).toBe('open'));
  it('is sold-out when no seats remain', () => expect(eventStatus(event({ seatsAvailable: 0 }), now)).toBe('sold-out'));
  it('is started when the start time has passed', () => expect(eventStatus(event({ dateTime: '2029-12-31T00:00:00Z' }), now)).toBe('started'));
  it('is started exactly at the start time', () => expect(eventStatus(event({ dateTime: now.toISOString() }), now)).toBe('started'));
  it('reports started before sold-out', () => expect(eventStatus(event({ dateTime: '2029-01-01T00:00:00Z', seatsAvailable: 0 }), now)).toBe('started'));
  it('canBook only when open', () => {
    expect(canBook(event(), now)).toBe(true);
    expect(canBook(event({ seatsAvailable: 0 }), now)).toBe(false);
  });
});

describe('canCancel', () => {
  const booking = (over = {}) => ({ status: 'confirmed', event: { dateTime: '2030-02-01T12:00:00Z' }, ...over });
  it('allows confirmed bookings for future events', () => expect(canCancel(booking(), now)).toBe(true));
  it('blocks already-cancelled bookings', () => expect(canCancel(booking({ status: 'cancelled' }), now)).toBe(false));
  it('blocks bookings for events that have started', () => expect(canCancel(booking({ event: { dateTime: '2029-12-01T00:00:00Z' } }), now)).toBe(false));
});
