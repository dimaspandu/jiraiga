export class Sprite {
  constructor({
    image,
    frameWidth,
    frameHeight,
    frame = 0,
    scale = 1,
    offsetX = 0,
    offsetY = 0,
    frameBottomOffsets = [],
    anchorX = 0.5,
    anchorY = 1,
    alpha = 1,
    smoothing = false
  } = {}) {
    Object.assign(this, {
      image,
      frameWidth,
      frameHeight,
      frame,
      scale,
      offsetX,
      offsetY,
      frameBottomOffsets,
      anchorX,
      anchorY,
      alpha,
      smoothing
    });
  }

  setFrame(frame) {
    this.frame = frame;
  }

  draw(ctx, x, y) {
    if (!this.image?.complete
      || !this.image.naturalWidth
      || !Number.isFinite(this.frameWidth)
      || !Number.isFinite(this.frameHeight)
      || this.frameWidth <= 0
      || this.frameHeight <= 0) return;

    const columns = Math.floor(this.image.naturalWidth / this.frameWidth);
    const rows = Math.floor(this.image.naturalHeight / this.frameHeight);
    if (!columns || !rows) return;
    const frame = Math.max(0, Math.min(this.frame, columns * rows - 1));
    const sourceX = (frame % columns) * this.frameWidth;
    const sourceY = Math.floor(frame / columns) * this.frameHeight;
    const width = this.frameWidth * this.scale;
    const height = this.frameHeight * this.scale;

    ctx.save();
    ctx.globalAlpha *= this.alpha;
    ctx.imageSmoothingEnabled = this.smoothing;
    ctx.drawImage(
      this.image,
      sourceX,
      sourceY,
      this.frameWidth,
      this.frameHeight,
      x - width * this.anchorX + this.offsetX,
      y - height * this.anchorY + this.offsetY + (this.frameBottomOffsets[frame] ?? 0) * this.scale,
      width,
      height
    );
    ctx.restore();
  }
}
