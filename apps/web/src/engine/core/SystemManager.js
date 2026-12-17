export class SystemManager {
  constructor(scene) { this.scene = scene; this.systems = new Map(); }
  add(name, system) {
    if (this.systems.has(name)) throw new Error(`Duplicate system: ${name}`);
    system.scene = this.scene; system.game = this.scene.game;
    this.systems.set(name, system); system.init?.(); return system;
  }
  get(name) { return this.systems.get(name) ?? null; }
  update(dt) { for (const system of this.systems.values()) system.update?.(dt); }
  fixedUpdate(dt) { for (const system of this.systems.values()) system.fixedUpdate?.(dt); }
  render(dt) { for (const system of this.systems.values()) system.render?.(dt); }
  dispose() { for (const system of this.systems.values()) system.dispose?.(); this.systems.clear(); }
}
