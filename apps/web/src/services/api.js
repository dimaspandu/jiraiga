import { API_BASE_URL } from "../config/api.js";

export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

export async function requestWithMeta(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: "include",
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message = typeof payload === "object" && payload
      ? payload.error || payload.message || `Request gagal (${response.status})`
      : payload || `Request gagal (${response.status})`;
    throw new ApiError(message, response.status, payload);
  }

  return {
    data: payload,
    headers: response.headers,
    status: response.status,
  };
}

export async function request(path, options = {}) {
  const result = await requestWithMeta(path, options);
  return result.data;
}
