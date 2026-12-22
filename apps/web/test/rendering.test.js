import test from "node:test";
import assert from "node:assert/strict";
import { Camera2D } from "../src/engine/rendering/Camera2D.js";
import { Sprite } from "../src/engine/components/Sprite.js";
import { Renderer2D } from "../src/engine/rendering/Renderer2D.js";
import { TileMap } from "../src/engine/world/TileMap.js";
import { TilemapRenderer } from "../src/engine/world/TilemapRenderer.js";

class MockContext2D {
  constructor() {
    this.transform = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
    this.stack = [];
    this.drawCalls = [];
    this.imageSmoothingEnabled = true;
  }

  setTransform(a, b, c, d, e, f) {
    this.transform = { a, b, c, d, e, f };
  }

  getTransform() {
    return { ...this.transform };
  }

  save() {
    this.stack.push({
      transform: { ...this.transform },
      imageSmoothingEnabled: this.imageSmoothingEnabled,
    });
  }

  restore() {
    const state = this.stack.pop();
    this.transform = state.transform;
    this.imageSmoothingEnabled = state.imageSmoothingEnabled;
  }

  translate(x, y) {
    this.transform.e += this.transform.a * x;
    this.transform.f += this.transform.d * y;
  }

  scale(x, y) {
    this.transform.a *= x;
    this.transform.d *= y;
  }

  fillRect() {}

  drawImage(...args) {
    this.drawCalls.push({ args, transform: this.getTransform() });
  }
}

function createCanvas(width, height) {
  const context = new MockContext2D();
  return {
    width: 0,
    height: 0,
    context,
    getBoundingClientRect: () => ({ width, height }),
    getContext: () => context,
  };
}

test("Camera2D uses integer zoom presets and preserves the configured default", () => {
  const camera = new Camera2D({ zoom: 2.5 });

  assert.equal(camera.zoom, 3);
  assert.equal(camera.setZoom(4), 4);
  assert.equal(camera.setZoom(8), 4);
  camera.reset();
  assert.equal(camera.zoom, 3);
});

test("Camera2D follow smoothing is independent of render frame rate", () => {
  const target = { x: 90, y: 30, width: 10, height: 10 };
  const atThirtyFps = new Camera2D();
  const atSixtyFps = new Camera2D();
  atThirtyFps.follow(target);
  atSixtyFps.follow(target);

  for (let frame = 0; frame < 30; frame += 1) atThirtyFps.update(1 / 30);
  for (let frame = 0; frame < 60; frame += 1) atSixtyFps.update(1 / 60);

  assert.ok(Math.abs(atThirtyFps.x - atSixtyFps.x) < 1e-9);
  assert.ok(Math.abs(atThirtyFps.y - atSixtyFps.y) < 1e-9);
});

test("Renderer2D uses the device pixel ratio and snaps sprite positions to backing pixels", () => {
  const previousDevicePixelRatio = globalThis.devicePixelRatio;
  globalThis.devicePixelRatio = 2;

  try {
    const canvas = createCanvas(101, 61);
    const renderer = new Renderer2D(canvas);
    const camera = new Camera2D({ x: 11.3, y: 9.4, zoom: 3 });
    const positions = [];
    const object = {
      x: 7.37,
      y: 12.61,
      width: 16,
      height: 24,
      visible: true,
      active: true,
      draw() {
        const transform = canvas.context.getTransform();
        positions.push({
          x: transform.e + transform.a * object.x,
          y: transform.f + transform.d * object.y,
        });
      },
    };

    renderer.render({
      camera,
      background: "#000",
      objects: new Map([["sprite", object]]),
      game: { assets: {} },
    });

    assert.equal(canvas.width, 202);
    assert.equal(canvas.height, 122);
    assert.equal(canvas.context.imageSmoothingEnabled, false);
    assert.equal(positions.length, 1);
    assert.ok(Number.isInteger(positions[0].x));
    assert.ok(Number.isInteger(positions[0].y));
  } finally {
    if (previousDevicePixelRatio === undefined) delete globalThis.devicePixelRatio;
    else globalThis.devicePixelRatio = previousDevicePixelRatio;
  }
});

test("TilemapRenderer snaps adjacent tile boundaries to physical pixels", () => {
  const map = new TileMap({ width: 2, height: 1 });
  map.setTile("ground", 0, 0, "grass");
  map.setTile("ground", 1, 0, "grass");
  const context = new MockContext2D();
  context.setTransform(3.5, 0, 0, 3.5, -0.3, 0.2);
  const renderer = new TilemapRenderer(map, {
    tileset: { naturalWidth: 32, naturalHeight: 32 },
    tileSize: 32,
    columns: 1,
    sourceInset: 2,
  }).define("grass", 0);

  renderer.draw(context);

  assert.equal(context.drawCalls.length, 2);
  const [first, second] = context.drawCalls;
  assert.deepEqual(first.args.slice(1, 5), [2, 2, 30, 30]);
  const firstRight = first.transform.e + first.transform.a * (first.args[5] + first.args[7]);
  const secondLeft = second.transform.e + second.transform.a * second.args[5];
  assert.equal(firstRight, secondLeft);
  assert.ok(Number.isInteger(firstRight));
});

test("Sprite extracts the final frame from the verified 3 by 4 sheet without stretching", () => {
  const context = new MockContext2D();
  const image = {
    complete: true,
    naturalWidth: 48,
    naturalHeight: 96,
  };
  const sprite = new Sprite({ image, frameWidth: 16, frameHeight: 24, frame: 11 });

  sprite.draw(context, 8, 24);

  assert.equal(context.drawCalls.length, 1);
  const [, sourceX, sourceY, sourceWidth, sourceHeight, , , destinationWidth, destinationHeight] = context.drawCalls[0].args;
  assert.deepEqual([sourceX, sourceY, sourceWidth, sourceHeight], [32, 72, 16, 24]);
  assert.deepEqual([destinationWidth, destinationHeight], [16, 24]);
  assert.equal(context.imageSmoothingEnabled, true);
});

test("Sprite aligns each frame's visible bottom edge to the ground baseline", () => {
  const context = new MockContext2D();
  const sprite = new Sprite({
    image: { complete: true, naturalWidth: 70, naturalHeight: 35 },
    frameWidth: 35,
    frameHeight: 35,
    frameBottomOffsets: [2, 0],
    anchorX: 0.5,
    anchorY: 1,
    scale: 2,
  });

  sprite.setFrame(0);
  sprite.draw(context, 50, 100);
  assert.equal(context.drawCalls[0].args[6], 34); // 100 - 70 + (2 * 2)

  sprite.setFrame(1);
  sprite.draw(context, 50, 100);
  assert.equal(context.drawCalls[1].args[6], 30); // 100 - 70
});
