/**
 * Base URL for the API.
 *
 * In development the Next.js server proxies `/api/*` to the backend
 * (see next.config.ts), so requests are same-origin and cookies "just
 * work". Set NEXT_PUBLIC_API_URL when you want to hit the backend
 * directly (e.g. a deployed backend on another host).
 */
const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

let refreshInFlight: Promise<boolean> | null = null;

/**
 * Attempts to exchange the refresh token for a fresh access token.
 * A single refresh is shared across concurrent 401s to avoid stampedes.
 */
async function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${BASE_URL}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

async function request<T>(
  path: string,
  init: RequestOptions = {},
  retryOnUnauthorized = true
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: "include",
    body:
      init.body !== undefined && !(init.body instanceof FormData)
        ? JSON.stringify(init.body)
        : (init.body as BodyInit | undefined),
  });

  const payload = await res.json().catch(() => ({}));

  if (res.status === 401 && retryOnUnauthorized) {
    const ok = await refreshSession();
    if (ok) {
      return request<T>(path, init, false);
    }
    throw new ApiError("Your session has expired. Please sign in again.", 401);
  }

  if (!res.ok) {
    throw new ApiError(
      (payload as { error?: string })?.error ??
        (payload as { message?: string })?.message ??
        "Something went wrong. Please try again.",
      res.status
    );
  }

  return (payload as { data: T }).data;
}

export const api = {
  get<T>(path: string) {
    return request<T>(path, { method: "GET" });
  },
  post<T>(path: string, body?: unknown) {
    return request<T>(path, { method: "POST", body });
  },
  patch<T>(path: string, body?: unknown) {
    return request<T>(path, { method: "PATCH", body });
  },
  delete<T>(path: string) {
    return request<T>(path, { method: "DELETE" });
  },
};

/** Throw this when a form input fails validation before hitting the API. */
