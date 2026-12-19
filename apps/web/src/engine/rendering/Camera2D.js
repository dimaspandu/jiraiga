export class Camera2D {
  constructor({ x = 0, y = 0, zoom = 2, minZoom = 1, maxZoom = 4 } = {}) {
    this.x = x;
    this.y = y;
    this.zoom = zoom;
    this.minZoom = minZoom;
    this.maxZoom = maxZoom;
    this.viewportWidth = 1;
    this.viewportHeight = 1;
    this.target = null;
  }

  resize(width, height) {
    this.viewportWidth = width;
    this.viewportHeight = height;
  }

  follow(target) {
    this.target = target;
  }

  update() {
    if (!this.target) return;
    const targetX = this.target.x + this.target.width / 2;
    const targetY = this.target.y + this.target.height / 2;
    this.x += (targetX - this.x) * 0.14;
    this.y += (targetY - this.y) * 0.14;
  }

  worldToScreen(x, y) {
    return {
      x: (x - this.x) * this.zoom + this.viewportWidth / 2,
      y: (y - this.y) * this.zoom + this.viewportHeight / 2,
    };
  }

  screenToWorld(x, y) {
    return {
      x: (x - this.viewportWidth / 2) / this.zoom + this.x,
      y: (y - this.viewportHeight / 2) / this.zoom + this.y,
    };
  }

  reset(target = null) {
    this.target = target;
    if (target) {
      this.x = target.x + target.width / 2;
      this.y = target.y + target.height / 2;
    } else {
      this.x = 0;
      this.y = 0;
    }
    this.zoom = 2;
  }
}
