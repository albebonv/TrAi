export class ApiRequestError extends Error {
  public readonly status?: number;
  public readonly retryable: boolean;
  public readonly retryAfterMs?: number;

  constructor(
    message: string,
    options?: { status?: number; retryable?: boolean; retryAfterMs?: number },
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.status = options?.status;
    this.retryable = options?.retryable ?? false;
    this.retryAfterMs = options?.retryAfterMs;
  }
}

export function isRetryableStatus(status: number): boolean {
  return (
    status === 408 ||
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    status === 529
  );
}

export interface RetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  signal?: AbortSignal;
  onRetry?: (attempt: number, maxRetries: number, delayMs: number, error: Error) => void;
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Operation cancelled.", "AbortError"));
      return;
    }

    const timer = globalThis.setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    function onAbort() {
      globalThis.clearTimeout(timer);
      reject(new DOMException("Operation cancelled.", "AbortError"));
    }

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export async function withExponentialBackoff<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const maxRetries = options.maxRetries ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 900;
  const maxDelayMs = options.maxDelayMs ?? 10_000;

  let attempt = 0;

  while (true) {
    if (options.signal?.aborted) {
      throw new DOMException("Operation cancelled.", "AbortError");
    }

    try {
      return await operation();
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw err;
      }

      const isRetryable =
        err instanceof ApiRequestError
          ? err.retryable
          : err instanceof TypeError ||
            (err instanceof Error && /^NETWORK_/.test(err.message));

      if (!isRetryable || attempt >= maxRetries) {
        throw err;
      }

      attempt += 1;
      const exponential = baseDelayMs * Math.pow(2, attempt - 1);
      const jitter = Math.round(Math.random() * 300);
      const suggested =
        err instanceof ApiRequestError && err.retryAfterMs
          ? err.retryAfterMs
          : exponential + jitter;
      const delayMs = Math.min(suggested, maxDelayMs);

      options.onRetry?.(
        attempt,
        maxRetries,
        delayMs,
        err instanceof Error ? err : new Error(String(err)),
      );

      await sleepWithAbort(delayMs, options.signal);
    }
  }
}
