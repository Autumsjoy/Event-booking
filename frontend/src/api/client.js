const TOKEN_KEY = 'ticketing.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Error carrying the API's human-readable message and HTTP status. */
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError('Cannot reach the server. Check that the API is running.', 0);
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || 'Something went wrong', res.status);
  return data;
}

export const api = {
  register: (body) => request('POST', '/auth/register', body),
  login: (body) => request('POST', '/auth/login', body),

  listEvents: () => request('GET', '/events'),
  searchEvents: (params) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null));
    return request('GET', `/events/search?${qs}`);
  },
  createEvent: (body) => request('POST', '/events', body),
  updateEvent: (id, body) => request('PUT', `/events/${id}`, body),
  deleteEvent: (id) => request('DELETE', `/events/${id}`),
  addSeats: (id, seats) => request('POST', `/events/${id}/add-seats`, { seats }),

  book: (id, tickets) => request('POST', `/events/${id}/book`, { tickets }),
  myBookings: () => request('GET', '/bookings/me'),
  cancelBooking: (id) => request('POST', `/bookings/${id}/cancel`),
};
