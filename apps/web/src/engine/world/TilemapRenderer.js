export class TilemapRenderer {
  constructor(tilemap, {
    tileset,
    tileSize = 16,
    columns = 8,
    sourceInset = 0,
    drawOrder = ["ground", "detail"],
  } = {}) {
    this.tilemap = tilemap;
    this.tileset = tileset;
    this.tileSize = tileSize;
    this.columns = columns;
    this.sourceInset = sourceInset;
    this.drawOrder = drawOrder;
    this.tiles = new Map();
  }

  define(id, index) {
    this.tiles.set(id, index);
    return this;
  }

  draw(context) {
    if (!this.tileset?.naturalWidth || !this.tileset?.naturalHeight) return;

    const transform = context.getTransform();
    const { tileWidth, tileHeight, width, height } = this.tilemap;

    context.save();
    try {
      context.imageSmoothingEnabled = false;

      for (const layer of this.drawOrder) {
        for (let row = 0; row < height; row += 1) {
          for (let col = 0; col < width; col += 1) {
            const tileId = this.tilemap.getTile(layer, col, row);
            const index = this.tiles.get(tileId);
            if (index === undefined) continue;

            const sourceSize = this.tileSize - this.sourceInset;
            const sourceX = (index % this.columns) * this.tileSize + this.sourceInset;
            const sourceY = Math.floor(index / this.columns) * this.tileSize + this.sourceInset;
            if (sourceSize <= 0
              || sourceX + sourceSize > this.tileset.naturalWidth
              || sourceY + sourceSize > this.tileset.naturalHeight) continue;

            const worldX = col * tileWidth;
            const worldY = row * tileHeight;
            const destination = this._snapTile(
              transform,
              worldX,
              worldY,
              tileWidth,
              tileHeight,
            );

            context.drawImage(
              this.tileset,
              sourceX,
              sourceY,
              sourceSize,
              sourceSize,
              destination.x,
              destination.y,
              destination.width,
              destination.height,
            );
          }
        }
      }
    } finally {
      context.restore();
    }
  }

  _snapTile(transform, x, y, width, height) {
    const left = Math.round(transform.e + transform.a * x);
    const top = Math.round(transform.f + transform.d * y);
    const right = Math.round(transform.e + transform.a * (x + width));
    const bottom = Math.round(transform.f + transform.d * (y + height));

    return {
      x: (left - transform.e) / transform.a,
      y: (top - transform.f) / transform.d,
      width: (right - left) / transform.a,
      height: (bottom - top) / transform.d,
    };
  }
}
