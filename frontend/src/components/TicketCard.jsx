import { eventStatus } from '../lib/eventStatus';
import { formatDate, formatPrice, formatTime } from '../lib/format';

const BUTTON_LABEL = { open: 'Book tickets', 'sold-out': 'Sold out', started: 'Already started' };

/**
 * An event rendered as a ticket: details on the left, a perforated "stub" with price and the
 * Book button on the right. The two circles on the perforation are the punched notches.
 */
export default function TicketCard({ event, onBook, now = new Date() }) {
  const status = eventStatus(event, now);
  const lowStock = status === 'open' && event.seatsAvailable <= 10;

  return (
    <article className="grid overflow-visible rounded-2xl bg-white shadow-[0_1px_0_rgba(21,26,51,.06),0_14px_28px_-18px_rgba(21,26,51,.45)] md:grid-cols-[1fr_13rem]">
      <div className="p-5 md:p-6">
        <p className="text-sm font-semibold capitalize text-stub">{event.category}</p>
        <h3 className="mt-1 text-2xl font-extrabold leading-tight">{event.name}</h3>
        <p className="mt-1 text-ink-soft">{event.venue}</p>
        <p className="mt-4 text-sm font-semibold">
          {formatDate(event.dateTime)} at {formatTime(event.dateTime)}
        </p>
        <p className={`mt-1 text-sm ${lowStock ? 'font-semibold text-danger' : 'text-ink-soft'}`}>
          {status === 'sold-out' ? 'No seats left' : `${event.seatsAvailable} seats left`}
          <span className="text-ink-faint"> · Code {event.code}</span>
        </p>
      </div>

      <div className="relative flex flex-row items-center justify-between gap-3 border-t-2 border-dashed border-ink/15 p-5 md:flex-col md:items-start md:justify-center md:border-l-2 md:border-t-0">
        <span aria-hidden className="absolute -left-2.5 -top-2.5 h-5 w-5 rounded-full bg-paper" />
        <span aria-hidden className="absolute -right-2.5 -top-2.5 h-5 w-5 rounded-full bg-paper md:-bottom-2.5 md:left-[-0.625rem] md:right-auto md:top-auto" />
        <div>
          <p className="text-sm text-ink-soft">Per ticket</p>
          <p className="font-display text-3xl font-extrabold">{formatPrice(event.price)}</p>
        </div>
        <button className="btn-primary" disabled={status !== 'open'} onClick={() => onBook(event)}>
          {BUTTON_LABEL[status]}
        </button>
      </div>
    </article>
  );
}
