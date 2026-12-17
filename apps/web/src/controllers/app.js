import { authService } from "../services/auth.js";
import { projectService } from "../services/projects.js";
import { renderLayout } from "../views/layout.js";
import { connectView } from "../views/connect.js";
import { projectsView } from "../views/projects.js";
import { dashboardView } from "../views/dashboard.js";
import { worldView } from "../views/world.js";
import { normalizeProjects } from "../utils/dom.js";

export class AppController {
  constructor(root) {
    this.root = root;
    this.user = null;
    this.projects = [];
    this.connected = false;
    this.worldGame = null;
    this.onHashChange = () => this.render();
  }

  async start() {
    window.addEventListener("hashchange", this.onHashChange);
    await this.restoreSession();
    if (!location.hash) location.hash = this.connected ? "#/dashboard" : "#/connect";
    await this.render();
  }

  async restoreSession() {
    try {
      const [me, status] = await Promise.all([authService.me(), authService.status()]);
      this.user = me.user || me;
      this.connected = status.connected ?? status.configured ?? true;
      if (this.connected) await this.loadProjects();
    } catch {
      this.connected = false;
      this.user = null;
    }
  }

  async loadProjects() {
    const payload = await projectService.list();
    this.projects = normalizeProjects(payload);
  }

  async render() {
    this.disposeWorld();
    const route = location.hash.replace(/^#\/?/, "") || "dashboard";
    const page = ["connect", "projects", "dashboard", "world"].includes(route) ? route : "dashboard";
    let content = "";
    if (page === "connect") content = connectView({ connected: this.connected, user: this.user });
    if (page === "dashboard") content = dashboardView(this.projects, this.user);
    if (page === "projects") content = projectsView(this.projects, sessionStorage.getItem("jiraiga.projectId"));
    if (page === "world") content = worldView();
    this.root.innerHTML = renderLayout(content, page, this.user);
    this.bindNavigation(page);
    if (page === "connect") this.bindConnect();
    if (page === "projects") this.bindProjects();
    if (page === "world") await this.mountWorld();
  }

  bindNavigation(page) {
    if (page !== "connect" && !this.connected) {
      // Pages remain accessible for local game exploration; project data requires a connection.
    }
  }

  bindConnect() {
    const form = this.root.querySelector("#connect-form");
    const message = this.root.querySelector("#connect-message");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      message.textContent = "Menghubungkan ke Taiga…";
      const data = new FormData(form);
      const credentials = {
        access_token: String(data.get("access_token")).trim(),
        refresh_token: String(data.get("refresh_token")).trim(),
        session_id: String(data.get("session_id")).trim(),
      };
      try {
        await authService.connect(credentials);
        const [me, status] = await Promise.all([authService.me(), authService.status()]);
        this.user = me.user || me;
        this.connected = status.connected ?? status.configured ?? true;
        await this.loadProjects();
        location.hash = "#/dashboard";
      } catch (error) {
        message.textContent = error.message || "Koneksi gagal. Periksa kembali kredensial dan backend.";
      } finally {
        button.disabled = false;
      }
    });
    this.root.querySelector("#check-connection").addEventListener("click", async () => {
      try {
        const [me, status] = await Promise.all([authService.me(), authService.status()]);
        this.user = me.user || me;
        this.connected = status.connected ?? status.configured ?? true;
        await this.loadProjects();
        message.textContent = "Koneksi aktif dan identitas berhasil diverifikasi.";
        this.render();
      } catch (error) {
        message.textContent = error.message || "Sesi belum terhubung.";
      }
    });
    this.root.querySelector("#disconnect")?.addEventListener("click", async () => {
      try {
        await authService.disconnect();
        this.connected = false;
        this.user = null;
        this.projects = [];
        await this.render();
      } catch (error) {
        message.textContent = error.message || "Gagal memutus koneksi.";
      }
    });
  }

  bindProjects() {
    this.root.querySelector("#reload-projects")?.addEventListener("click", async () => {
      const button = this.root.querySelector("#reload-projects");
      button.disabled = true;
      try { await this.loadProjects(); await this.render(); }
      catch (error) { window.alert(error.message || "Gagal memuat project."); }
    });
    this.root.querySelectorAll("[data-project-id]").forEach((card) => {
      card.addEventListener("click", () => {
        sessionStorage.setItem("jiraiga.projectId", card.dataset.projectId);
        sessionStorage.setItem("jiraiga.projectName", card.querySelector("strong").textContent);
        location.hash = "#/dashboard";
      });
    });
  }

  async mountWorld() {
    const { Game } = await import("../engine/core/Game.js");
    const { DemoScene } = await import("../scenes/DemoScene.js");
    const canvas = this.root.querySelector("#game");
    if (!canvas || location.hash.replace(/^#\/?/, "") !== "world") return;
    const game = new Game({ canvas, pixelRatio: 2 });
    this.worldGame = game;
    const status = this.root.querySelector("#status");
    const pause = this.root.querySelector("#pause");
    await game.loadScene(new DemoScene());
    game.on("started", () => { if (status) status.textContent = "World ready · Explore freely"; });
    game.on("paused", () => { if (status) status.textContent = "Game paused"; if (pause) pause.textContent = "Resume"; });
    game.on("resumed", () => { if (status) status.textContent = "World ready · Explore freely"; if (pause) pause.textContent = "Pause"; });
    game.on("fps", ({ fps }) => { const fpsNode = this.root.querySelector("#fps"); if (fpsNode) fpsNode.textContent = `${fps} FPS`; });
    pause?.addEventListener("click", () => game.isPaused ? game.resume() : game.pause());
    this.root.querySelector("#reset")?.addEventListener("click", () => game.scene?.resetCamera());
    game.start();
  }

  disposeWorld() {
    this.worldGame?.dispose();
    this.worldGame = null;
  }

  stop() {
    window.removeEventListener("hashchange", this.onHashChange);
    this.disposeWorld();
  }
}
