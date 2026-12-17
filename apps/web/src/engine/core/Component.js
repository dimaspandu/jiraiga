export class Component {
  constructor(gameObject) { this.gameObject = gameObject; this.scene = gameObject?.scene ?? null; }
  init() {}
  update(_dt) {}
  fixedUpdate(_dt) {}
  render(_dt) {}
  dispose() {}
}
