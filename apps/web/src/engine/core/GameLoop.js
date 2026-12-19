export class GameLoop {
  constructor({ update, fixedUpdate, render, fixedDelta = 1 / 60, maxDelta = 0.1, maxSubSteps = 5 }) {
    Object.assign(this, { update, fixedUpdate, render, fixedDelta, maxDelta, maxSubSteps });
    this.running = false;
    this.paused = false;
    this.lastTime = 0;
    this.accumulator = 0;
    this.frameCount = 0;
    this.elapsed = 0;
    this.frame = this.frame.bind(this);
  }

  start() {
    if (this.running && !this.paused) return;
    this.running = true;
    this.paused = false;
    this.lastTime = 0;
    this.handle = requestAnimationFrame(this.frame);
  }

  pause() {
    if (!this.running || this.paused) return;
    this.paused = true;
    cancelAnimationFrame(this.handle);
  }

  resume() {
    if (!this.running || !this.paused) return;
    this.paused = false;
    this.lastTime = 0;
    this.handle = requestAnimationFrame(this.frame);
  }

  stepOnce() {
    if (!this.running || !this.paused) return;
    this.update(this.fixedDelta);
    this.fixedUpdate(this.fixedDelta);
    this.render(this.fixedDelta);
  }

  stop() {
    this.running = false;
    this.paused = false;
    cancelAnimationFrame(this.handle);
    this.lastTime = 0;
    this.accumulator = 0;
  }

  frame(timestamp) {
    if (!this.running || this.paused) return;

    const now = timestamp / 1000;
    const delta = this.lastTime ? Math.min(now - this.lastTime, this.maxDelta) : 0;
    this.lastTime = now;
    this.accumulator += delta;
    this.update(delta);

    let steps = 0;
    while (this.accumulator >= this.fixedDelta && steps < this.maxSubSteps) {
      this.fixedUpdate(this.fixedDelta);
      this.accumulator -= this.fixedDelta;
      steps += 1;
    }
    if (steps === this.maxSubSteps) this.accumulator = 0;

    this.render(delta);
    this.frameCount += 1;
    this.elapsed += delta;
    if (this.elapsed >= 0.5) {
      this.onFPS?.(Math.round(this.frameCount / this.elapsed));
      this.frameCount = 0;
      this.elapsed = 0;
    }

    this.handle = requestAnimationFrame(this.frame);
  }
}
