const configuredBase = document.querySelector('meta[name="jiraiga-api-base"]')?.content;
export const API_BASE_URL = (configuredBase || "http://localhost:8080").replace(/\/$/, "");
