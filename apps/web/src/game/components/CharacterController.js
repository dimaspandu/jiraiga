import { Animator } from "../../engine/components/Animator.js";

const LEGACY_ANIMATION_PROFILE = {
  frameDuration: 0.14,
  directions: {
    down: { frames: [0, 1, 2], idleFrame: 1 },
    left: { frames: [3, 4, 5], idleFrame: 4 },
    right: { frames: [6, 7, 8], idleFrame: 7 },
    up: { frames: [9, 10, 11], idleFrame: 10 }
  }
};

export class CharacterController {
  constructor(gameObject, {
    speed = 78,
    sprite,
    tilemap,
    pathfinder,
    animationProfile = LEGACY_ANIMATION_PROFILE
  } = {}) {
    this.gameObject = gameObject;
    this.speed = speed;
    this.sprite = sprite;
    this.tilemap = tilemap;
    this.pathfinder = pathfinder;
    this.animationProfile = animationProfile;
    this.direction = "down";
    this.moving = false;
    this.wasMoving = false;
    this.state = "idle";
    this.path = [];

    this.animator = new Animator({ animations: this._createAnimations() });
    this.sprite.setFrame(this._idleFrame());
  }

  _createAnimations() {
    const animations = {};
    for (const [direction, definition] of Object.entries(this.animationProfile.directions)) {
      animations[`walk-${direction}`] = {
        frames: definition.frames,
        frameDuration: this.animationProfile.frameDuration ?? 0.14,
        loop: true
      };
    }
    if (this.animationProfile.sit) {
      animations.sit = {
        ...this.animationProfile.sit,
        frameDuration: this.animationProfile.sit.frameDuration ?? 0.2,
        loop: this.animationProfile.sit.loop ?? false
      };
    }
    return animations;
  }

  _idleFrame(direction = this.direction) {
    return this.animationProfile.directions[direction].idleFrame;
  }

  sit() {
    if (!this.animationProfile.sit || this.path.length) return false;
    this.state = "sitting";
    this.moving = false;
    this.wasMoving = false;
    this.animator.play("sit");
    this.sprite.setFrame(this.animator.frame);
    return true;
  }

  stand() {
    if (this.state !== "sitting") return false;
    this.state = "idle";
    this.animator.setFrame(this._idleFrame());
    this.sprite.setFrame(this.animator.frame);
    return true;
  }

  getTilePosition() {
    return this.tilemap.worldToTile(
      this.gameObject.x + this.gameObject.width / 2,
      this.gameObject.y + this.gameObject.height - 1
    );
  }

  moveTo(col, row) {
    if (this.state === "sitting") this.stand();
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
      this.state = "walking";
      if (!this.wasMoving) this._playWalkAnimation();
      this.animator.update(dt);
      this.sprite.setFrame(this.animator.frame);
    } else if (this.state === "sitting") {
      this.animator.update(dt);
      this.sprite.setFrame(this.animator.frame);
    } else {
      this.state = "idle";
      this.sprite.setFrame(this._idleFrame());
    }

    this.wasMoving = this.moving;
    object.depth = object.y + object.height;
  }
}
