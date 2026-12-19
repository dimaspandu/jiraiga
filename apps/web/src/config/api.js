const configuredBase = globalThis.document
  ?.querySelector('meta[name="jiraiga-api-base"]')
  ?.content
  ?.trim();

export const API_BASE_URL = (configuredBase || "").replace(/\/$/, "");
