import { markNetworkFailure, markReachable } from "@/lib/connectivity";

export type FieldErrors = Record<string, string>;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly fields: FieldErrors = {},
    readonly body: unknown = undefined,
  ) {
    super(code);
  }
}

export type Partner = { id: number; displayName: string };

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  timeoutMs?: number;
};

const readTimeoutMs = 5_000;

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, timeoutMs = method === "GET" ? readTimeoutMs : undefined } = options;
  const isForm = body instanceof FormData;
  const controller = new AbortController();
  const timer = timeoutMs === undefined ? undefined : setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: "include",
      headers: body === undefined || isForm ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    markNetworkFailure();
    throw new ApiError(0, "network");
  } finally {
    clearTimeout(timer);
  }
  markReachable();

  if (res.status === 204) {
    return undefined as T;
  }

  let text: string;
  try {
    text = await res.text();
  } catch {
    markNetworkFailure();
    throw new ApiError(0, "network");
  }
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined;
  }
  if (res.ok) {
    return data as T;
  }

  const err = (data ?? {}) as { error?: string; fields?: FieldErrors };
  throw new ApiError(res.status, err.error ?? "internal", err.fields ?? {}, data);
}
