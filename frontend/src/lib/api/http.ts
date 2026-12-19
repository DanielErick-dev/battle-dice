import { apiUrl } from "./url";

/** A refusal from the server as the `code` it sent; "OFFLINE" when nobody answered. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
    this.name = "ApiError";
  }
}

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Seconds before a token expires at which it's already treated as expired. */
const EXPIRY_MARGIN = 30;

/** When a JWT expires, in epoch seconds; 0 for anything unreadable. */
export function tokenExpiry(token: string): number {
  try {
    const payload = token.split(".")[1] ?? "";
    const { exp } = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as { exp?: unknown };
    return typeof exp === "number" ? exp : 0;
  } catch {
    return 0;
  }
}

/**
 * Talks to the FastAPI server. The short-lived access token stays in memory only; the httpOnly cookie, which no
 * script can read, gets a new one when it runs out.
 */
export class ApiClient {
  private token: string | null = null;
  private renewing: Promise<boolean> | null = null;

  constructor(
    private readonly renewToken: (client: ApiClient) => Promise<string | null>,
    private readonly fetcher: typeof fetch = (...args) => fetch(...args),
    private readonly baseUrl: () => string | null = apiUrl,
  ) {}

  setToken(token: string | null): void {
    this.token = token;
  }

  async request<T>(method: Method, path: string, body?: unknown): Promise<T> {
    const sent = this.token;
    const response = await this.send(method, path, body);
    if (response.status !== 401 || sent === null) return this.read<T>(response);
    if (this.token === sent && !(await this.renew())) return this.read<T>(response);
    return this.read<T>(await this.send(method, path, body));
  }

  /** A request by the cookie alone: the renewal itself, which must never wait for a renewal. */
  async byCookie<T>(method: Method, path: string): Promise<T> {
    return this.read<T>(await this.send(method, path, undefined, null));
  }

  /** A token good for opening a socket now; null when logged out. */
  async freshToken(): Promise<string | null> {
    if (this.token && tokenExpiry(this.token) - EXPIRY_MARGIN < Date.now() / 1000) await this.renew();
    return this.token;
  }

  /** One renewal at a time, however many requests found the token expired. */
  private renew(): Promise<boolean> {
    this.renewing ??= this.renewToken(this)
      .then((token) => {
        this.token = token;
        return token !== null;
      })
      .finally(() => {
        this.renewing = null;
      });
    return this.renewing;
  }

  private async send(method: Method, path: string, body: unknown, token = this.token): Promise<Response> {
    const base = this.baseUrl();
    if (!base) throw new ApiError(0, "OFFLINE");
    try {
      return await this.fetcher(`${base}${path}`, {
        method,
        credentials: "include",
        headers: {
          ...(body !== undefined && { "Content-Type": "application/json" }),
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        ...(body !== undefined && { body: JSON.stringify(body) }),
      });
    } catch {
      throw new ApiError(0, "OFFLINE");
    }
  }

  private async read<T>(response: Response): Promise<T> {
    if (response.ok) return (response.status === 204 ? undefined : await response.json()) as T;
    const body = (await response.json().catch(() => null)) as { code?: unknown } | null;
    throw new ApiError(response.status, typeof body?.code === "string" ? body.code : "UNEXPECTED");
  }
}
