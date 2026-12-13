import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BookDialog from './BookDialog';
import { api } from '../api/client';

vi.mock('../api/client', () => ({ api: { book: vi.fn() } }));

const event = { id: 7, name: 'Hamlet', price: 10, seatsAvailable: 3 };

describe('<BookDialog />', () => {
  beforeEach(() => vi.clearAllMocks());

  it('never lets the ticket count go above the seats available or below 1', async () => {
    render(<BookDialog event={event} onClose={() => {}} onBooked={() => {}} />);
    const plus = screen.getByRole('button', { name: /more tickets/i });
    await userEvent.click(plus);
    await userEvent.click(plus);
    expect(plus).toBeDisabled();
    expect(screen.getByLabelText(/number of tickets/i)).toHaveValue(3);
    expect(screen.getByRole('button', { name: /fewer tickets/i })).toBeEnabled();
  });

  it('shows the running total', async () => {
    render(<BookDialog event={event} onClose={() => {}} onBooked={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: /more tickets/i }));
    expect(screen.getByText(/20/)).toBeInTheDocument();
  });

  it('books the chosen number of tickets', async () => {
    api.book.mockResolvedValue({ id: 1, tickets: 2 });
    const onBooked = vi.fn();
    render(<BookDialog event={event} onClose={() => {}} onBooked={onBooked} />);
    await userEvent.click(screen.getByRole('button', { name: /more tickets/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm 2 tickets/i }));
    await waitFor(() => expect(onBooked).toHaveBeenCalled());
    expect(api.book).toHaveBeenCalledWith(7, 2);
  });

  it('shows the API error and stays open when booking fails', async () => {
    api.book.mockRejectedValue(new Error('Only 1 seats available'));
    render(<BookDialog event={event} onClose={() => {}} onBooked={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: /confirm 1 ticket/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seats available');
  });
});
