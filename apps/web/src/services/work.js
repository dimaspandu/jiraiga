import { request, requestWithMeta } from "./api.js";

async function projectCollection(projectId, resource, query = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, value);
  }
  if (!params.has("page_size")) params.set("page_size", "100");
  if (!params.has("page")) params.set("page", "1");
  if (!params.has("project")) params.set("project", String(projectId));

  const pageSize = Number(params.get("page_size")) || 100;
  const allRows = [];
  let page = Number(params.get("page")) || 1;
  let expectedCount = Infinity;

  // Taiga paginates collection endpoints. Follow X-Pagination-Count
  // so the UI can filter against the complete project collection.
  for (let pageCount = 0; pageCount < 1000; pageCount += 1) {
    params.set("page", String(page));
    const result = await requestWithMeta(
      `/api/v1/work/projects/${encodeURIComponent(projectId)}/${resource}?${params.toString()}`
    );
    const rows = Array.isArray(result.data)
      ? result.data
      : Array.isArray(result.data?.results)
        ? result.data.results
        : Array.isArray(result.data?.data)
          ? result.data.data
          : [];
    allRows.push(...rows);

    const rawCountHeader = result.headers.get("x-pagination-count");
    const countHeader = rawCountHeader === null ? NaN : Number(rawCountHeader);
    if (Number.isFinite(countHeader) && countHeader >= 0) expectedCount = countHeader;

    if (rows.length === 0) break;
    if (Number.isFinite(expectedCount) && allRows.length >= expectedCount) break;
    if (!Number.isFinite(expectedCount) && rows.length < pageSize) break;
    page += 1;
  }

  return allRows;
}

function itemPath(resource, id) {
  return `/api/v1/work/${resource}/${encodeURIComponent(id)}`;
}

function jsonRequest(method, body) {
  return { method, body: JSON.stringify(body) };
}

export const workService = {
  epics: projectId => projectCollection(projectId, "epics"),
  stories: (projectId, query) => projectCollection(projectId, "quests", query),
  // Taiga supports filtering User Stories by one Epic ID.
  epicStories: (projectId, epicId) => projectCollection(projectId, "quests", { epic: epicId }),
  tasks: (projectId, query) => projectCollection(projectId, "objectives", query),
  // Fetch only the current user's Tasks; pagination applies to this filtered result.
  myTasks: (projectId, userId) => projectCollection(projectId, "objectives", { assigned_to: userId, page_size: 100 }),
  // Fetch only sibling Tasks in one selected User Story.
  storyTasks: (projectId, storyId) => projectCollection(projectId, "objectives", { user_story: storyId, page_size: 100 }),
  users: projectId => projectCollection(projectId, "users"),
  members: projectId => projectCollection(projectId, "members"),
  storyStatuses: projectId => projectCollection(projectId, "quest-statuses"),
  taskStatuses: projectId => projectCollection(projectId, "objective-statuses"),
  story: id => request(itemPath("quests", id)),
  task: id => request(itemPath("objectives", id)),
  createStory: (projectId, payload) => request(`/api/v1/work/projects/${encodeURIComponent(projectId)}/quests`, jsonRequest("POST", { project: Number(projectId), ...payload })),
  updateStory: (id, payload) => request(itemPath("quests", id), jsonRequest("PATCH", payload)),
  createTask: (projectId, payload) => request(`/api/v1/work/projects/${encodeURIComponent(projectId)}/objectives`, jsonRequest("POST", { project: Number(projectId), ...payload })),
  updateTask: (id, payload) => request(itemPath("objectives", id), jsonRequest("PATCH", payload)),
};
