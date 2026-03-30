/**
 * Minimal shared fetch wrapper with timeout and retry.
 *
 * Usage:
 *   import { fetchWithTimeout, fetchWithRetry } from '../_shared/http.js';
 */

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly statusText: string,
    public readonly body: string
  ) {
    super(`HTTP ${status} ${statusText}`);
    this.name = 'HttpError';
  }
}

export class TimeoutError extends Error {
  constructor(public readonly timeoutMs: number) {
    super(`Request timed out after ${timeoutMs}ms`);
    this.name = 'TimeoutError';
  }
}

export class RateLimitError extends HttpError {
  constructor(status: number, statusText: string, body: string) {
    super(status, statusText, body);
    this.name = 'RateLimitError';
  }
}

/**
 * Fetch with an AbortController-based timeout.
 *
 * @param url - Request URL
 * @param options - Standard fetch options
 * @param timeoutMs - Timeout in milliseconds (default: 10000)
 */
export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 10_000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });

    if (response.status === 429) {
      const body = await response.text();
      throw new RateLimitError(response.status, response.statusText, body);
    }

    if (!response.ok) {
      const body = await response.text();
      throw new HttpError(response.status, response.statusText, body);
    }

    return response;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new TimeoutError(timeoutMs);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetch with automatic retry on transient errors (5xx, timeout, network).
 *
 * @param url - Request URL
 * @param options - Standard fetch options
 * @param retries - Number of retries (default: 2)
 * @param timeoutMs - Per-request timeout in milliseconds (default: 10000)
 */
export async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  retries = 2,
  timeoutMs = 10_000
): Promise<Response> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fetchWithTimeout(url, options, timeoutMs);
    } catch (error) {
      lastError = error as Error;

      // Don't retry client errors (4xx) or rate limits
      if (error instanceof HttpError && error.status < 500) {
        throw error;
      }

      // Wait before retrying (exponential backoff)
      if (attempt < retries) {
        const delay = Math.min(1000 * 2 ** attempt, 5000);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
}
