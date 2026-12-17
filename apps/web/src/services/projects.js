import { request } from "./api.js";

export const projectService = {
  list() {
    return request("/api/v1/taiga/projects");
  },
};
