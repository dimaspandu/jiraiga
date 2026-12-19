import { normalizeProjects } from "../utils/dom.js";
import { createEmptyWorldData } from "./workModel.js";
import { workService } from "./work.js";

function assertProjectId(projectId) {
  if (!projectId || !Number.isFinite(Number(projectId))) {
    throw new Error("The selected Taiga project does not expose a numeric project ID.");
  }
}

function storyFromPayload(payload) {
  const story = Array.isArray(payload) ? payload[0] : payload?.data || payload;
  if (!story) throw new Error("Taiga returned no User Story for the selected Task.");
  return story;
}

export class WorldDataStore {
  constructor(service = workService) {
    this.service = service;
    this.generation = 0;
    this.data = createEmptyWorldData();
    this.loaded = new Set();
    this.loading = new Map();
    this.storyContexts = new Map();
    this.epicStoryContexts = new Map();
    this.epicTaskContexts = new Map();
  }

  reset() {
    this.generation += 1;
    this.data = createEmptyWorldData();
    this.loaded.clear();
    this.loading.clear();
    this.storyContexts.clear();
    this.epicStoryContexts.clear();
    this.epicTaskContexts.clear();
    return this.data;
  }

  async ensureCollection(kind, projectId, userId) {
    assertProjectId(projectId);
    if (this.loaded.has(kind)) return this.data[kind];
    if (kind === "myTasks" && (userId === undefined || userId === null)) {
      throw new Error("The current Taiga user ID is unavailable. Reconnect to Taiga and try again.");
    }

    const requestKey = `${projectId}:${kind}:${kind === "myTasks" ? userId : ""}`;
    if (this.loading.has(requestKey)) return this.loading.get(requestKey);

    const generation = this.generation;
    const loaders = {
      epics: () => this.service.epics(projectId),
      myTasks: () => this.service.myTasks(projectId, userId),
    };
    const loader = loaders[kind];
    if (!loader) throw new Error(`Unknown lazy-loaded collection: ${kind}`);

    const pending = (async () => {
      const rows = normalizeProjects(await loader());
      if (generation === this.generation) {
        this.data[kind] = rows;
        this.loaded.add(kind);
      }
      return rows;
    })();

    this.loading.set(requestKey, pending);
    try {
      return await pending;
    } finally {
      if (this.loading.get(requestKey) === pending) this.loading.delete(requestKey);
    }
  }

  async ensureStoryContext(projectId, storyId, isActiveStory = () => false) {
    if (!storyId) return null;
    assertProjectId(projectId);
    const cacheKey = `${projectId}:${storyId}`;
    if (this.storyContexts.has(cacheKey)) return this.storyContexts.get(cacheKey);
    const requestKey = `story:${cacheKey}`;
    if (this.loading.has(requestKey)) return this.loading.get(requestKey);

    const generation = this.generation;
    const pending = (async () => {
      const [storyPayload, taskPayload] = await Promise.all([
        this.service.story(storyId),
        this.service.storyTasks(projectId, storyId),
      ]);
      const context = {
        story: storyFromPayload(storyPayload),
        tasks: normalizeProjects(taskPayload),
      };
      if (generation === this.generation) {
        this.storyContexts.set(cacheKey, context);
        if (isActiveStory(storyId)) {
          this.data.stories = [context.story];
          this.data.tasks = context.tasks;
        }
      }
      return context;
    })();

    this.loading.set(requestKey, pending);
    try {
      return await pending;
    } finally {
      if (this.loading.get(requestKey) === pending) this.loading.delete(requestKey);
    }
  }

  async ensureEpicStories(projectId, epicId, isActiveEpic = () => false) {
    if (!epicId) return [];
    assertProjectId(projectId);
    const cacheKey = `${projectId}:${epicId}`;
    if (this.epicStoryContexts.has(cacheKey)) {
      const stories = this.epicStoryContexts.get(cacheKey);
      if (isActiveEpic(epicId)) this.data.stories = stories;
      return stories;
    }

    const requestKey = `epic-stories:${cacheKey}`;
    if (this.loading.has(requestKey)) return this.loading.get(requestKey);
    const generation = this.generation;
    const pending = (async () => {
      const stories = await this.service.epicStories(projectId, epicId);
      if (generation === this.generation) {
        this.epicStoryContexts.set(cacheKey, stories);
        if (isActiveEpic(epicId)) this.data.stories = stories;
      }
      return stories;
    })();

    this.loading.set(requestKey, pending);
    try {
      return await pending;
    } finally {
      if (this.loading.get(requestKey) === pending) this.loading.delete(requestKey);
    }
  }

  async ensureEpicContext(projectId, epicId, isActiveEpic = () => false, isActiveStory = () => false) {
    if (!epicId) return [];
    const cacheKey = `${projectId}:${epicId}`;
    if (this.epicTaskContexts.has(cacheKey)) return this.epicTaskContexts.get(cacheKey);
    const requestKey = `epic-tasks:${cacheKey}`;
    if (this.loading.has(requestKey)) return this.loading.get(requestKey);

    const generation = this.generation;
    const pending = (async () => {
      const stories = await this.ensureEpicStories(projectId, epicId, isActiveEpic);
      const queue = [...stories];
      const contexts = [];
      const worker = async () => {
        while (queue.length > 0) {
          const story = queue.shift();
          try {
            const context = await this.ensureStoryContext(projectId, story.id, isActiveStory);
            contexts.push({ story: context.story || story, tasks: context.tasks || [] });
          } catch (error) {
            contexts.push({ story, tasks: [], error: error.message });
          }
        }
      };

      await Promise.all(Array.from({ length: Math.min(4, queue.length) }, worker));
      if (generation === this.generation) this.epicTaskContexts.set(cacheKey, contexts);
      return contexts;
    })();

    this.loading.set(requestKey, pending);
    try {
      return await pending;
    } finally {
      if (this.loading.get(requestKey) === pending) this.loading.delete(requestKey);
    }
  }

  invalidateStory(projectId, storyId) {
    this.storyContexts.delete(`${projectId}:${storyId}`);
  }
}
