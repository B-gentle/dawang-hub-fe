import Cookies from "js-cookie";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL!;
export const TOKEN_COOKIE_NAME =
  process.env.NEXT_PUBLIC_AUTH_TOKEN_COOKIE_NAME!;

export interface ApiRequestError extends Error {
  status?: number;
  code?: string;
  email?: string;
}

export const getAuthToken = () => {
  return Cookies.get(TOKEN_COOKIE_NAME) || null;
};

export async function fetcher<T>(
  endpoint: string,
  options?: RequestInit,
): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const errorBody = await res
      .json()
      .catch(() => ({ message: "An unexpected error occurred" }));

    // Intercept 401 Unauthorized (Expired / Invalid Token)
    if (res.status === 401) {
      Cookies.remove(TOKEN_COOKIE_NAME);

      if (
        typeof window !== "undefined" &&
        window.location.pathname.startsWith("/admin")
      ) {
        const loginUrl = new URL("/login", window.location.origin);
        loginUrl.searchParams.set("redirect", window.location.pathname);
        window.location.assign(loginUrl.toString());
      }

      const authErr = new Error(
        Array.isArray(errorBody.message)
          ? errorBody.message.join(", ")
          : errorBody.message ||
              "Session expired or unauthorized. Please log in again.",
      ) as ApiRequestError;
      authErr.status = 401;
      throw authErr;
    }

    const message = Array.isArray(errorBody.message)
      ? errorBody.message.join(", ")
      : errorBody.message || `Request failed with status ${res.status}`;

    const apiError = new Error(message) as ApiRequestError;
    apiError.status = res.status;
    if (typeof errorBody.code === "string") apiError.code = errorBody.code;
    if (typeof errorBody.email === "string") apiError.email = errorBody.email;

    throw apiError;
  }

  if (res.status === 204) {
    return {} as T;
  }

  const text = await res.text();
  return text ? JSON.parse(text) : ({} as T);
}
