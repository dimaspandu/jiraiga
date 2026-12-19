const DEFAULT_ZOOM = 2;
const FOLLOW_RESPONSE = 9;

export class Camera2D {
  constructor({
    x = 0,
    y = 0,
    zoom = DEFAULT_ZOOM,
    minZoom = 1,
    maxZoom = 4,
  } = {}) {
    this.x = x;
    this.y = y;
    this.minZoom = minZoom;
    this.maxZoom = maxZoom;
    this.defaultZoom = this._clampZoom(zoom);
    this.zoom = this.defaultZoom;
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

  update(delta = 1 / 60) {
    if (!this.target || delta <= 0) return;

    const targetX = this.target.x + this.target.width / 2;
    const targetY = this.target.y + this.target.height / 2;
    const blend = 1 - Math.exp(-FOLLOW_RESPONSE * delta);
    this.x += (targetX - this.x) * blend;
    this.y += (targetY - this.y) * blend;
  }

  setZoom(zoom) {
    this.zoom = this._clampZoom(zoom);
    return this.zoom;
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
    this.zoom = this.defaultZoom;
  }

  _clampZoom(zoom) {
    const minimum = Math.ceil(this.minZoom);
    const maximum = Math.floor(this.maxZoom);
    const requestedZoom = Number.isFinite(zoom) ? zoom : DEFAULT_ZOOM;
    return Math.min(maximum, Math.max(minimum, Math.round(requestedZoom)));
  }
}
