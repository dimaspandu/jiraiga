import { GameObject } from "./GameObject.js";
import { SystemManager } from "./SystemManager.js";

export class Scene {
  constructor(name = "Scene", { background = "#17251f" } = {}) {
    this.name = name;
    this.game = null;
    this.background = background;
    this.camera = null;
    this.objects = new Map();
    this.systems = new SystemManager(this);
  }

  async init() {}

  update(delta) {
    this.systems.update(delta);
    for (const object of this.objects.values()) object.update(delta);
  }

  fixedUpdate(delta) {
    this.systems.fixedUpdate(delta);
    for (const object of this.objects.values()) object.fixedUpdate(delta);
  }

  render(delta) {
    this.systems.render(delta);
    for (const object of this.objects.values()) object.render(delta);
  }

  createObject(name, options = {}) {
    return this.addObject(new GameObject(name, options));
  }

  addObject(object) {
    if (this.objects.has(object.id)) throw new Error(`Duplicate game object: ${object.id}`);
    object.scene = this;
    this.objects.set(object.id, object);
    return object;
  }

  removeObject(id) {
    const object = typeof id === "string" ? this.objects.get(id) : id;
    if (!object) return false;
    this.objects.delete(object.id);
    object.dispose();
    return true;
  }

  addSystem(name, system) {
    return this.systems.add(name, system);
  }

  getObject(id) {
    return this.objects.get(id) ?? null;
  }

  async dispose() {
    for (const object of this.objects.values()) object.dispose();
    this.objects.clear();
    this.systems.dispose();
    this.game = null;
  }
}
