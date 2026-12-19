import { API_BASE_URL } from "../config/api.js";

export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

async function readPayload(response) {
  const text = await response.text();
  if (!text) return "";
  if (!(response.headers.get("content-type") || "").includes("application/json")) return text;

  try {
    return JSON.parse(text);
  } catch {
    return text;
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

  const payload = await readPayload(response);

  if (!response.ok) {
    const message = typeof payload === "object" && payload
      ? payload.error || payload.message || `Request failed (${response.status})`
      : payload || `Request failed (${response.status})`;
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
