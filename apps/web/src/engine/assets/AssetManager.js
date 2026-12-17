export class AssetManager {
  constructor() { this.cache = new Map(); this.pending = new Map(); }
  async loadImage(key, url) {
    if (this.cache.has(key)) return this.cache.get(key);
    if (this.pending.has(key)) return this.pending.get(key);
    const request = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => { this.cache.set(key, image); this.pending.delete(key); resolve(image); };
      image.onerror = () => { this.pending.delete(key); reject(new Error(`Failed to load image: ${url}`)); };
      image.src = url;
    });
    this.pending.set(key, request);
    return request;
  }
  async loadImages(entries) { return Promise.all(entries.map(([key, url]) => this.loadImage(key, url))); }
  get(key) { return this.cache.get(key) ?? null; }
  has(key) { return this.cache.has(key); }
  dispose() { this.cache.clear(); this.pending.clear(); }
}
