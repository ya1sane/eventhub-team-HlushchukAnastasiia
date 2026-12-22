import createClient from "openapi-fetch";
import type { AuthResponse, paths } from "@eventhub/contracts";

const baseUrl = import.meta.env.VITE_API_URL;

// access-токен лише в пам'яті (ADR-0005)
let accessToken: string | null = null;
export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

let refreshInFlight: Promise<AuthResponse | null> | null = null;

/** Один запит оновлення на всіх: повторний refresh-токен завершив би сесію. */
export function refreshSession(): Promise<AuthResponse | null> {
  refreshInFlight ??= fetch(`${baseUrl}/auth/refresh`, { method: "POST", credentials: "include" })
    .then(async (res) => {
      const data = res.ok ? ((await res.json()) as AuthResponse) : null;
      accessToken = data?.accessToken ?? null;
      return data;
    })
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

async function authFetch(request: Request): Promise<Response> {
  const retry = request.clone();
  if (accessToken) request.headers.set("Authorization", `Bearer ${accessToken}`);
  const response = await fetch(request);
  // Виняток лише для login, register, refresh і logout: 401 там означає помилку
  // користувача, а не прострочений токен. /auth/me, навпаки, має оновлюватися.
  const noRetry = /\/auth\/(login|register|refresh|logout)$/.test(new URL(request.url).pathname);
  if (response.status !== 401 || noRetry) return response;
  if (!(await refreshSession())) return response;
  retry.headers.set("Authorization", `Bearer ${accessToken}`);
  return fetch(retry);
}

export const api = createClient<paths>({ baseUrl, credentials: "include", fetch: authFetch });
