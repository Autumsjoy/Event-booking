import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TicketCard from './TicketCard';

const now = new Date('2030-01-01T00:00:00Z');
const base = { id: 1, code: 'JAZZ-1', name: 'Jazz Night', venue: 'Blue Hall', category: 'concert', dateTime: '2030-06-01T19:00:00Z', price: 45, seatsAvailable: 20 };

describe('<TicketCard />', () => {
  it('enables the book button for an open event and passes the event on click', async () => {
    const onBook = vi.fn();
    render(<TicketCard event={base} onBook={onBook} now={now} />);
    const button = screen.getByRole('button', { name: /book tickets/i });
    expect(button).toBeEnabled();
    await userEvent.click(button);
    expect(onBook).toHaveBeenCalledWith(base);
  });

  it('disables the button when the event is sold out', () => {
    render(<TicketCard event={{ ...base, seatsAvailable: 0 }} onBook={() => {}} now={now} />);
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables the button when the event has already started', () => {
    render(<TicketCard event={{ ...base, dateTime: '2029-12-31T00:00:00Z' }} onBook={() => {}} now={now} />);
    expect(screen.getByRole('button', { name: /already started/i })).toBeDisabled();
  });

  it('shows how many seats are left', () => {
    render(<TicketCard event={base} onBook={() => {}} now={now} />);
    expect(screen.getByText(/20 seats left/i)).toBeInTheDocument();
  });
});
