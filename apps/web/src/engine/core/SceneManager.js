export class SceneManager {
  constructor(game) { this.game = game; this.current = null; }
  async load(scene) {
    if (this.current) await this.unload();
    scene.game = this.game;
    this.current = scene;
    try { await scene.init(); }
    catch (error) { this.current = null; scene.game = null; throw error; }
  }
  async unload() { if (!this.current) return; const previous = this.current; this.current = null; await previous.dispose(); }
  async dispose() { await this.unload(); }
}
