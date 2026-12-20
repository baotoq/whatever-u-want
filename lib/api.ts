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
};

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body } = options;
  const res = await fetch(path, {
    method,
    credentials: "include",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data: unknown = await res.json().catch(() => undefined);
  if (res.ok) {
    return data as T;
  }

  const err = (data ?? {}) as { error?: string; fields?: FieldErrors };
  throw new ApiError(res.status, err.error ?? "internal", err.fields ?? {}, data);
}
