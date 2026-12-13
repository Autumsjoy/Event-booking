import { useState } from 'react';
import { toLocalInput } from '../lib/format';

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];
const blank = { code: '', name: '', venue: '', category: 'concert', dateTime: '', price: '', seatsAvailable: '' };

/** Create / edit form for admins. When `event` is given the form edits it (seats are changed via "Add seats"). */
export default function EventForm({ event, onSubmit, onCancel }) {
  const editing = Boolean(event);
  const [form, setForm] = useState(
    editing ? { ...event, dateTime: toLocalInput(event.dateTime), price: String(event.price) } : blank,
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const change = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const payload = {
      code: form.code,
      name: form.name,
      venue: form.venue,
      category: form.category,
      dateTime: form.dateTime ? new Date(form.dateTime).toISOString() : '',
      price: Number(form.price),
    };
    if (!editing) payload.seatsAvailable = Number(form.seatsAvailable);
    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-2">
      <h2 className="text-xl font-extrabold sm:col-span-2">{editing ? `Edit ${event.name}` : 'Add an event'}</h2>
      <div><label className="label" htmlFor="f-code">Event code</label><input id="f-code" className="field" required value={form.code} onChange={change('code')} placeholder="JAZZ-001" /></div>
      <div><label className="label" htmlFor="f-name">Name</label><input id="f-name" className="field" required value={form.name} onChange={change('name')} /></div>
      <div><label className="label" htmlFor="f-venue">Venue</label><input id="f-venue" className="field" required value={form.venue} onChange={change('venue')} /></div>
      <div>
        <label className="label" htmlFor="f-cat">Category</label>
        <select id="f-cat" className="field" value={form.category} onChange={change('category')}>
          {[...new Set([...CATEGORIES, form.category])].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div><label className="label" htmlFor="f-date">Date and time</label><input id="f-date" type="datetime-local" className="field" required value={form.dateTime} onChange={change('dateTime')} /></div>
      <div><label className="label" htmlFor="f-price">Ticket price</label><input id="f-price" type="number" min="0" step="0.01" className="field" required value={form.price} onChange={change('price')} /></div>
      {!editing && (
        <div><label className="label" htmlFor="f-seats">Seats available</label><input id="f-seats" type="number" min="0" step="1" className="field" required value={form.seatsAvailable} onChange={change('seatsAvailable')} /></div>
      )}
      {error && <p role="alert" className="text-sm font-semibold text-danger sm:col-span-2">{error}</p>}
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button className="btn-primary" disabled={busy}>{editing ? 'Save changes' : 'Create event'}</button>
      </div>
    </form>
  );
}
