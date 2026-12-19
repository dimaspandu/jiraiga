export class EventBus {
  constructor() {
    this.listeners = new Map();
  }

  on(type, callback) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(callback);
    return () => this.off(type, callback);
  }

  off(type, callback) {
    const listeners = this.listeners.get(type);
    if (!listeners) return;
    listeners.delete(callback);
    if (listeners.size === 0) this.listeners.delete(type);
  }

  emit(type, payload) {
    for (const callback of this.listeners.get(type) || []) callback(payload);
  }

  clear() {
    this.listeners.clear();
  }
}
