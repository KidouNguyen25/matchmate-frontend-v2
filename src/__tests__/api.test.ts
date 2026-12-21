import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_BASE_URL, ApiError, api } from '../lib/api';

describe('API client', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('calls /health against API_BASE_URL', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: 'ok' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchMock;

    const result = await api.health();
    expect(result).toEqual({ status: 'ok' });
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/health`,
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('serializes venue query parameters without undefined entries', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ items: [], total: 0, limit: 20, offset: 0 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchMock;

    await api.listVenues({ district_code: 'CAU_GIAY', limit: 10 });
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/venues?district_code=CAU_GIAY&limit=10`,
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('parses structured backend error envelopes into ApiError', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'DATABASE_BUSY',
            message: 'SQLite locked',
            details: { retry: true },
            request_id: 'req-123',
          },
        }),
        {
          status: 503,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': '1',
          },
        },
      ),
    );

    await expect(api.login({ email: 'a@example.com', password: 'password123' })).rejects.toSatisfy(
      (err: unknown) => {
        expect(err).toBeInstanceOf(ApiError);
        const apiErr = err as ApiError;
        expect(apiErr.status).toBe(503);
        expect(apiErr.code).toBe('DATABASE_BUSY');
        expect(apiErr.requestId).toBe('req-123');
        expect(apiErr.retryAfter).toBe('1');
        return true;
      },
    );
  });

  it('wraps network failures as NETWORK_ERROR', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(api.health()).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
    });
  });
});
