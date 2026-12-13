const currency = import.meta.env?.VITE_CURRENCY || 'USD';

export const formatPrice = (amount) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount);

export const formatDate = (iso) =>
  new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));

export const formatTime = (iso) =>
  new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(iso));

/** Converts an ISO string into the value a <input type="datetime-local"> expects (local time). */
export function toLocalInput(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
