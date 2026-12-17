import { authService } from "../services/auth.js";
import { projectService } from "../services/projects.js";
import { workService } from "../services/work.js";
import { normalizeProjects } from "../utils/dom.js";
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
    this.worldData = { epics: [], stories: [], tasks: [], characters: [] };
    this.loaded = new Set();
    this.selected = { epic: null, story: null, task: null, character: null };
    this.activePanel = "";
    this.searchQuery = "";
    this.message = "";
    this.renderVersion = 0;
    this.onHashChange = () => this.render();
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
        data: this.worldData,
        selected: this.selected,
        query: this.searchQuery,
        message: this.message
      });
      if (existingCanvas) this.root.querySelector("#game")?.replaceWith(existingCanvas);
    }

    if (route === "connect") this.bindConnect();
    if (route === "menu") this.bindMenu();
    if (route === "world") {
      this.bindWorld();
      if (!this.worldGame) await this.mountWorld(version);
      if (this.activePanel === "search") this.renderSearchResults();
    }
  }

  bindConnect() {
    const form = this.root.querySelector("#connect-form");
    const message = this.root.querySelector("#connect-message");
    form?.addEventListener("submit", async event => {
      event.preventDefault();
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      message.textContent = "Connecting to Taiga...";
      const values = new FormData(form);
      const credentials = {
        access_token: String(values.get("access_token")).trim(),
        refresh_token: String(values.get("refresh_token")).trim(),
        session_id: String(values.get("session_id")).trim()
      };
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
        this.worldData = { epics: [], stories: [], tasks: [], characters: [] };
        this.loaded.clear();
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
    this.root.querySelector("#close-panel")?.addEventListener("click", () => { this.activePanel = ""; this.message = ""; this.render(); });
    this.root.querySelector("#world-data-search")?.addEventListener("input", event => {
      this.searchQuery = event.target.value;
      this.renderSearchResults();
    });
    this.root.querySelectorAll("[data-select-kind]").forEach(button => {
      button.addEventListener("click", () => this.selectItem(button.dataset.selectKind, button.dataset.selectId));
    });
  }

  async openPanel(panel) {
    this.activePanel = this.activePanel === panel ? "" : panel;
    this.message = "";
    this.render();
    if (!this.activePanel) return;
    try {
      if (["epics", "stories", "quests", "search"].includes(panel)) {
        const needs = panel === "epics" ? ["epics"] : panel === "stories" ? ["stories"] : panel === "quests" ? ["tasks"] : ["epics", "stories", "tasks"];
        await Promise.all(needs.map(key => this.ensureData(key)));
      }
      if (panel === "characters") {
        await Promise.all(["stories", "tasks", "characters"].map(key => this.ensureData(key)));
      }
      if (this.activePanel === panel) await this.render();
    } catch (error) {
      this.message = error.message || "Could not load data from Taiga.";
      if (this.activePanel === panel) this.render();
    }
  }

  async ensureData(kind) {
    if (this.loaded.has(kind)) return;
    const projectId = this.selectedProject?.id;
    if (!projectId || !Number.isFinite(Number(projectId))) throw new Error("The selected Taiga project does not expose a numeric project ID.");
    const loaders = {
      epics: () => workService.epics(projectId),
      stories: () => workService.stories(projectId),
      tasks: () => workService.tasks(projectId),
      characters: () => workService.users(projectId)
    };
    const payload = await loaders[kind]();
    const rows = normalizeProjects(payload);
    if (kind === "characters") {
      const assignedIds = new Set([
        ...this.worldData.stories.map(item => item.assigned_to),
        ...this.worldData.tasks.map(item => item.assigned_to)
      ].filter(value => value !== null && value !== undefined));
      this.worldData.characters = rows.filter(user => assignedIds.has(user.id));
    } else {
      this.worldData[kind] = rows;
    }
    this.loaded.add(kind);
  }

  selectItem(kind, id) {
    const collection = kind === "epics" ? this.worldData.epics
      : kind === "stories" ? this.worldData.stories
      : kind === "tasks" ? this.worldData.tasks
      : this.worldData.characters;
    const item = collection.find(entry => String(entry.id) === String(id));
    if (!item) return;
    if (kind === "epics") {
      this.selected.epic = item;
      this.selected.story = null;
      this.selected.task = null;
      this.activePanel = "stories";
    } else if (kind === "stories") {
      this.selected.story = item;
      this.selected.task = null;
      this.activePanel = "quests";
    } else if (kind === "tasks") {
      this.selected.task = item;
      this.activePanel = "quests";
    } else if (kind === "characters") {
      this.selected.character = item;
      this.activePanel = "characters";
    }
    this.message = "";
    this.render();
    if (this.activePanel === "quests") this.ensureData("tasks").then(() => this.render()).catch(error => {
      this.message = error.message || "Could not load quest objectives.";
      this.render();
    });
  }

  renderSearchResults() {
    const target = this.root.querySelector("#search-results");
    if (!target) return;
    const query = this.searchQuery.trim().toLowerCase();
    const groups = [
      ["Epic", this.worldData.epics, "epics"],
      ["User Story", this.worldData.stories, "stories"],
      ["Task", this.worldData.tasks, "tasks"]
    ];
    const matches = groups.flatMap(([label, items, kind]) => items
      .filter(item => !query || `${item.subject || item.name || ""} ${item.description || ""}`.toLowerCase().includes(query))
      .map(item => ({ label, kind, item })));
    target.innerHTML = matches.length ? matches.map(({ label, kind, item }) => `<button class="data-row" type="button" data-select-kind="${kind}" data-select-id="${item.id}"><span class="data-row__marker">${label === "Epic" ? "◈" : label === "Task" ? "•" : "▤"}</span><span class="data-row__main"><strong>${this.escapeText(item.subject || item.name || `Item #${item.id}`)}</strong><small>${label}</small></span><span class="data-row__arrow">↗</span></button>`).join("") : `<div class="panel-empty">No matching work items found.</div>`;
    target.querySelectorAll("[data-select-kind]").forEach(button => button.addEventListener("click", () => this.selectItem(button.dataset.selectKind, button.dataset.selectId)));
  }

  escapeText(value) {
    return String(value).replace(/[&<>"']/g, character => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[character]);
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
      const game = new Game({ canvas, pixelRatio: 2 });
      const scene = new DemoScene(this.selectedProject?.name || "Project World");
      this.worldGame = game;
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
      this.worldData = { epics: [], stories: [], tasks: [], characters: [] };
      this.loaded.clear();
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
