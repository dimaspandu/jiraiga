export class Renderer2D {
  constructor(canvas, { pixelRatio = 2, background = "#17251f" } = {}) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d", { alpha: false });
    this.pixelRatio = pixelRatio;
    this.background = background;
    this.width = 1; this.height = 1;
    this.resize();
  }
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));
    const ratio = Math.max(1, Math.min(this.pixelRatio, window.devicePixelRatio || 1));
    this.canvas.width = Math.floor(this.width * ratio);
    this.canvas.height = Math.floor(this.height * ratio);
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  render(scene) {
    const ctx = this.context;
    const camera = scene.camera;
    if (!camera) return;
    camera.resize(this.width, this.height);
    camera.update();
    ctx.fillStyle = scene.background ?? this.background;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(this.width / 2 - camera.x * camera.zoom, this.height / 2 - camera.y * camera.zoom);
    ctx.scale(camera.zoom, camera.zoom);
    scene.tilemapRenderer?.draw(ctx);
    const drawables = [...scene.objects.values()].filter(object => object.visible && object.active && object.draw).sort((a, b) => (a.depth || a.y + a.height) - (b.depth || b.y + b.height));
    for (const object of drawables) object.draw(ctx, scene.game.assets);
    ctx.restore();
    scene.overlayRenderer?.draw?.(ctx, camera, this.width, this.height);
  }
  dispose() { this.context = null; }
}
