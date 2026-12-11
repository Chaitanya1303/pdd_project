/**
 * Execute an async operation with configurable retry attempts.
 * @template T
 * @param {() => Promise<T>} fn
 * @param {{ retries?: number, delayMs?: number, onRetry?: (attempt: number, err: Error) => Promise<void> | void }} opts
 * @returns {Promise<T>}
 */
export async function withRetry(fn, opts = {}) {
  const { retries = 1, delayMs = 250, onRetry } = opts;
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn(attempt);
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        if (onRetry) await onRetry(attempt + 1, err);
        await new Promise((r) => setTimeout(r, delayMs * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}
