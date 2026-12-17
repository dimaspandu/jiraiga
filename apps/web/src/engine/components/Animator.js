/**
 * Frame animator for sprite-based components.
 * Animation definitions use absolute frame indices from the sprite atlas.
 */
export class Animator {
  constructor({
    animations = {},
    frameCount = 1,
    frameDuration = 0.16,
    startFrame = 0,
    loop = true
  } = {}) {
    this.animations = new Map(Object.entries(animations));
    this.frameDuration = frameDuration;
    this.frames = Array.from({ length: frameCount }, (_, index) => startFrame + index);
    this.loop = loop;
    this.elapsed = 0;
    this.frameIndex = 0;
    this.frame = this.frames[0] ?? startFrame;
    this.playing = true;
    this.currentAnimation = null;
  }

  update(dt) {
    if (!this.playing || this.frames.length <= 1) return;

    this.elapsed += Math.max(0, dt);
    while (this.elapsed >= this.frameDuration) {
      this.elapsed -= this.frameDuration;
      this.frameIndex += 1;

      if (this.frameIndex >= this.frames.length) {
        if (this.loop) this.frameIndex = 0;
        else {
          this.frameIndex = this.frames.length - 1;
          this.playing = false;
        }
      }

      this.frame = this.frames[this.frameIndex];
    }
  }

  play(animation, options = {}) {
    if (typeof animation === "string") {
      const definition = this.animations.get(animation);
      if (!definition) throw new Error(`Unknown animation: ${animation}`);
      if (this.currentAnimation === animation && this.playing) return;

      this.currentAnimation = animation;
      this.frames = [...definition.frames];
      this.frameDuration = definition.frameDuration ?? this.frameDuration;
      this.loop = definition.loop ?? true;
    } else {
      const {
        startFrame = 0,
        frameCount = this.frames.length,
        loop = true,
        frameDuration = this.frameDuration
      } = animation ?? options;

      this.currentAnimation = null;
      this.frames = Array.from({ length: frameCount }, (_, index) => startFrame + index);
      this.loop = loop;
      this.frameDuration = frameDuration;
    }

    this.frameIndex = 0;
    this.frame = this.frames[0] ?? 0;
    this.elapsed = 0;
    this.playing = true;
  }

  setFrame(frame) {
    this.currentAnimation = null;
    this.frames = [frame];
    this.frameIndex = 0;
    this.frame = frame;
    this.elapsed = 0;
    this.playing = false;
  }

  stop() {
    this.playing = false;
  }
}
