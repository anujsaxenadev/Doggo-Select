import { CONFIG } from '../config.js';

export class HttpError extends Error {
  constructor(message, { status = 0, url = '', code = 'HTTP_ERROR', cause } = {}) {
    super(message, { cause });
    this.name = 'HttpError';
    this.status = status;
    this.url = url;
    this.code = code;
  }
}

export async function requestJson(url, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    signal: externalSignal,
    timeoutMs = CONFIG.requestTimeoutMs,
    fetchImpl = globalThis.fetch,
  } = options;

  if (typeof fetchImpl !== 'function') {
    throw new HttpError('The Fetch API is not available in this environment.', {
      url,
      code: 'UNSUPPORTED',
    });
  }

  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const abortFromExternal = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', abortFromExternal, { once: true });
    }
  }

  try {
    const response = await fetchImpl(url, {
      method,
      headers: { Accept: 'application/json', ...headers },
      body,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new HttpError(`Request failed with status ${response.status}.`, {
        status: response.status,
        url,
        code: 'HTTP_STATUS',
      });
    }

    if (response.status === 204) {
      return null;
    }

    try {
      return await response.json();
    } catch (error) {
      throw new HttpError('The server returned an invalid JSON response.', {
        status: response.status,
        url,
        code: 'INVALID_JSON',
        cause: error,
      });
    }
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }

    if (controller.signal.aborted) {
      throw new HttpError(timedOut ? 'The request timed out.' : 'The request was cancelled.', {
        url,
        code: timedOut ? 'TIMEOUT' : 'ABORTED',
        cause: error,
      });
    }

    throw new HttpError('Network request failed. Check your connection.', {
      url,
      code: 'NETWORK',
      cause: error,
    });
  } finally {
    clearTimeout(timeoutId);

    if (externalSignal) {
      externalSignal.removeEventListener('abort', abortFromExternal);
    }
  }
}
