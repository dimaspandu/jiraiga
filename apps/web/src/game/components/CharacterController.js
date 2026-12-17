import { Animator } from "../../engine/components/Animator.js";

const DIRECTIONS = {
  down: { row: 0, idle: 1 },
  left: { row: 1, idle: 4 },
  right: { row: 2, idle: 7 },
  up: { row: 3, idle: 10 }
};

export class CharacterController {
  constructor(gameObject, { speed = 78, sprite, tilemap, pathfinder } = {}) {
    this.gameObject = gameObject;
    this.speed = speed;
    this.sprite = sprite;
    this.tilemap = tilemap;
    this.pathfinder = pathfinder;
    this.direction = "down";
    this.moving = false;
    this.wasMoving = false;
    this.path = [];

    this.animator = new Animator({
      animations: {
        "walk-down": { frames: [0, 1, 2], frameDuration: 0.14 },
        "walk-left": { frames: [3, 4, 5], frameDuration: 0.14 },
        "walk-right": { frames: [6, 7, 8], frameDuration: 0.14 },
        "walk-up": { frames: [9, 10, 11], frameDuration: 0.14 }
      }
    });
    this.sprite.setFrame(DIRECTIONS.down.idle);
  }

  getTilePosition() {
    return this.tilemap.worldToTile(
      this.gameObject.x + this.gameObject.width / 2,
      this.gameObject.y + this.gameObject.height - 1
    );
  }

  moveTo(col, row) {
    const start = this.getTilePosition();
    this.path = this.pathfinder.findPath(start, { col, row });
    this.moving = this.path.length > 0;
    if (this.moving) this._playWalkAnimation();
  }

  _playWalkAnimation() {
    this.animator.play(`walk-${this.direction}`);
  }

  update(dt) {
    const object = this.gameObject;

    if (this.path.length) {
      const next = this.path[0];
      const targetX = next.col * this.tilemap.tileWidth + (this.tilemap.tileWidth - object.width) / 2;
      const targetY = next.row * this.tilemap.tileHeight + this.tilemap.tileHeight - object.height;
      const dx = targetX - object.x;
      const dy = targetY - object.y;
      const distance = Math.hypot(dx, dy);
      const step = this.speed * dt;
      const previousDirection = this.direction;

      if (Math.abs(dx) > Math.abs(dy)) this.direction = dx < 0 ? "left" : "right";
      else if (Math.abs(dy) > 0.1) this.direction = dy < 0 ? "up" : "down";

      if (this.direction !== previousDirection) this._playWalkAnimation();

      if (distance <= step || distance < 0.5) {
        object.x = targetX;
        object.y = targetY;
        this.path.shift();
      } else {
        object.x += (dx / distance) * step;
        object.y += (dy / distance) * step;
      }
    }

    this.moving = this.path.length > 0;

    if (this.moving) {
      if (!this.wasMoving) this._playWalkAnimation();
      this.animator.update(dt);
      this.sprite.setFrame(this.animator.frame);
    } else {
      this.sprite.setFrame(DIRECTIONS[this.direction].idle);
    }

    this.wasMoving = this.moving;
    object.depth = object.y + object.height;
  }
}
