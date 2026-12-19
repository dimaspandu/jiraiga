export class Renderer2D {
  constructor(canvas, {
    pixelRatio = null,
    maxPixelRatio = Number.POSITIVE_INFINITY,
    background = "#17251f",
  } = {}) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d", { alpha: false });
    if (!this.context) throw new Error("A 2D canvas context is required.");

    this.pixelRatio = pixelRatio;
    this.maxPixelRatio = maxPixelRatio;
    this.background = background;
    this.width = 1;
    this.height = 1;
    this.scaleX = 1;
    this.scaleY = 1;
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);

    const deviceRatio = globalThis.devicePixelRatio || 1;
    const requestedRatio = Math.min(this.pixelRatio ?? deviceRatio, deviceRatio);
    const ratio = Math.min(this.maxPixelRatio, Math.max(1, requestedRatio));
    const backingWidth = Math.max(1, Math.round(this.width * ratio));
    const backingHeight = Math.max(1, Math.round(this.height * ratio));

    // Resizing a canvas clears its pixels and resets every rendering setting.
    const backingChanged = this.canvas.width !== backingWidth
      || this.canvas.height !== backingHeight;
    if (this.canvas.width !== backingWidth) this.canvas.width = backingWidth;
    if (this.canvas.height !== backingHeight) this.canvas.height = backingHeight;

    const scaleX = this.canvas.width / this.width;
    const scaleY = this.canvas.height / this.height;
    if (backingChanged || scaleX !== this.scaleX || scaleY !== this.scaleY) {
      this.scaleX = scaleX;
      this.scaleY = scaleY;
      this.context.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
    }
    if (backingChanged) this.context.imageSmoothingEnabled = false;
  }

  render(scene, delta = 1 / 60) {
    const context = this.context;
    const camera = scene.camera;
    if (!camera) return;

    camera.resize(this.width, this.height);
    camera.update(delta);

    context.fillStyle = scene.background ?? this.background;
    context.fillRect(0, 0, this.width, this.height);

    const zoom = camera.zoom;
    const translateX = this._snap(this.width / 2 - camera.x * zoom, this.scaleX);
    const translateY = this._snap(this.height / 2 - camera.y * zoom, this.scaleY);

    context.save();
    try {
      context.imageSmoothingEnabled = false;
      context.translate(translateX, translateY);
      context.scale(zoom, zoom);
      scene.tilemapRenderer?.draw(context);

      const drawables = [...scene.objects.values()]
        .filter(object => object.visible && object.active && object.draw)
        .sort((a, b) => this._depth(a) - this._depth(b));

      for (const object of drawables) {
        const offsetX = this._snapObjectOffset(
          translateX,
          object.x,
          zoom,
          this.scaleX,
        );
        const offsetY = this._snapObjectOffset(
          translateY,
          object.y,
          zoom,
          this.scaleY,
        );

        context.save();
        try {
          context.translate(offsetX, offsetY);
          context.imageSmoothingEnabled = false;
          object.draw(context, scene.game.assets);
        } finally {
          context.restore();
        }
      }
    } finally {
      context.restore();
    }

    if (scene.overlayRenderer?.draw) {
      context.save();
      try {
        context.imageSmoothingEnabled = false;
        scene.overlayRenderer.draw(context, camera, this.width, this.height);
      } finally {
        context.restore();
      }
    }
  }

  dispose() {
    this.context = null;
  }

  _snap(value, scale) {
    return Math.round(value * scale) / scale;
  }

  _snapObjectOffset(translation, worldPosition, zoom, scale) {
    const screenPosition = translation + worldPosition * zoom;
    return (this._snap(screenPosition, scale) - screenPosition) / zoom;
  }

  _depth(object) {
    return object.depth ?? object.y + object.height;
  }
}
