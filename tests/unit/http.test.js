import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpError, requestJson } from '../../src/lib/http.js';

function jsonResponse(body, init = {}) {
  return {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: vi.fn().mockResolvedValue(body),
  };
}

describe('requestJson', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns parsed JSON for a successful response', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ status: 'success' }));

    const data = await requestJson('https://example.test/data', {
      fetchImpl,
      headers: { 'X-Test': 'yes' },
    });

    expect(data).toEqual({ status: 'success' });
    expect(fetchImpl).toHaveBeenCalledWith(
      'https://example.test/data',
      expect.objectContaining({
        method: 'GET',
        headers: { Accept: 'application/json', 'X-Test': 'yes' },
      }),
    );
  });

  it('returns null for a 204 response', async () => {
    const json = vi.fn();
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, status: 204, json });

    await expect(requestJson('https://example.test/empty', { fetchImpl })).resolves.toBeNull();
    expect(json).not.toHaveBeenCalled();
  });

  it('throws an HTTP_STATUS error for a failed response', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(jsonResponse({ message: 'nope' }, { ok: false, status: 503 }));

    await expect(requestJson('https://example.test/fail', { fetchImpl })).rejects.toMatchObject({
      name: 'HttpError',
      code: 'HTTP_STATUS',
      status: 503,
    });
  });

  it('throws INVALID_JSON when the response body is not JSON', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockRejectedValue(new SyntaxError('Unexpected token')),
    });

    await expect(requestJson('https://example.test/bad-json', { fetchImpl })).rejects.toMatchObject(
      { code: 'INVALID_JSON' },
    );
  });

  it('wraps fetch failures as NETWORK errors', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));

    const error = await requestJson('https://example.test/offline', { fetchImpl }).catch(
      (caught) => caught,
    );

    expect(error).toBeInstanceOf(HttpError);
    expect(error.code).toBe('NETWORK');
    expect(error.cause).toBeInstanceOf(TypeError);
  });

  it('throws TIMEOUT when the request exceeds the timeout', async () => {
    vi.useFakeTimers();

    const fetchImpl = vi.fn((_url, { signal }) => {
      return new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => {
          const error = new Error('Aborted');
          error.name = 'AbortError';
          reject(error);
        });
      });
    });

    const request = requestJson('https://example.test/slow', { fetchImpl, timeoutMs: 50 });
    const assertion = expect(request).rejects.toMatchObject({ code: 'TIMEOUT' });
    await vi.advanceTimersByTimeAsync(50);

    await assertion;
  });

  it('throws ABORTED when the external signal is cancelled', async () => {
    const controller = new AbortController();

    const fetchImpl = vi.fn((_url, { signal }) => {
      return new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => {
          const error = new Error('Aborted');
          error.name = 'AbortError';
          reject(error);
        });
      });
    });

    const request = requestJson('https://example.test/cancel', {
      fetchImpl,
      signal: controller.signal,
    });

    controller.abort();

    await expect(request).rejects.toMatchObject({ code: 'ABORTED' });
  });
});
