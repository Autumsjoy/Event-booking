export type Role = 'user' | 'admin';
export type BookingStatus = 'confirmed' | 'cancelled';

export interface UserRow {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

/** What we send to clients about a user — never includes the password hash. */
export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  priceCents: number;
  seatsAvailable: number;
}

/** API representation of an event (price in major currency units). */
export interface EventDto {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  price: number;
  seatsAvailable: number;
}

export interface BookingDto {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  cancelledAt: string | null;
  event: Pick<EventDto, 'id' | 'code' | 'name' | 'venue' | 'category' | 'dateTime'>;
}

export const toEventDto = (row: EventRow): EventDto => ({
  id: row.id,
  code: row.code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  dateTime: row.dateTime,
  price: row.priceCents / 100,
  seatsAvailable: row.seatsAvailable,
});

export const toCents = (amount: number): number => Math.round(amount * 100);
