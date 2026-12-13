import { useEffect, useState } from 'react';
import { api } from '../api/client';
import EventForm from '../components/EventForm';
import { useToast } from '../components/Toast';
import { formatDate, formatPrice, formatTime } from '../lib/format';

/** Admin console: create, edit, delete events and add seats. */
export default function AdminPage() {
  const toast = useToast();
  const [events, setEvents] = useState(null);
  const [form, setForm] = useState(null); // null = hidden, {} = create, event = edit
  const [seats, setSeats] = useState({});
  const [deleting, setDeleting] = useState(null);

  const load = () => api.listEvents().then(setEvents).catch((e) => toast(e.message, 'error'));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function save(payload) {
    if (form.id) await api.updateEvent(form.id, payload);
    else await api.createEvent(payload);
    toast(form.id ? 'Event updated' : 'Event created');
    setForm(null);
    load();
  }

  async function addSeats(event) {
    try {
      await api.addSeats(event.id, Number(seats[event.id]));
      toast(`Added ${seats[event.id]} seats to ${event.name}`);
      setSeats((s) => ({ ...s, [event.id]: '' }));
      load();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function remove(event) {
    try {
      await api.deleteEvent(event.id);
      toast(`Deleted ${event.name}`);
    } catch (err) {
      toast(err.message, 'error');
    }
    setDeleting(null);
    load();
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-extrabold">Manage events</h1>
        {!form && <button className="btn-primary" onClick={() => setForm({})}>Add event</button>}
      </div>

      {form && <div className="mt-6"><EventForm key={form.id ?? 'new'} event={form.id ? form : null} onSubmit={save} onCancel={() => setForm(null)} /></div>}

      <p className="mt-6 text-sm text-ink-soft">Showing upcoming events.</p>
      {events?.length === 0 && <p className="mt-4 rounded-2xl border-2 border-dashed border-ink/20 p-8 text-center text-ink-soft">No upcoming events. Add the first one.</p>}

      <div className="mt-3 overflow-x-auto rounded-2xl bg-white shadow-sm">
        {events?.length > 0 && (
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="border-b border-ink/10 text-ink-soft">
              <tr>{['Event', 'When', 'Price', 'Seats left', 'Add seats', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id} className="border-b border-ink/5 last:border-0">
                  <td className="px-4 py-3"><p className="font-bold">{e.name}</p><p className="text-ink-soft">{e.code} · {e.venue} · {e.category}</p></td>
                  <td className="px-4 py-3">{formatDate(e.dateTime)}<br />{formatTime(e.dateTime)}</td>
                  <td className="px-4 py-3">{formatPrice(e.price)}</td>
                  <td className="px-4 py-3 font-semibold">{e.seatsAvailable}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <input aria-label={`Seats to add to ${e.name}`} type="number" min="1" className="field !w-20" value={seats[e.id] ?? ''} onChange={(ev) => setSeats((s) => ({ ...s, [e.id]: ev.target.value }))} />
                      <button className="btn-ghost" disabled={!seats[e.id]} onClick={() => addSeats(e)}>Add</button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button className="btn-ghost" onClick={() => { setForm(e); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button>
                      {deleting === e.id ? (
                        <><button className="btn-danger" onClick={() => remove(e)}>Confirm delete</button><button className="btn-ghost" onClick={() => setDeleting(null)}>Keep</button></>
                      ) : (
                        <button className="btn-ghost text-danger" onClick={() => setDeleting(e.id)}>Delete</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
