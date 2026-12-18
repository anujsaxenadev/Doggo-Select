import { describe, expect, it } from 'vitest';
import { HttpError } from '../../src/lib/http.js';
import { getUserFacingMessage } from '../../src/lib/errors.js';

describe('getUserFacingMessage', () => {
  it('maps known HTTP error codes to clear messages', () => {
    expect(getUserFacingMessage(new HttpError('x', { code: 'TIMEOUT' }))).toContain('timed out');
    expect(getUserFacingMessage(new HttpError('x', { code: 'NETWORK' }))).toContain(
      'Network error',
    );
    expect(getUserFacingMessage(new HttpError('x', { code: 'ABORTED' }))).toContain('cancelled');
    expect(
      getUserFacingMessage(new HttpError('x', { code: 'HTTP_STATUS', status: 503 })),
    ).toContain('503');
    expect(getUserFacingMessage(new HttpError('x', { code: 'INVALID_JSON' }))).toContain(
      'unreadable',
    );
  });

  it('uses the error message or the fallback for other errors', () => {
    expect(getUserFacingMessage(new Error('Custom problem'))).toBe('Custom problem');
    expect(getUserFacingMessage(null, 'Fallback')).toBe('Fallback');
    expect(getUserFacingMessage(new Error(''), 'Fallback')).toBe('Fallback');
  });
});
