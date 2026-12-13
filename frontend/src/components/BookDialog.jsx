import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { formatPrice } from '../lib/format';

/** Modal that lets the user pick a ticket count (1…seats available) and confirm the booking. */
export default function BookDialog({ event, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const max = event.seatsAvailable;

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = (n) => setTickets(Math.min(max, Math.max(1, Number.isNaN(n) ? 1 : n)));

  async function confirm() {
    setBusy(true);
    setError('');
    try {
      onBooked(await api.book(event.id, tickets));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-4 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="book-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 id="book-title" className="text-2xl font-extrabold">Book {event.name}</h2>
        <p className="mt-1 text-sm text-ink-soft">{event.seatsAvailable} seats left · {formatPrice(event.price)} each</p>

        <label htmlFor="tickets" className="label mt-5">Number of tickets</label>
        <div className="flex items-center gap-2">
          <button type="button" className="btn-ghost !px-3" aria-label="Fewer tickets" disabled={tickets <= 1} onClick={() => set(tickets - 1)}>−</button>
          <input id="tickets" type="number" min={1} max={max} value={tickets} onChange={(e) => set(parseInt(e.target.value, 10))} className="field w-20 text-center" />
          <button type="button" className="btn-ghost !px-3" aria-label="More tickets" disabled={tickets >= max} onClick={() => set(tickets + 1)}>+</button>
        </div>

        <p className="mt-5 flex items-baseline justify-between border-t border-dashed border-ink/20 pt-4">
          <span className="text-ink-soft">Total</span>
          <span className="font-display text-2xl font-extrabold">{formatPrice(event.price * tickets)}</span>
        </p>

        {error && <p role="alert" className="mt-3 text-sm font-semibold text-danger">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button className="btn-ghost" onClick={onClose}>Keep browsing</button>
          <button className="btn-primary" onClick={confirm} disabled={busy}>{busy ? 'Booking…' : `Confirm ${tickets} ticket${tickets > 1 ? 's' : ''}`}</button>
        </div>
      </div>
    </div>
  );
}
