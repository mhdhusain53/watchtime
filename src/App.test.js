import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

test('renders YouTube link input and submit button', () => {
  render(<App />);
  expect(screen.getByLabelText(/youtube link/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /submit/i })).toBeInTheDocument();
});

test('shows an error for an invalid link', async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.type(screen.getByLabelText(/youtube link/i), 'not a url');
  await user.click(screen.getByRole('button', { name: /submit/i }));

  expect(screen.getByRole('alert')).toHaveTextContent(/valid youtube link/i);
});

test('renders 20 iframes for a valid YouTube link', async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.type(
    screen.getByLabelText(/youtube link/i),
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
  );
  await user.click(screen.getByRole('button', { name: /submit/i }));

  // iframe role support can vary; use the title we set as a reliable query.
  expect(screen.getAllByTitle(/youtube player/i)).toHaveLength(20);
});
