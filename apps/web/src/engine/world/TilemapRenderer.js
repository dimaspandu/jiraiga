export class TilemapRenderer {
  constructor(tilemap, { tileset, tileSize = 16, columns = 8, drawOrder = ["ground", "detail"] } = {}) {
    this.tilemap = tilemap; this.tileset = tileset; this.tileSize = tileSize; this.columns = columns; this.drawOrder = drawOrder;
    this.tiles = new Map();
  }
  define(id, index) { this.tiles.set(id, index); return this; }
  draw(ctx) {
    if (!this.tileset) return;
    const { tileWidth, tileHeight, width, height } = this.tilemap;
    for (const layer of this.drawOrder) {
      for (let row = 0; row < height; row++) {
        for (let col = 0; col < width; col++) {
          const id = this.tilemap.getTile(layer, col, row);
          if (!id) continue;
          const index = this.tiles.get(id);
          if (index === undefined) continue;
          const sx = (index % this.columns) * this.tileSize;
          const sy = Math.floor(index / this.columns) * this.tileSize;
          ctx.drawImage(this.tileset, sx, sy, this.tileSize, this.tileSize, col * tileWidth, row * tileHeight, tileWidth, tileHeight);
        }
      }
    }
  }
}
