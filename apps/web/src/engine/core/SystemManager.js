export class SystemManager {
  constructor(scene) {
    this.scene = scene;
    this.systems = new Map();
  }

  add(name, system) {
    if (this.systems.has(name)) throw new Error(`Duplicate system: ${name}`);
    system.scene = this.scene;
    system.game = this.scene.game;
    this.systems.set(name, system);
    system.init?.();
    return system;
  }

  get(name) {
    return this.systems.get(name) ?? null;
  }

  update(delta) {
    for (const system of this.systems.values()) system.update?.(delta);
  }

  fixedUpdate(delta) {
    for (const system of this.systems.values()) system.fixedUpdate?.(delta);
  }

  render(delta) {
    for (const system of this.systems.values()) system.render?.(delta);
  }

  dispose() {
    for (const system of this.systems.values()) system.dispose?.();
    this.systems.clear();
  }
}
