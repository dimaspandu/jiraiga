export class TileMap {
  constructor({ width, height, tileWidth = 16, tileHeight = 16, layers = ["ground", "detail", "collision"] }) {
    if (!Number.isInteger(width) || width < 1 || !Number.isInteger(height) || height < 1) {
      throw new TypeError("TileMap dimensions must be positive integers.");
    }

    this.width = width;
    this.height = height;
    this.tileWidth = tileWidth;
    this.tileHeight = tileHeight;
    this.layers = new Map(layers.map(name => [name, new Array(width * height).fill(null)]));
    this.collision = new Set();
  }

  isInside(col, row) {
    return Number.isInteger(col)
      && Number.isInteger(row)
      && col >= 0
      && row >= 0
      && col < this.width
      && row < this.height;
  }

  _index(col, row) {
    return this.isInside(col, row) ? row * this.width + col : -1;
  }

  setTile(layer, col, row, tileId) {
    const index = this._index(col, row);
    if (index < 0) throw new RangeError(`Tile outside map: ${col}, ${row}`);
    if (!this.layers.has(layer)) this.layers.set(layer, new Array(this.width * this.height).fill(null));
    this.layers.get(layer)[index] = tileId;
    return this;
  }

  getTile(layer, col, row) {
    const index = this._index(col, row);
    return index < 0 ? null : this.layers.get(layer)?.[index] ?? null;
  }

  setBlocked(col, row, blocked = true) {
    const index = this._index(col, row);
    if (index < 0) return false;
    if (blocked) this.collision.add(index);
    else this.collision.delete(index);
    return true;
  }

  isBlocked(col, row) {
    const index = this._index(col, row);
    return index < 0 || this.collision.has(index);
  }

  fill(layer, tileId) {
    const data = this.layers.get(layer) || new Array(this.width * this.height).fill(null);
    data.fill(tileId);
    this.layers.set(layer, data);
    return this;
  }

  worldToTile(x, y) {
    return {
      col: Math.floor(x / this.tileWidth),
      row: Math.floor(y / this.tileHeight),
    };
  }

  tileToWorld(col, row) {
    return {
      x: col * this.tileWidth,
      y: row * this.tileHeight,
    };
  }
}
