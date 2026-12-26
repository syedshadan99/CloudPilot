export class PortalApiError extends Error {
  constructor(public readonly status: number, message: string, public readonly details?: unknown) {
    super(message);
    this.name = "PortalApiError";
  }
}

export class PortalContractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PortalContractError";
  }
}

function csrfToken(): string | undefined {
  const raw = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("cloudpilot_csrf="))
    ?.slice("cloudpilot_csrf=".length);
  if (!raw) return undefined;
  try { return decodeURIComponent(raw); } catch { return undefined; }
}

export type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  idempotencyKey?: string;
};

export async function portalRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? "GET";
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (method !== "GET") {
    const csrf = csrfToken();
    if (csrf) headers["X-CSRF-Token"] = csrf;
  }
  if (options.idempotencyKey) headers["Idempotency-Key"] = options.idempotencyKey;

  let response: Response;
  try {
    response = await fetch(`/api/v1/${path.replace(/^\//, "")}`, {
      method,
      headers,
      credentials: "include",
      cache: "no-store",
      signal: options.signal,
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new PortalApiError(0, "CloudPilot is unavailable. Check your connection and try again.");
  }

  let payload: unknown = null;
  let malformedJson = false;
  try {
    const text = await response.text();
    if (text) payload = JSON.parse(text) as unknown;
  } catch {
    malformedJson = true;
  }
  if (!response.ok) {
    const message = typeof payload === "object" && payload !== null && "message" in payload
      ? Array.isArray(payload.message) ? payload.message.join(" ") : String(payload.message)
      : "CloudPilot could not complete that request.";
    throw new PortalApiError(response.status, message, payload);
  }
  if (malformedJson) throw new PortalContractError("CloudPilot returned invalid JSON for a successful request.");
  return payload as T;
}

export function queryString(values: Record<string, string | number | boolean | undefined | null>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const result = params.toString();
  return result ? `?${result}` : "";
}

export function portalErrorText(error: unknown): string {
  if (error instanceof PortalApiError) {
    if (error.status === 0) return error.message;
    if (error.status === 401) return "Your session has expired. Please sign in again.";
    if (error.status === 403) return "This area is not available for your account.";
    if (error.status === 404) return "The requested CloudPilot record was not found.";
    if (error.status === 409) return error.message || "The record changed. Refresh and review it again.";
    if (error.status === 429) return "Too many requests. Please wait a moment and try again.";
    if (error.status >= 500) return "CloudPilot is temporarily unavailable. Please try again.";
    return error.message;
  }
  if (error instanceof DOMException && error.name === "AbortError") return "";
  return "Something went wrong. Please try again.";
}
