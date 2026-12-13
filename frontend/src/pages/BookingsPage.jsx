import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../components/Toast';
import { canCancel } from '../lib/eventStatus';
import { formatDate, formatPrice, formatTime } from '../lib/format';

export default function BookingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(null); // id of the booking awaiting "Yes, cancel"

  const load = () => api.myBookings().then(setBookings).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  async function cancel(booking) {
    try {
      await api.cancelBooking(booking.id);
      toast(`Cancelled your booking for ${booking.event.name}`);
      setConfirming(null);
      load();
    } catch (err) {
      toast(err.message, 'error');
      setConfirming(null);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-4xl font-extrabold">My bookings</h1>
      {error && <p role="alert" className="mt-4 font-semibold text-danger">{error}</p>}
      {bookings === null && !error && <p className="mt-4 text-ink-soft">Loading…</p>}
      {bookings?.length === 0 && (
        <p className="mt-6 rounded-2xl border-2 border-dashed border-ink/20 p-8 text-center text-ink-soft">
          You haven’t booked anything yet. <Link className="font-semibold text-stub underline" to="/">Find an event</Link>
        </p>
      )}

      <ul className="mt-6 grid gap-4">
        {bookings?.map((b) => {
          const cancelled = b.status === 'cancelled';
          return (
            <li key={b.id} className={`rounded-2xl bg-white p-5 shadow-sm ${cancelled ? 'opacity-70' : ''}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold">{b.event.name}</h2>
                  <p className="text-ink-soft">{b.event.venue} · {formatDate(b.event.dateTime)} at {formatTime(b.event.dateTime)}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-sm font-bold ${cancelled ? 'bg-ink/10 text-ink-soft' : 'bg-ok/10 text-ok'}`}>{cancelled ? 'Cancelled' : 'Confirmed'}</span>
              </div>
              <p className="mt-3 text-sm text-ink-soft">
                {b.tickets} ticket{b.tickets > 1 ? 's' : ''} · <strong className="text-ink">{formatPrice(b.totalPrice)}</strong> · Booked {formatDate(b.bookedAt)}
              </p>
              {canCancel(b) && (
                <div className="mt-4 flex items-center gap-2">
                  {confirming === b.id ? (
                    <>
                      <span className="text-sm font-semibold">Cancel this booking?</span>
                      <button className="btn-danger" onClick={() => cancel(b)}>Yes, cancel</button>
                      <button className="btn-ghost" onClick={() => setConfirming(null)}>Keep it</button>
                    </>
                  ) : (
                    <button className="btn-ghost" onClick={() => setConfirming(b.id)}>Cancel booking</button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
