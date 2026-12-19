import { TilemapRenderer } from "../engine/world/TilemapRenderer.js";

const GRASS_VARIANTS = [3, 4, 6, 7];
const GRASS_VARIANTS_BY_ROLL = [4, 4, 4, 4, 4, 4, 4, 3, 6, 7];

function terrainVariant(col, row, variantCount) {
  let hash = Math.imul(col + 1, 73856093) ^ Math.imul(row + 1, 19349663);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return (hash >>> 0) % variantCount;
}

export function createDemoWorld(scene) {
  const map = scene.tilemap;

  for (let row = 0; row < map.height; row += 1) {
    for (let col = 0; col < map.width; col += 1) {
      const variation = terrainVariant(col, row, 10);
      const grassVariant = GRASS_VARIANTS_BY_ROLL[variation];
      map.setTile("ground", col, row, `grass-${grassVariant}`);
      if ((col * 7 + row * 11) % 37 === 0) map.setTile("detail", col, row, "grass-detail");
    }
  }

  for (let col = 0; col < map.width; col += 1) {
    const row = col < 10 ? 15 : col < 20 ? 14 : 13;
    for (let offset = 0; offset < 3; offset += 1) {
      const dirtVariant = 8 + terrainVariant(col, row + offset, 8);
      map.setTile("ground", col, row + offset, `path-${dirtVariant}`);
    }
  }
  for (let row = 10; row <= 17; row += 1) {
    for (let col = 15; col <= 17; col += 1) {
      const dirtVariant = 8 + terrainVariant(col, row, 8);
      map.setTile("ground", col, row, `path-${dirtVariant}`);
    }
  }

  for (let row = 4; row <= 8; row += 1) {
    for (let col = 4; col <= 9; col += 1) {
      const shore = row === 4 || row === 8 || col === 4 || col === 9;
      map.setTile("ground", col, row, shore ? "shore-33" : "water");
      if (!shore) map.setBlocked(col, row);
    }
  }

  const flowers = [[2, 3], [3, 10], [11, 5], [12, 6], [25, 4], [28, 8], [30, 18], [5, 20], [21, 20], [24, 19], [31, 5]];
  for (const [col, row] of flowers) map.setTile("detail", col, row, "flower");

  const renderer = new TilemapRenderer(map, {
    tileset: scene.game.assets.get("tileset"),
    tileSize: 32,
    columns: 8,
    sourceInset: 2,
  });
  for (const index of GRASS_VARIANTS) renderer.define(`grass-${index}`, index);
  for (let index = 8; index < 16; index += 1) renderer.define(`path-${index}`, index);
  renderer
    .define("grass-detail", 1)
    .define("water", 24)
    .define("shore-33", 33)
    .define("flower", 56);

  createBuilding(scene, "guild-house", 20, 7, 4, 2);
  createTree(scene, 12, 9);
  createTree(scene, 28, 10);
  createTree(scene, 30, 7);
  createTree(scene, 3, 17);
  createTree(scene, 24, 18);
  return renderer;
}

function createBuilding(scene, assetId, col, row, footprintWidth, footprintHeight) {
  const image = scene.game.assets.get(assetId);
  const building = scene.createObject("Guild Hall", {
    x: col * 16 - 8,
    y: row * 16 - 64,
    width: 64,
    height: 80,
    tag: "building",
  });
  building.draw = context => context.drawImage(image, building.x, building.y, building.width, building.height);
  building.depth = building.y + building.height;

  for (let y = row; y < row + footprintHeight; y += 1) {
    for (let x = col; x < col + footprintWidth; x += 1) scene.tilemap.setBlocked(x, y);
  }
}

function createTree(scene, col, row) {
  const image = scene.game.assets.get("tree");
  const tree = scene.createObject("Tree", {
    x: col * 16 - 8,
    y: row * 16 - 40,
    width: 32,
    height: 40,
    tag: "obstacle",
  });
  tree.draw = context => context.drawImage(image, tree.x, tree.y, tree.width, tree.height);
  tree.depth = row * 16;
  scene.tilemap.setBlocked(col, row);
}
