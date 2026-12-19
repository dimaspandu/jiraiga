import { authService } from "../services/auth.js";
import { projectService } from "../services/projects.js";
import { workService } from "../services/work.js";
import { WorldDataStore } from "../services/worldData.js";
import {
  buildCharacterRoster as createCharacterRoster,
  deriveMyStories,
  getVisibleStories as selectVisibleStories,
} from "../services/workModel.js";
import { escapeHTML, normalizeProjects } from "../utils/dom.js";
import { connectView } from "../views/connect.js";
import { menuView } from "../views/menu.js";
import { worldView } from "../views/world.js";

export class AppController {
  constructor(root) {
    this.root = root;
    this.user = null;
    this.projects = [];
    this.connected = false;
    this.selectedProject = null;
    this.worldGame = null;
    this.worldZoom = 2;
    this.worldCharacterKey = "";
    this.worldDataStore = new WorldDataStore(workService);
    this.worldData = this.worldDataStore.data;
    this.selectionVersion = 0;
    this.selected = { epic: null, story: null, task: null, character: null };
    this.activePanel = "";
    this.searchQuery = "";
    this.message = "";
    this.panelPosition = null;
    this.renderVersion = 0;
    this.onHashChange = () => this.render();
    this.onNpcInteract = event => {
      this.selected.character = event.detail?.character || null;
      this.activePanel = "character";
      this.message = "";
      this.render();
    };
    this.onKeyDown = event => {
      if (event.key === "Escape" && this.activePanel) {
        this.activePanel = "";
        this.render();
      }
    };
  }

  async start() {
    window.addEventListener("hashchange", this.onHashChange);
    window.addEventListener("keydown", this.onKeyDown);
    await this.restoreSession();
    const initialRoute = this.connected ? "#/menu" : "#/connect";
    if (location.hash !== initialRoute) location.hash = initialRoute;
    await this.render();
  }

  async restoreSession() {
    try {
      const me = await authService.me();
      this.user = me.user || me;
      let status = await authService.status();
      if (!status.connected) {
        await authService.refresh();
        status = await authService.status();
      }
      if (!status.connected) throw new Error("Taiga session is no longer valid.");
      this.connected = true;
      try {
        await this.loadProjects();
      } catch (error) {
        this.message = `Connected to Taiga, but projects could not be loaded: ${error.message}`;
      }
    } catch {
      this.connected = false;
      this.user = null;
      this.projects = [];
    }
  }

  async loadProjects() {
    this.projects = normalizeProjects(await projectService.list());
  }

  currentRoute() {
    const route = location.hash.replace(/^#\/?/, "");
    return ["connect", "menu", "world"].includes(route) ? route : (this.connected ? "menu" : "connect");
  }

  async render() {
    const version = ++this.renderVersion;
    const route = this.currentRoute();
    const existingCanvas = route === "world" && this.worldGame
      ? this.root.querySelector("#game")
      : null;
    if (!existingCanvas) await this.disposeWorld();
    if (version !== this.renderVersion) return;
    if (route !== "connect" && !this.connected) {
      location.hash = "#/connect";
      return;
    }
    if (route === "world" && !this.selectedProject) {
      location.hash = "#/menu";
      return;
    }

    if (route === "connect") this.root.innerHTML = connectView({ message: this.message });
    if (route === "menu") this.root.innerHTML = menuView(this.projects, this.user, this.searchQuery, this.message);
    if (route === "world") {
      this.root.innerHTML = worldView({
        project: this.selectedProject,
        panel: this.activePanel,
        data: { ...this.worldData, stories: this.getVisibleStories(), characters: this.buildCharacterRoster(), currentUser: this.user },
        selected: this.selected,
        query: this.searchQuery,
        message: this.message,
        zoom: this.worldZoom,
      });
      if (existingCanvas) this.root.querySelector("#game")?.replaceWith(existingCanvas);
    }

    if (route === "connect") this.bindConnect();
    if (route === "menu") this.bindMenu();
    if (route === "world") {
      this.bindWorld();
      this.applyPanelPosition();
      if (!this.worldGame) await this.mountWorld(version);
      this.syncWorldCharacters();
      if (this.activePanel === "search") this.renderSearchResults();
    }
  }

  bindConnect() {
    const form = this.root.querySelector("#connect-form");
    const message = this.root.querySelector("#connect-message");
    const guide = this.root.querySelector("#connect-guide");
    const closeGuide = () => { if (guide) guide.hidden = true; };
    this.root.querySelector("#close-connect-guide")?.addEventListener("click", closeGuide);
    this.root.querySelector("#close-connect-guide-continue")?.addEventListener("click", () => {
      closeGuide();
      this.root.querySelector("#connect-payload")?.focus();
    });
    this.root.querySelector("#show-connect-guide")?.addEventListener("click", () => { if (guide) guide.hidden = false; });
    this.root.querySelector("#copy-connect-script")?.addEventListener("click", async event => {
      const button = event.currentTarget;
      try {
        await navigator.clipboard.writeText(this.root.querySelector(".connect-guide__code")?.textContent || "");
        button.textContent = "Script copied";
      } catch {
        button.textContent = "Copy unavailable — select the script manually";
      }
    });
    form?.addEventListener("submit", async event => {
      event.preventDefault();
      const button = form.querySelector('[type="submit"]');
      const payloadField = form.querySelector('[name="payload"]');
      button.disabled = true;
      message.textContent = "";
      let credentials;
      try {
        credentials = JSON.parse(payloadField.value);
      } catch {
        message.textContent = "Invalid JSON. Paste the complete object printed by the Taiga console script.";
        button.disabled = false;
        payloadField.focus();
        return;
      }
      const requiredFields = ["access_token", "refresh_token", "session_id"];
      const missingFields = requiredFields.filter(key => typeof credentials?.[key] !== "string" || !credentials[key].trim());
      if (missingFields.length) {
        message.textContent = `Missing or empty field: ${missingFields.join(", ")}. Make sure the Taiga tab is logged in and run the script again.`;
        button.disabled = false;
        payloadField.focus();
        return;
      }
      credentials = Object.fromEntries(requiredFields.map(key => [key, credentials[key].trim()]));
      message.textContent = "Connecting to Taiga...";
      try {
        const result = await authService.connect(credentials);
        this.user = result.user || await authService.me().then(response => response.user || response);
        this.connected = true;
        this.message = "";
        try {
          await this.loadProjects();
        } catch (error) {
          this.message = `Connected, but the project list could not be loaded: ${error.message}`;
        }
        this.searchQuery = "";
        location.hash = "#/menu";
      } catch (error) {
        message.textContent = error.message || "Connection failed. Check your credentials and API service.";
      } finally {
        button.disabled = false;
      }
    });
  }

  bindMenu() {
    const search = this.root.querySelector("#world-search");
    search?.addEventListener("input", () => {
      this.searchQuery = search.value;
      const value = search.value.toLowerCase();
      this.root.querySelectorAll(".world-card").forEach(card => {
        card.hidden = !card.textContent.toLowerCase().includes(value);
      });
      const visible = [...this.root.querySelectorAll(".world-card")].filter(card => !card.hidden).length;
      const empty = this.root.querySelector(".world-empty");
      if (empty) {
        empty.hidden = visible > 0;
        const heading = empty.querySelector("h2");
        const description = empty.querySelector("p");
        if (heading) heading.textContent = this.searchQuery ? "No worlds found" : "No worlds available";
        if (description) description.textContent = this.searchQuery ? "Try another search term." : "This Taiga account does not have any accessible projects yet.";
      }
    });
    this.root.querySelectorAll("[data-enter-world]").forEach(card => {
      card.addEventListener("click", () => {
        const id = card.dataset.enterWorld;
        this.selectedProject = this.projects.find(project => String(project.id ?? project.slug) === String(id)) || null;
        if (!this.selectedProject) return;
        this.worldData = this.worldDataStore.reset();
        this.selectionVersion += 1;
        this.selected = { epic: null, story: null, task: null, character: null };
        this.activePanel = "";
        this.searchQuery = "";
        this.message = "";
        location.hash = "#/world";
      });
    });
    this.root.querySelector("#disconnect")?.addEventListener("click", () => this.disconnect());
  }

  bindWorld() {
    this.root.querySelector("#back-to-menu")?.addEventListener("click", () => { this.activePanel = ""; location.hash = "#/menu"; });
    this.root.querySelector("#exit-world")?.addEventListener("click", () => { this.activePanel = ""; location.hash = "#/menu"; });
    this.root.querySelectorAll("[data-panel]").forEach(button => {
      button.addEventListener("click", () => this.openPanel(button.dataset.panel));
    });
    this.root.querySelectorAll("[data-camera-zoom]").forEach(button => {
      button.addEventListener("click", () => {
        this.worldZoom = Number(button.dataset.cameraZoom);
        this.worldGame?.scene?.setZoom(this.worldZoom);
        this.root.querySelectorAll("[data-camera-zoom]").forEach(control => {
          control.setAttribute("aria-pressed", String(Number(control.dataset.cameraZoom) === this.worldZoom));
        });
      });
    });
    this.root.querySelector("#close-panel")?.addEventListener("click", () => { this.activePanel = ""; this.message = ""; this.render(); });
    this.bindPanelDragging();
    this.root.querySelector("#world-data-search")?.addEventListener("input", event => {
      this.searchQuery = event.target.value;
      this.renderSearchResults();
    });
    this.root.querySelectorAll("[data-select-kind]").forEach(button => {
      button.addEventListener("click", () => this.selectItem(button.dataset.selectKind, button.dataset.selectId));
    });
    this.root.querySelector("#create-quest-form")?.addEventListener("submit", event => this.submitQuest(event));
    this.root.querySelector("#create-objective-form")?.addEventListener("submit", event => this.submitObjective(event));
    this.root.querySelectorAll("[data-update-story-status]").forEach(control => {
      control.addEventListener("change", event => this.updateWorkStatus("story", control.dataset.updateStoryStatus, event.target.value));
    });
    this.root.querySelectorAll("[data-update-task-status]").forEach(control => {
      control.addEventListener("change", event => this.updateWorkStatus("task", control.dataset.updateTaskStatus, event.target.value));
    });
  }


  applyPanelPosition() {
    const panel = this.root.querySelector("#world-panel");
    if (!panel || !this.panelPosition) return;
    panel.style.left = `${this.panelPosition.left}px`;
    panel.style.top = `${this.panelPosition.top}px`;
    panel.style.right = "auto";
    panel.style.bottom = "auto";
    if (this.panelPosition.height) panel.style.height = `${this.panelPosition.height}px`;
  }

  bindPanelDragging() {
    const panel = this.root.querySelector("#world-panel");
    const header = panel?.querySelector(".world-panel__header");
    if (!panel || !header) return;

    header.addEventListener("pointerdown", event => {
      if (event.target.closest("button")) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;

      const panelRect = panel.getBoundingClientRect();
      const screenRect = panel.offsetParent?.getBoundingClientRect() || { left: 0, top: 0 };
      const startX = event.clientX;
      const startY = event.clientY;
      const startLeft = panelRect.left - screenRect.left;
      const startTop = panelRect.top - screenRect.top;
      const maxLeft = Math.max(0, (panel.offsetParent?.clientWidth || window.innerWidth) - panelRect.width);
      const panelHeight = panelRect.height;
      const maxTop = Math.max(0, (panel.offsetParent?.clientHeight || window.innerHeight) - panelHeight);

      this.panelPosition = { left: startLeft, top: startTop, height: panelHeight };
      panel.style.left = `${startLeft}px`;
      panel.style.top = `${startTop}px`;
      panel.style.right = "auto";
      panel.style.bottom = "auto";
      panel.style.height = `${panelHeight}px`;
      header.classList.add("is-dragging");
      header.setPointerCapture?.(event.pointerId);
      event.preventDefault();

      const move = moveEvent => {
        const left = Math.min(maxLeft, Math.max(0, startLeft + moveEvent.clientX - startX));
        const top = Math.min(maxTop, Math.max(0, startTop + moveEvent.clientY - startY));
        this.panelPosition = { left, top, height: panelHeight };
        panel.style.left = `${left}px`;
        panel.style.top = `${top}px`;
      };
      const stop = () => {
        header.classList.remove("is-dragging");
        header.removeEventListener("pointermove", move);
        header.removeEventListener("pointerup", stop);
        header.removeEventListener("pointercancel", stop);
      };
      header.addEventListener("pointermove", move);
      header.addEventListener("pointerup", stop);
      header.addEventListener("pointercancel", stop);
    });
  }

  async openPanel(panel) {
    this.activePanel = this.activePanel === panel ? "" : panel;
    this.message = "";
    if (!this.activePanel) {
      this.render();
      return;
    }

    this.message = "Loading your work…";
    this.render();
    try {
      const needsByPanel = {
        quests: ["myTasks"],
        search: ["myTasks"],
        stories: this.selected.epic ? ["epicStories"] : ["myTasks"],
        epics: ["epics"],
        characters: this.selected.story ? ["storyContext"] : ["myTasks"],
        character: ["myTasks"]
      };
      await Promise.all((needsByPanel[panel] || []).map(key => {
        if (key === "storyContext") return this.ensureStoryContext(this.selected.story.id);
        if (key === "epicStories") return this.ensureEpicContext(this.selected.epic?.id);
        return this.ensureData(key);
      }));
      if (this.activePanel === panel) {
        this.message = "";
        this.syncWorldCharacters();
        await this.render();
      }
    } catch (error) {
      this.message = this.describeLoadError(error);
      if (this.activePanel === panel) this.render();
    }
  }

  describeLoadError(error) {
    const projectId = this.selectedProject?.id;
    if (!projectId || !Number.isFinite(Number(projectId))) {
      return "This selected project has no numeric Taiga project ID. Re-enter the World from a Taiga project with a valid ID.";
    }
    if (error?.status === 401) return "Taiga session expired. Reconnect to Taiga and try again.";
    if (error?.status === 403) return "Taiga denied access to this resource. Check your project membership and API permissions.";
    if (error?.status === 404) return "Taiga endpoint or resource was not found. Check the API route mapping and Taiga version.";
    if (error?.status >= 500) return `Taiga/API server error (${error.status}). Check the backend logs.`;
    return error?.message || "Could not load data from Taiga. Check the API server and browser Network tab.";
  }

  async ensureData(kind) {
    if (kind === "epicStories") return this.ensureEpicStories(this.selected.epic?.id);
    return this.worldDataStore.ensureCollection(kind, this.selectedProject?.id, this.user?.id);
  }

  async ensureStoryContext(storyId) {
    return this.worldDataStore.ensureStoryContext(
      this.selectedProject?.id,
      storyId,
      activeStoryId => String(this.selected.story?.id) === String(activeStoryId),
    );
  }

  async selectItem(kind, id) {
    const collection = kind === "epics" ? this.worldData.epics
      : kind === "stories" ? this.getVisibleStories()
      : kind === "tasks" ? [...this.worldData.tasks, ...this.worldData.myTasks]
      : this.buildCharacterRoster();
    const item = collection.find(entry => String(entry.id) === String(id));
    if (!item) return;

    if (kind === "epics") {
      this.selected.epic = item;
      this.selected.story = null;
      this.selected.task = null;
      this.worldData.stories = [];
      this.worldData.tasks = [];
      this.activePanel = "stories";
    } else if (kind === "stories") {
      if (String(this.selected.story?.id) !== String(item.id)) this.worldData.tasks = [];
      this.selected.story = item;
      this.selected.task = null;
      this.activePanel = "quests";
    } else if (kind === "tasks") {
      const storyId = item.user_story ?? item.user_story_extra_info?.id;
      if (String(this.selected.story?.id) !== String(storyId)) this.worldData.tasks = [];
      this.selected.task = item;
      this.selected.story = storyId ? (item.user_story_extra_info || { id: storyId, subject: "Loading User Story…" }) : null;
      this.activePanel = "quests";
    } else if (kind === "characters") {
      this.selected.character = item;
      this.activePanel = "character";
    }

    const panel = this.activePanel;
    const selectionVersion = ++this.selectionVersion;
    this.message = "Loading related work…";
    await this.render();
    try {
      if (kind === "tasks" || kind === "stories") {
        const storyId = kind === "tasks"
          ? (item.user_story ?? item.user_story_extra_info?.id)
          : item.id;
        if (storyId) {
          const context = await this.ensureStoryContext(storyId);
          if (selectionVersion !== this.selectionVersion) return;
          this.selected.story = context.story;
          this.worldData.stories = [context.story];
          this.worldData.tasks = context.tasks;
          if (kind === "tasks") {
            this.selected.task = context.tasks.find(task => String(task.id) === String(id)) || item;
          }
        }
      } else if (kind === "epics") {
        await this.ensureEpicContext(item.id);
      }
      if (selectionVersion !== this.selectionVersion || this.activePanel !== panel) return;
      this.message = "";
      this.syncWorldCharacters();
      await this.render();
    } catch (error) {
      this.message = this.describeLoadError(error);
      if (this.activePanel === panel) await this.render();
    }
  }

  async ensureEpicStories(epicId) {
    return this.worldDataStore.ensureEpicStories(
      this.selectedProject?.id,
      epicId,
      activeEpicId => String(this.selected.epic?.id) === String(activeEpicId),
    );
  }

  async ensureEpicContext(epicId) {
    return this.worldDataStore.ensureEpicContext(
      this.selectedProject?.id,
      epicId,
      activeEpicId => String(this.selected.epic?.id) === String(activeEpicId),
      activeStoryId => String(this.selected.story?.id) === String(activeStoryId),
    );
  }

  getMyStories() {
    return deriveMyStories(this.worldData.myTasks);
  }

  getVisibleStories() {
    return selectVisibleStories({
      epic: this.selected.epic,
      stories: this.worldData.stories,
      myTasks: this.worldData.myTasks,
    });
  }

  syncWorldCharacters() {
    if (!this.worldGame?.scene) return;
    const characters = this.buildCharacterRoster();
    const key = JSON.stringify(characters.map(person => [
      person.id,
      ...(person.workItems || []).map(item => `${item.id}:${item.assigned_to}:${item.status}:${item.status_extra_info?.name || ""}:${item.subject || ""}`)
    ]));
    if (key === this.worldCharacterKey) return;
    this.worldCharacterKey = key;
    this.worldGame.scene.setWorkContext(characters);
  }

  buildCharacterRoster() {
    const epic = this.selected.epic;
    const epicContexts = epic && !this.selected.story
      ? (this.worldDataStore.epicTaskContexts.get(`${this.selectedProject?.id}:${epic.id}`) || [])
      : [];
    return createCharacterRoster({
      story: this.selected.story,
      epic,
      epicTaskContexts: epicContexts,
      tasks: this.worldData.tasks,
      currentUser: this.user,
    });
  }

  async submitQuest(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const payload = { subject: String(values.get("subject") || "").trim(), description: String(values.get("description") || "").trim() };
    const epicId = String(values.get("epic") || "").trim();
    if (epicId) payload.epics = [Number(epicId)];
    if (!payload.subject) return;
    const button = form.querySelector('[type="submit"]');
    if (button) button.disabled = true;
    try {
      const created = await workService.createStory(this.selectedProject.id, payload);
      this.worldData.stories = [created];
      this.selected.story = created;
      const createdId = created?.id ?? created?.[0]?.id;
      this.selected.story = this.worldData.stories.find(item => String(item.id) === String(createdId)) || created;
      this.selected.task = null;
      this.message = "Quest created in Taiga.";
      await this.render();
    } catch (error) {
      this.message = `Could not create quest: ${error.message}`;
      await this.render();
    } finally {
      if (button) button.disabled = false;
    }
  }

  async submitObjective(event) {
    event.preventDefault();
    if (!this.selected.story) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const subject = String(values.get("subject") || "").trim();
    if (!subject) return;
    const payload = { subject, user_story: this.selected.story.id };
    const description = String(values.get("description") || "").trim();
    if (description) payload.description = description;
    const button = form.querySelector('[type="submit"]');
    if (button) button.disabled = true;
    try {
      await workService.createTask(this.selectedProject.id, payload);
      if (this.selected.story) {
        this.worldDataStore.invalidateStory(this.selectedProject.id, this.selected.story.id);
        const context = await this.ensureStoryContext(this.selected.story.id);
        this.worldData.tasks = context.tasks;
      }
      this.message = "Objective created in Taiga.";
      await this.render();
    } catch (error) {
      this.message = `Could not create objective: ${error.message}`;
      await this.render();
    } finally {
      if (button) button.disabled = false;
    }
  }

  async updateWorkStatus(kind, id, statusId) {
    if (!statusId) return;
    try {
      if (kind === "story") {
        await workService.updateStory(id, { status: Number(statusId) });
        this.worldDataStore.invalidateStory(this.selectedProject.id, id);
        const context = await this.ensureStoryContext(id);
        this.selected.story = context.story;
      } else {
        await workService.updateTask(id, { status: Number(statusId) });
        this.worldDataStore.invalidateStory(this.selectedProject.id, this.selected.story?.id);
        const context = await this.ensureStoryContext(this.selected.story?.id);
        this.selected.task = context.tasks.find(item => String(item.id) === String(id)) || this.selected.task;
        const ownTask = this.worldData.myTasks.find(item => String(item.id) === String(id));
        if (ownTask) Object.assign(ownTask, this.selected.task);
      }
      this.message = "Status updated in Taiga.";
    } catch (error) {
      this.message = `Could not update status: ${error.message}`;
    }
    await this.render();
  }

  renderSearchResults() {
    const target = this.root.querySelector("#search-results");
    if (!target) return;
    const query = this.searchQuery.trim().toLowerCase();
    const matches = this.worldData.myTasks.filter(task => {
      const story = task.user_story_extra_info?.subject || "";
      return !query || `${task.subject || ""} ${task.description || ""} ${story}`.toLowerCase().includes(query);
    });
    target.innerHTML = matches.length ? matches.map(task => `<button class="data-row" type="button" data-select-kind="tasks" data-select-id="${escapeHTML(task.id)}"><span class="data-row__marker">•</span><span class="data-row__main"><strong>${escapeHTML(task.subject || `Task #${task.id}`)}</strong><small>${escapeHTML(task.user_story_extra_info?.subject || "User Story unavailable")}</small></span><span class="data-row__arrow">↗</span></button>`).join("") : `<div class="panel-empty">No matching assigned tasks found.</div>`;
    target.querySelectorAll("[data-select-kind]").forEach(button => button.addEventListener("click", () => this.selectItem(button.dataset.selectKind, button.dataset.selectId)));
  }

  async mountWorld(version) {
    const canvas = this.root.querySelector("#game");
    if (!canvas) return;
    try {
      const [{ Game }, { DemoScene }] = await Promise.all([
        import("../engine/core/Game.js"),
        import("../scenes/DemoScene.js")
      ]);
      if (version !== this.renderVersion || !canvas.isConnected) return;
      const game = new Game({ canvas });
      const scene = new DemoScene(this.selectedProject?.name || "Project World");
      scene.setZoom(this.worldZoom);
      this.worldGame = game;
      this.worldCharacterKey = "";
      game.on("npc:interact", detail => {
        this.onNpcInteract({ detail });
      });
      await game.loadScene(scene);
      if (version !== this.renderVersion || !canvas.isConnected) {
        await game.dispose();
        return;
      }
      game.start();
    } catch (error) {
      const toast = this.root.querySelector("#world-toast");
      if (toast) toast.textContent = `World could not start: ${error.message}`;
    }
  }

  async disconnect() {
    try {
      await authService.disconnect();
      this.connected = false;
      this.user = null;
      this.projects = [];
      this.selectedProject = null;
      this.worldData = this.worldDataStore.reset();
      this.selectionVersion += 1;
      this.activePanel = "";
      location.hash = "#/connect";
    } catch (error) {
      this.message = error.message || "Could not disconnect from Taiga.";
      this.render();
    }
  }

  async disposeWorld() {
    const game = this.worldGame;
    this.worldGame = null;
    if (game) await game.dispose();
  }

  stop() {
    window.removeEventListener("hashchange", this.onHashChange);
    window.removeEventListener("keydown", this.onKeyDown);
    this.disposeWorld();
  }
}
