import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

describe('App smoke test', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    window.history.pushState({}, '', '/');
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: 'ok' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated visitors to the login screen and switches to register mode', async () => {
    render(<App />);

    expect(await screen.findByText('Chào mừng trở lại')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/auth');

    const registerTab = screen.getByRole('button', { name: 'Đăng ký' });
    fireEvent.click(registerTab);

    expect(await screen.findByText('Tạo hồ sơ cầu lông')).toBeInTheDocument();
  });
});
