import { GameLoop } from "./GameLoop.js";
import { SceneManager } from "./SceneManager.js";
import { Renderer2D } from "../rendering/Renderer2D.js";
import { InputManager } from "../input/InputManager.js";
import { AssetManager } from "../assets/AssetManager.js";
import { EventBus } from "../events/EventBus.js";

export class Game {
  constructor({ canvas, pixelRatio = null, background = "#17251f" } = {}) {
    if (!canvas) throw new Error("Game requires a canvas element.");

    this.events = new EventBus();
    this.renderer = new Renderer2D(canvas, { pixelRatio, background });
    this.input = new InputManager(canvas);
    this.assets = new AssetManager();
    this.scenes = new SceneManager(this);
    this.isRunning = false;
    this.isPaused = false;
    this.loop = new GameLoop({
      update: delta => this.scene?.update(delta),
      fixedUpdate: delta => this.scene?.fixedUpdate(delta),
      render: delta => {
        if (!this.scene) return;
        this.scene.render(delta);
        this.renderer.render(this.scene, delta);
      },
    });
    this.loop.onFPS = fps => this.emit("fps", { fps });
    this._resizeObserver = new ResizeObserver(() => this.renderer.resize());
    this._onWindowResize = () => this.renderer.resize();
    this._resizeObserver.observe(canvas);
    window.addEventListener("resize", this._onWindowResize);
  }

  get scene() {
    return this.scenes.current;
  }

  on(type, callback) {
    return this.events.on(type, callback);
  }

  emit(type, payload) {
    this.events.emit(type, payload);
  }

  async loadScene(scene) {
    await this.scenes.load(scene);
    return scene;
  }

  start() {
    if (!this.scene) throw new Error("Load a scene before starting the game.");
    if (this.isRunning && !this.isPaused) return;
    this.isRunning = true;
    this.isPaused = false;
    this.loop.start();
    this.emit("started");
  }

  pause() {
    if (!this.isRunning || this.isPaused) return;
    this.isPaused = true;
    this.loop.pause();
    this.emit("paused");
  }

  resume() {
    if (!this.isRunning || !this.isPaused) return;
    this.isPaused = false;
    this.loop.resume();
    this.emit("resumed");
  }

  step() {
    if (!this.isRunning) return;
    if (!this.isPaused) this.pause();
    this.loop.stepOnce();
  }

  stop() {
    this.loop.stop();
    this.isRunning = false;
    this.isPaused = false;
  }

  async dispose() {
    this.stop();
    await this.scenes.dispose();
    this.input.dispose();
    this.assets.dispose();
    this.renderer.dispose();
    this._resizeObserver.disconnect();
    window.removeEventListener("resize", this._onWindowResize);
    this.events.clear();
  }
}
