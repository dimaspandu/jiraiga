import { request, requestWithMeta } from "./api.js";

const DEFAULT_PAGE_SIZE = 100;
const MAX_PAGES = 1000;

export class PaginationLimitError extends Error {
  constructor(limit) {
    super(`Collection exceeded the maximum of ${limit} pages.`);
    this.name = "PaginationLimitError";
    this.limit = limit;
  }
}

function normalizePositiveInteger(value, fallback) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function collectionRows(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export function createWorkService({ get = request, getWithMeta = requestWithMeta } = {}) {
  async function projectCollection(projectId, resource, query = {}) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        params.set(key, String(value));
      }
    }

    const pageSize = normalizePositiveInteger(params.get("page_size"), DEFAULT_PAGE_SIZE);
    let page = normalizePositiveInteger(params.get("page"), 1);
    params.set("page_size", String(pageSize));
    params.set("page", String(page));
    if (!params.has("project")) params.set("project", String(projectId));

    const allRows = [];
    let expectedCount = Infinity;

    for (let pageCount = 0; pageCount < MAX_PAGES; pageCount += 1) {
      params.set("page", String(page));
      const result = await getWithMeta(
        `/api/v1/work/projects/${encodeURIComponent(projectId)}/${resource}?${params.toString()}`
      );
      const rows = collectionRows(result.data);
      allRows.push(...rows);

      const rawCount = result.headers.get("x-pagination-count");
      const count = rawCount === null ? NaN : Number(rawCount);
      if (Number.isFinite(count) && count >= 0) expectedCount = count;

      if (rows.length === 0) return allRows;
      if (Number.isFinite(expectedCount) && allRows.length >= expectedCount) return allRows;
      if (!Number.isFinite(expectedCount) && rows.length < pageSize) return allRows;
      page += 1;
    }

    throw new PaginationLimitError(MAX_PAGES);
  }

  function itemPath(resource, id) {
    return `/api/v1/work/${resource}/${encodeURIComponent(id)}`;
  }

  function jsonRequest(method, body) {
    return { method, body: JSON.stringify(body) };
  }

  return {
    epics: projectId => projectCollection(projectId, "epics"),
    stories: (projectId, query) => projectCollection(projectId, "quests", query),
    epicStories: (projectId, epicId) => projectCollection(projectId, "quests", { epic: epicId }),
    tasks: (projectId, query) => projectCollection(projectId, "objectives", query),
    myTasks: (projectId, userId) => projectCollection(projectId, "objectives", { assigned_to: userId, page_size: DEFAULT_PAGE_SIZE }),
    storyTasks: (projectId, storyId) => projectCollection(projectId, "objectives", { user_story: storyId, page_size: DEFAULT_PAGE_SIZE }),
    users: projectId => projectCollection(projectId, "users"),
    members: projectId => projectCollection(projectId, "members"),
    storyStatuses: projectId => projectCollection(projectId, "quest-statuses"),
    taskStatuses: projectId => projectCollection(projectId, "objective-statuses"),
    story: id => get(itemPath("quests", id)),
    task: id => get(itemPath("objectives", id)),
    createStory: (projectId, payload) => get(
      `/api/v1/work/projects/${encodeURIComponent(projectId)}/quests`,
      jsonRequest("POST", { project: Number(projectId), ...payload })
    ),
    updateStory: (id, payload) => get(itemPath("quests", id), jsonRequest("PATCH", payload)),
    createTask: (projectId, payload) => get(
      `/api/v1/work/projects/${encodeURIComponent(projectId)}/objectives`,
      jsonRequest("POST", { project: Number(projectId), ...payload })
    ),
    updateTask: (id, payload) => get(itemPath("objectives", id), jsonRequest("PATCH", payload)),
  };
}

export const workService = createWorkService();
