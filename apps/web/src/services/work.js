import { request } from "./api.js";

function queryString(values = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, value);
  }
  return params.toString();
}

export const workService = {
  epics(projectId) {
    return request(`/api/v1/taiga/epics?${queryString({ project: projectId })}`);
  },
  stories(projectId) {
    return request(`/api/v1/taiga/userstories?${queryString({ project: projectId })}`);
  },
  tasks(projectId) {
    return request(`/api/v1/taiga/tasks?${queryString({ project: projectId })}`);
  },
  users(projectId) {
    return request(`/api/v1/taiga/users?${queryString({ project: projectId })}`);
  },
};
