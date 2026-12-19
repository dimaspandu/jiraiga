const EDITABLE_SELECTOR = "input, textarea, select, [contenteditable='true']";

export class InputManager {
  constructor(target) {
    this.target = target;
    this.keys = new Set();
    this.pressedKeys = new Set();
    this.pointer = { x: 0, y: 0, down: false, pressed: false, released: false };

    this._down = event => {
      if (event.target?.isContentEditable || event.target?.closest?.(EDITABLE_SELECTOR)) return;
      if (!this.keys.has(event.code)) this.pressedKeys.add(event.code);
      this.keys.add(event.code);
    };
    this._up = event => {
      this.keys.delete(event.code);
    };
    this._blur = () => {
      this.keys.clear();
      this.pressedKeys.clear();
    };
    this._move = event => {
      const rect = target.getBoundingClientRect();
      this.pointer.x = event.clientX - rect.left;
      this.pointer.y = event.clientY - rect.top;
    };
    this._pointerDown = event => {
      this._move(event);
      this.pointer.down = true;
      this.pointer.pressed = true;
      target.setPointerCapture?.(event.pointerId);
    };
    this._pointerUp = event => {
      this._move(event);
      this.pointer.down = false;
      this.pointer.released = true;
    };

    window.addEventListener("keydown", this._down);
    window.addEventListener("keyup", this._up);
    window.addEventListener("blur", this._blur);
    target.addEventListener("pointermove", this._move);
    target.addEventListener("pointerdown", this._pointerDown);
    target.addEventListener("pointerup", this._pointerUp);
  }

  isDown(...codes) {
    return codes.some(code => this.keys.has(code));
  }

  wasPressed() {
    return this.pointer.pressed;
  }

  wasKeyPressed(code) {
    return this.pressedKeys.has(code);
  }

  endFrame() {
    this.pointer.pressed = false;
    this.pointer.released = false;
    this.pressedKeys.clear();
  }

  dispose() {
    window.removeEventListener("keydown", this._down);
    window.removeEventListener("keyup", this._up);
    window.removeEventListener("blur", this._blur);
    this.target.removeEventListener("pointermove", this._move);
    this.target.removeEventListener("pointerdown", this._pointerDown);
    this.target.removeEventListener("pointerup", this._pointerUp);
    this.keys.clear();
    this.pressedKeys.clear();
  }
}
