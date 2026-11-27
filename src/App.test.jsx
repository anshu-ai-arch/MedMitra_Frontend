import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  window.history.replaceState({}, '', '/');
  vi.stubEnv('VITE_LOCAL_PREVIEW', '0');
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function enterExample(value = 'synthetic example') {
  const input = screen.getByRole('textbox', { name: 'Synthetic symptoms' });
  fireEvent.change(input, { target: { value } });
  return input;
}

function analyze() {
  fireEvent.click(screen.getByRole('button', { name: 'Analyze symptoms' }));
}

test('public mode shows care navigation and collects no symptom data', async () => {
  render(<App />);
  expect(screen.getByText(/analysis is currently unavailable/i)).toBeInTheDocument();
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  expect(globalThis.fetch).not.toHaveBeenCalled();

  window.location.hash = '#care';
  expect(await screen.findByRole('heading', { name: 'Find care' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Search on Google Maps' })).toHaveAttribute(
    'href', 'https://www.google.com/maps/search/?api=1&query=pharmacy+near+me'
  );
  expect(screen.queryByRole('link', { name: /call/i })).not.toBeInTheDocument();
});

test('preview sends tagged and untagged text and displays model output', async () => {
  vi.stubEnv('VITE_LOCAL_PREVIEW', '1');
  globalThis.fetch.mockResolvedValue({
    ok: true,
    json: async () => ({ red_flag: false, conditions: [{ name: 'Synthetic result' }] }),
  });
  render(<App />);
  fireEvent.keyDown(enterExample('example one'), { key: 'Enter' });
  enterExample('example two');
  analyze();
  expect(screen.getByRole('status')).toHaveTextContent('Analyzing symptoms');
  expect(await screen.findByText('Synthetic result')).toBeInTheDocument();
  expect(globalThis.fetch).toHaveBeenCalledWith(
    'http://127.0.0.1:8000/predict',
    expect.objectContaining({ body: JSON.stringify({ symptoms: 'example one, example two' }) })
  );
});

test.each([
  [{ red_flag: true }, /emergency language detected/i],
  [{ red_flag: false, conditions: [] }, /no matching terms/i],
  [{ red_flag: false }, /unexpected response/i],
])('preview handles outcome %#', async (data, message) => {
  vi.stubEnv('VITE_LOCAL_PREVIEW', '1');
  globalThis.fetch.mockResolvedValue({ ok: true, json: async () => data });
  render(<App />);
  enterExample();
  analyze();
  expect(await screen.findByText(message)).toBeInTheDocument();
});

test('preview validates blank input and recovers from an unavailable API', async () => {
  vi.stubEnv('VITE_LOCAL_PREVIEW', '1');
  globalThis.fetch.mockResolvedValueOnce({ ok: false, status: 503 })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ red_flag: false, conditions: [] }) });
  render(<App />);
  analyze();
  expect(screen.getByRole('alert')).toHaveTextContent('Enter 1 to 1,000 characters');
  expect(globalThis.fetch).not.toHaveBeenCalled();
  enterExample();
  analyze();
  expect(await screen.findByRole('alert')).toHaveTextContent('Analysis is unavailable');
  analyze();
  expect(await screen.findByText(/no matching terms/i)).toBeInTheDocument();
});

test('preview times out and unlocks the form', async () => {
  vi.stubEnv('VITE_LOCAL_PREVIEW', '1');
  vi.useFakeTimers();
  globalThis.fetch.mockImplementation((_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
  }));
  render(<App />);
  enterExample();
  analyze();
  await act(async () => vi.advanceTimersByTime(10000));
  expect(screen.getByRole('alert')).toHaveTextContent('Analysis timed out');
  expect(screen.getByRole('button', { name: 'Analyze symptoms' })).toBeEnabled();
});

test('visit preparation opens from the home page and lists what to bring', async () => {
  render(<App />);
  const [, callToAction] = screen.getAllByRole('link', { name: 'Prepare for a visit' });
  fireEvent.click(callToAction);
  expect(await screen.findByRole('heading', { name: 'What to bring' })).toBeInTheDocument();
  expect(screen.getByText(/medicines, supplements, and known allergies/)).toBeInTheDocument();
  expect(globalThis.fetch).not.toHaveBeenCalled();
});
