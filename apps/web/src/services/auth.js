import { request } from "./api.js";

export const authService = {
  connect(credentials) {
    return request("/api/v1/auth/connect", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
  },
  me() {
    return request("/api/v1/auth/me");
  },
  status() {
    return request("/api/v1/taiga/status");
  },
  refresh() {
    return request("/api/v1/auth/refresh", { method: "POST" });
  },
  disconnect() {
    return request("/api/v1/auth", { method: "DELETE" });
  },
};
