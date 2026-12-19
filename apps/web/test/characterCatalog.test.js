import test from "node:test";
import assert from "node:assert/strict";
import { CharacterCatalog } from "../src/game/characters/CharacterCatalog.js";
import { CharacterController } from "../src/game/components/CharacterController.js";

const roster = {
  sharedSpriteLayout: {
    frameWidth: 16,
    frameHeight: 24,
    anchor: { x: 0.5, y: 1 }
  },
  spriteLayouts: {
    modern: { frameWidth: 32, frameHeight: 40, anchor: { x: 0.5, y: 1 } }
  },
  animationProfiles: {
    modern: {
      frameDuration: 0.14,
      directions: {
        down: { frames: [0, 1, 2, 3], idleFrame: 1 },
        left: { frames: [4, 5, 6, 7], idleFrame: 5 },
        right: { frames: [8, 9, 10, 11], idleFrame: 9 },
        up: { frames: [12, 13, 14, 15], idleFrame: 13 }
      },
      sit: { frames: [16, 17, 18, 19], loop: false }
    }
  },
  characters: [
    { id: "legacy", image: "/legacy.png" },
    { id: "modern", image: "/modern.png", spriteLayout: "modern", animationProfile: "modern" }
  ]
};

test("CharacterCatalog preserves the legacy layout and resolves modern character metadata", () => {
  const assets = { get: id => ({ id }) };
  const catalog = new CharacterCatalog({ assets, roster });

  const legacy = catalog.createSprite("legacy");
  const modern = catalog.createSprite("modern");

  assert.deepEqual([legacy.frameWidth, legacy.frameHeight], [16, 24]);
  assert.deepEqual([modern.frameWidth, modern.frameHeight], [32, 40]);
  assert.deepEqual(catalog.get("modern").animationProfile.directions.up.frames, [12, 13, 14, 15]);
  assert.equal(catalog.list().find(character => character.id === "modern").animationProfile.sit.loop, false);
});

test("CharacterController plays sitting animation and returns to the facing idle frame", () => {
  const profile = roster.animationProfiles.modern;
  const sprite = { frame: null, setFrame(frame) { this.frame = frame; } };
  const gameObject = { x: 0, y: 0, width: 16, height: 24 };
  const tilemap = { worldToTile: () => ({ col: 0, row: 0 }), tileWidth: 16, tileHeight: 16 };
  const controller = new CharacterController(gameObject, {
    sprite,
    tilemap,
    pathfinder: { findPath: () => [] },
    animationProfile: profile
  });

  assert.equal(sprite.frame, 1);
  assert.equal(controller.sit(), true);
  assert.equal(controller.state, "sitting");
  assert.equal(sprite.frame, 16);
  controller.update(0.21);
  assert.equal(sprite.frame, 17);
  assert.equal(controller.stand(), true);
  assert.equal(controller.state, "idle");
  assert.equal(sprite.frame, 1);
});

test("Legacy character controllers safely ignore unsupported sitting", () => {
  const sprite = { frame: null, setFrame(frame) { this.frame = frame; } };
  const controller = new CharacterController({ x: 0, y: 0, width: 16, height: 24 }, {
    sprite,
    tilemap: { worldToTile: () => ({ col: 0, row: 0 }) },
    pathfinder: { findPath: () => [] }
  });

  assert.equal(controller.sit(), false);
  assert.equal(controller.state, "idle");
});
