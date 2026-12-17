let nextObjectId = 1;

export class GameObject {
  constructor(name = "GameObject", { x = 0, y = 0, width = 16, height = 16, depth = 0, visible = true, tag = "" } = {}) {
    this.id = `object-${nextObjectId++}`;
    this.name = name;
    this.tag = tag;
    this.scene = null;
    this.x = x; this.y = y; this.width = width; this.height = height;
    this.depth = depth;
    this.visible = visible;
    this.active = true;
    this.components = new Map();
  }
  addComponent(name, component, ...args) {
    if (this.components.has(name)) throw new Error(`Duplicate component: ${name}`);
    const instance = typeof component === "function" ? new component(this, ...args) : component;
    instance.gameObject = this;
    instance.scene = this.scene;
    instance.init?.();
    this.components.set(name, instance);
    return instance;
  }
  getComponent(name) { return this.components.get(name) ?? null; }
  removeComponent(name) { const component = this.components.get(name); if (!component) return false; component.dispose?.(); this.components.delete(name); return true; }
  update(dt) { if (this.active) for (const component of this.components.values()) component.update?.(dt); }
  fixedUpdate(dt) { if (this.active) for (const component of this.components.values()) component.fixedUpdate?.(dt); }
  render(dt) { if (this.active) for (const component of this.components.values()) component.render?.(dt); }
  getBounds() { return { x: this.x, y: this.y, width: this.width, height: this.height }; }
  dispose() { for (const component of this.components.values()) component.dispose?.(); this.components.clear(); this.scene = null; }
}
