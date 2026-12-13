import { Clock } from '../clock';
import { ConflictError, NotFoundError } from '../errors';
import { EventDto, toEventDto } from '../models';
import { EventRepository } from '../repositories/eventRepository';
import { CreateEventInput, UpdateEventInput } from '../validation/eventSchemas';

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  listUpcoming(): EventDto[] {
    return this.events.listUpcoming(this.clock().toISOString()).map(toEventDto);
  }

  create(input: CreateEventInput): EventDto {
    return toEventDto(this.events.create(input));
  }

  update(id: number, changes: UpdateEventInput): EventDto {
    this.requireEvent(id);
    return toEventDto(this.events.update(id, changes) ?? this.requireEvent(id));
  }

  remove(id: number): void {
    this.requireEvent(id);
    if (this.events.hasConfirmedBookings(id)) {
      throw new ConflictError('Cannot delete an event that has confirmed bookings');
    }
    this.events.delete(id);
  }

  addSeats(id: number, seats: number): EventDto {
    this.requireEvent(id);
    this.events.incrementSeats(id, seats);
    return toEventDto(this.requireEvent(id));
  }

  private requireEvent(id: number) {
    const event = this.events.findById(id);
    if (!event) throw new NotFoundError('Event not found');
    return event;
  }
}
