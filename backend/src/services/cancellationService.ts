import { Clock } from '../clock';
import { Db } from '../db';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../errors';
import { BookingDto } from '../models';
import { BookingRepository } from '../repositories/bookingRepository';
import { EventRepository } from '../repositories/eventRepository';

export class CancellationService {
  constructor(
    private readonly db: Db,
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  /**
   * Cancels a booking and returns its tickets to the event. Rules, checked in order:
   * it exists → it belongs to the caller → it is not already cancelled → the event has not started.
   */
  cancel(userId: number, bookingId: number): BookingDto {
    const now = this.clock().toISOString();
    this.db.transaction(() => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) throw new NotFoundError('Booking not found');
      if (booking.userId !== userId) throw new ForbiddenError('You can only cancel your own bookings');
      if (booking.status === 'cancelled') throw new ConflictError('This booking is already cancelled');
      if (booking.event.dateTime <= now) throw new ValidationError('This event has already started, so the booking can no longer be cancelled');

      this.bookings.markCancelled(bookingId, now);
      this.events.incrementSeats(booking.eventId, booking.tickets);
    })();
    return this.bookings.findById(bookingId) as BookingDto;
  }
}
