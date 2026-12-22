import test from "node:test";
import assert from "node:assert/strict";
import { EventBus } from "../src/engine/events/EventBus.js";
import { Pathfinder } from "../src/engine/world/Pathfinder.js";
import { TileMap } from "../src/engine/world/TileMap.js";
import { createDemoWorld } from "../src/scenes/demoWorld.js";

test("TileMap validates dimensions and stores tiles by layer", () => {
  assert.throws(() => new TileMap({ width: 0, height: 2 }), TypeError);

  const map = new TileMap({ width: 3, height: 2 });
  map.setTile("ground", 1, 1, "grass");
  map.setTile("custom", 2, 0, "stone");

  assert.equal(map.getTile("ground", 1, 1), "grass");
  assert.equal(map.getTile("custom", 2, 0), "stone");
  assert.equal(map.getTile("ground", 4, 0), null);
  assert.throws(() => map.setTile("ground", 3, 0, "out-of-bounds"), RangeError);
});

test("TileMap tracks blocked tiles and converts world coordinates", () => {
  const map = new TileMap({ width: 3, height: 2, tileWidth: 16, tileHeight: 20 });

  assert.equal(map.isBlocked(3, 0), true);
  assert.equal(map.setBlocked(1, 1), true);
  assert.equal(map.isBlocked(1, 1), true);
  assert.equal(map.setBlocked(1, 1, false), true);
  assert.equal(map.isBlocked(1, 1), false);
  assert.deepEqual(map.worldToTile(31, 41), { col: 1, row: 2 });
  assert.deepEqual(map.tileToWorld(1, 1), { x: 16, y: 20 });
});

test("Pathfinder routes around obstacles and rejects blocked goals", () => {
  const map = new TileMap({ width: 4, height: 3 });
  map.setBlocked(1, 0);
  map.setBlocked(1, 1);
  const pathfinder = new Pathfinder(map);

  assert.deepEqual(pathfinder.findPath({ col: 0, row: 0 }, { col: 2, row: 0 }), [
    { col: 0, row: 1 },
    { col: 0, row: 2 },
    { col: 1, row: 2 },
    { col: 2, row: 2 },
    { col: 2, row: 1 },
    { col: 2, row: 0 },
  ]);
  assert.deepEqual(pathfinder.findPath({ col: 0, row: 0 }, { col: 1, row: 0 }), []);
});

test("diagonal paths cannot cut across blocked corners", () => {
  const map = new TileMap({ width: 2, height: 2 });
  map.setBlocked(1, 0);
  map.setBlocked(0, 1);
  const pathfinder = new Pathfinder(map, { diagonal: true });

  assert.deepEqual(pathfinder.findPath({ col: 0, row: 0 }, { col: 1, row: 1 }), []);
});

test("EventBus unsubscribes listeners and removes empty event entries", () => {
  const bus = new EventBus();
  const received = [];
  const unsubscribe = bus.on("ready", value => received.push(value));

  bus.emit("ready", 1);
  unsubscribe();
  bus.emit("ready", 2);

  assert.deepEqual(received, [1]);
  assert.equal(bus.listeners.has("ready"), false);
});

test("createDemoWorld builds the expanded districts, terrain and obstacle layout", () => {
  const objects = [];
  const scene = {
    tilemap: new TileMap({ width: 56, height: 40 }),
    game: { assets: { get: key => ({ key, naturalWidth: 256, naturalHeight: 256 }) } },
    createObject(name, options) {
      const object = { name, ...options };
      objects.push(object);
      return object;
    },
  };

  const renderer = createDemoWorld(scene);
  const { tilemap } = scene;

  assert.equal(tilemap.width, 56);
  assert.equal(tilemap.height, 40);
  assert.ok(tilemap.getTile("ground", 0, 21).startsWith("path-"));
  assert.match(tilemap.getTile("ground", 8, 5), /^tile-(2[4-9]|3[01])$/);
  assert.ok(tilemap.getTile("ground", 29, 15).startsWith("stone-"));
  assert.equal(tilemap.isBlocked(8, 5), true);
  assert.equal(tilemap.isBlocked(7, 5), false);
  assert.equal(tilemap.isBlocked(25, 4), true);
  assert.equal(tilemap.isBlocked(3, 4), true);
  const crossing = new Pathfinder(tilemap).findPath({ col: 3, row: 21 }, { col: 13, row: 21 });
  assert.ok(crossing.length > 0, "the main road should remain connected across the river bridge");

  const grassVariants = tilemap.layers.get("ground")
    .filter(tile => tile?.startsWith("grass-"));
  assert.ok(grassVariants.length > 100);
  assert.ok(grassVariants.every(tile => /^grass-(0|1|3|4|6|7)$/.test(tile)));
  assert.equal(objects.length, 19);
  assert.equal(renderer.tiles.get("stone-40"), 40);
  assert.equal(renderer.tiles.get("tile-63"), 63);
});
