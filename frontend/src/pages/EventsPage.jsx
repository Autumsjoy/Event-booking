import { useEffect, useState } from 'react';
import { api } from '../api/client';
import BookDialog from '../components/BookDialog';
import { useToast } from '../components/Toast';
import TicketCard from '../components/TicketCard';
import { formatPrice } from '../lib/format';

const EMPTY = { q: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };
const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

export default function EventsPage() {
  const toast = useToast();
  const [filters, setFilters] = useState(EMPTY);
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const hasFilters = Object.values(filters).some(Boolean);
  const change = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));

  // Debounced fetch: typing in the search box should not fire a request per keystroke.
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = hasFilters ? await api.searchEvents(filters) : await api.listEvents();
        if (!cancelled) {
          setEvents(data);
          setError('');
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [filters, hasFilters, reloadKey]);

  function handleBooked(b) {
    setBooking(null);
    setReloadKey((k) => k + 1);
    toast(`Booked ${b.tickets} ticket${b.tickets > 1 ? 's' : ''} for ${b.event.name} · ${formatPrice(b.totalPrice)}`);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-4xl font-extrabold">What’s on</h1>
      <p className="mt-1 text-ink-soft">Upcoming events, soonest first.</p>

      <form className="mt-6 grid gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="lg:col-span-2"><label className="label" htmlFor="q">Name or venue</label><input id="q" className="field" placeholder="Jazz, Riverside…" value={filters.q} onChange={change('q')} /></div>
        <div>
          <label className="label" htmlFor="category">Category</label>
          <select id="category" className="field" value={filters.category} onChange={change('category')}>
            <option value="">All</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div><label className="label" htmlFor="from">From</label><input id="from" type="date" className="field" value={filters.from} onChange={change('from')} /></div>
        <div><label className="label" htmlFor="to">To</label><input id="to" type="date" className="field" value={filters.to} onChange={change('to')} /></div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label" htmlFor="min">Min price</label><input id="min" type="number" min="0" className="field" value={filters.minPrice} onChange={change('minPrice')} /></div>
          <div><label className="label" htmlFor="max">Max price</label><input id="max" type="number" min="0" className="field" value={filters.maxPrice} onChange={change('maxPrice')} /></div>
        </div>
        {hasFilters && (
          <div className="sm:col-span-2 lg:col-span-6">
            <button type="button" className="text-sm font-semibold text-stub underline" onClick={() => setFilters(EMPTY)}>Clear all filters</button>
          </div>
        )}
      </form>

      <section className="mt-8 grid gap-6" aria-live="polite">
        {error && <p role="alert" className="rounded-lg bg-danger/10 p-4 font-semibold text-danger">{error}</p>}
        {!error && events === null && <p className="text-ink-soft">Loading events…</p>}
        {!error && events?.length === 0 && (
          <p className="rounded-2xl border-2 border-dashed border-ink/20 p-8 text-center text-ink-soft">
            {hasFilters ? 'No events match these filters. Try widening your search.' : 'No upcoming events yet. Check back soon.'}
          </p>
        )}
        {events?.map((event) => <TicketCard key={event.id} event={event} onBook={setBooking} />)}
      </section>

      {booking && <BookDialog event={booking} onClose={() => setBooking(null)} onBooked={handleBooked} />}
    </main>
  );
}
