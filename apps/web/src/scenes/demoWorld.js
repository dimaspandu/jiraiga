import { TilemapRenderer } from "../engine/world/TilemapRenderer.js";

const GRASS_VARIANTS = [0, 1, 3, 4, 6, 7];
const PATH_VARIANTS = [8, 9, 10, 11, 12, 13, 14, 15];
const STONE_VARIANTS = [40, 41, 42, 43, 44, 45, 46, 47];

function terrainVariant(col, row, variants) {
  let hash = Math.imul(col + 1, 73856093) ^ Math.imul(row + 1, 19349663);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return variants[(hash >>> 0) % variants.length];
}

function paintRect(map, layer, x, y, width, height, tileAt) {
  for (let row = y; row < y + height; row += 1) {
    for (let col = x; col < x + width; col += 1) {
      if (!map.isInside(col, row)) continue;
      map.setTile(layer, col, row, typeof tileAt === "function" ? tileAt(col, row) : tileAt);
    }
  }
}

function paintPath(map, x1, y1, x2, y2, width, variants = PATH_VARIANTS) {
  const half = Math.floor(width / 2);
  if (x1 === x2) {
    for (let row = Math.min(y1, y2); row <= Math.max(y1, y2); row += 1) {
      for (let col = x1 - half; col < x1 - half + width; col += 1) {
        if (map.isInside(col, row)) {
          const tileIndex = terrainVariant(col, row, variants);
          map.setTile("ground", col, row, tileIndex >= 40 ? `stone-${tileIndex}` : `path-${tileIndex}`);
        }
      }
    }
    return;
  }
  if (y1 === y2) {
    for (let col = Math.min(x1, x2); col <= Math.max(x1, x2); col += 1) {
      for (let row = y1 - half; row < y1 - half + width; row += 1) {
        if (map.isInside(col, row)) {
          const tileIndex = terrainVariant(col, row, variants);
          map.setTile("ground", col, row, tileIndex >= 40 ? `stone-${tileIndex}` : `path-${tileIndex}`);
        }
      }
    }
  }
}

function addWaterFeature(scene, x, y, width, height, { shore = true } = {}) {
  const map = scene.tilemap;
  for (let row = y; row < y + height; row += 1) {
    for (let col = x; col < x + width; col += 1) {
      if (!map.isInside(col, row)) continue;
      const edge = row === y || row === y + height - 1 || col === x || col === x + width - 1;
      const index = edge && shore ? 32 + ((col + row) % 8) : 24 + ((col * 3 + row) % 8);
      map.setTile("ground", col, row, `tile-${index}`);
      if (!edge || !shore) map.setBlocked(col, row);
    }
  }
}

function addRiver(scene) {
  const map = scene.tilemap;
  const riverLeft = 7;
  const riverRight = 9;
  for (let row = 0; row < map.height; row += 1) {
    for (let col = riverLeft; col <= riverRight; col += 1) {
      const edge = col === riverLeft || col === riverRight;
      map.setTile("ground", col, row, edge ? `tile-${32 + ((row + col) % 8)}` : `tile-${24 + ((row * 3 + col) % 8)}`);
      if (!edge) map.setBlocked(col, row);
    }
  }

  // Two wooden crossings connect both river banks. Bridge tiles are walkable.
  for (const row of [12, 21, 29]) {
    for (let col = riverLeft; col <= riverRight; col += 1) {
      map.setTile("ground", col, row, `tile-${48 + ((col + row) % 8)}`);
      map.setBlocked(col, row, false);
    }
  }
}

function addDecorations(map) {
  const flowerPatches = [
    [3, 5, 2], [4, 26, 3], [14, 4, 1], [16, 32, 2], [22, 8, 3],
    [34, 5, 2], [37, 16, 1], [47, 4, 3], [50, 26, 2], [42, 34, 3],
    [2, 36, 1], [31, 35, 2], [53, 18, 3], [14, 19, 1], [38, 29, 2]
  ];
  for (const [col, row, variant] of flowerPatches) {
    const index = 56 + variant;
    map.setTile("detail", col, row, `tile-${index}`);
    if (map.isInside(col + 1, row)) map.setTile("detail", col + 1, row, `tile-${56 + ((variant + 1) % 8)}`);
  }

  const stoneDetails = [[5, 8], [13, 3], [18, 26], [33, 8], [43, 19], [51, 34], [4, 32], [28, 34]];
  for (const [col, row] of stoneDetails) {
    map.setTile("detail", col, row, `tile-${40 + ((col + row) % 8)}`);
  }

  // Light grass texture accents, intentionally sparse around movement corridors.
  for (let row = 2; row < map.height - 2; row += 1) {
    for (let col = 2; col < map.width - 2; col += 1) {
      const nearMainRoad = Math.abs(row - 21) <= 2 || Math.abs(col - 29) <= 2;
      const nearRiver = col >= 6 && col <= 10;
      if (!nearMainRoad && !nearRiver && (col * 13 + row * 7) % 83 === 0) {
        map.setTile("detail", col, row, `tile-${56 + ((col + row) % 8)}`);
      }
    }
  }
}

export function createDemoWorld(scene) {
  const map = scene.tilemap;

  // Base meadow: deterministic tile variation keeps the world stable between loads.
  for (let row = 0; row < map.height; row += 1) {
    for (let col = 0; col < map.width; col += 1) {
      map.setTile("ground", col, row, `grass-${terrainVariant(col, row, GRASS_VARIANTS)}`);
    }
  }

  // Main paths form a connected loop between office, park, town and residential zones.
  paintPath(map, 0, 21, map.width - 1, 21, 3);
  paintPath(map, 29, 2, 29, map.height - 1, 3);
  paintPath(map, 15, 21, 15, 9, 2);
  paintPath(map, 29, 21, 45, 21, 2);
  paintPath(map, 45, 21, 45, 7, 2);
  paintPath(map, 29, 21, 29, 35, 2);

  // Central office plaza, paved with stone. Keep the central walk lanes open.
  paintRect(map, "ground", 23, 11, 13, 9, (col, row) => `stone-${terrainVariant(col, row, STONE_VARIANTS)}`);
  paintPath(map, 29, 11, 29, 20, 3, STONE_VARIANTS);
  paintPath(map, 23, 15, 35, 15, 3, STONE_VARIANTS);

  // Water features: a long river and two ponds define distinct map regions.
  addRiver(scene);
  addWaterFeature(scene, 39, 4, 8, 7);
  addWaterFeature(scene, 15, 29, 7, 6);

  // A stepping-stone promenade around the central park.
  paintPath(map, 20, 21, 23, 21, 2, STONE_VARIANTS);
  paintPath(map, 35, 21, 39, 21, 2, STONE_VARIANTS);
  paintPath(map, 29, 7, 29, 10, 2, STONE_VARIANTS);

  // Decorative tile definitions are intentionally separate from collision.
  addDecorations(map);

  const renderer = new TilemapRenderer(map, {
    tileset: scene.game.assets.get("tileset"),
    tileSize: 32,
    columns: 8,
    sourceInset: 2,
    drawOrder: ["ground", "detail"]
  });

  for (const index of GRASS_VARIANTS) renderer.define(`grass-${index}`, index);
  for (const index of PATH_VARIANTS) renderer.define(`path-${index}`, index);
  for (const index of STONE_VARIANTS) renderer.define(`stone-${index}`, index);
  for (let index = 0; index < 64; index += 1) renderer.define(`tile-${index}`, index);

  // Landmark and vegetation placement. Tree trunks are the collision anchors.
  createBuilding(scene, "guild-house", 25, 4, 4, 3, "Jiraiga Office");
  createTreeCluster(scene, [
    [3, 4], [4, 10], [3, 29], [5, 35], [12, 4], [13, 29],
    [18, 7], [19, 25], [23, 6], [36, 4], [37, 13], [37, 29],
    [49, 5], [51, 12], [52, 30], [47, 35], [34, 35], [11, 36]
  ]);

  return renderer;
}

function createBuilding(scene, assetId, col, row, footprintWidth, footprintHeight, name) {
  const image = scene.game.assets.get(assetId);
  const building = scene.createObject(name, {
    x: col * 16 - 8,
    y: row * 16 - 64,
    width: 64,
    height: 80,
    tag: "building"
  });
  building.draw = context => context.drawImage(image, building.x, building.y, building.width, building.height);
  building.depth = (row + footprintHeight) * 16;

  for (let y = row; y < row + footprintHeight; y += 1) {
    for (let x = col; x < col + footprintWidth; x += 1) scene.tilemap.setBlocked(x, y);
  }
}

function createTreeCluster(scene, positions) {
  positions.forEach(([col, row]) => createTree(scene, col, row));
}

function createTree(scene, col, row) {
  const image = scene.game.assets.get("tree");
  const tree = scene.createObject("Tree", {
    x: col * 16 - 8,
    y: row * 16 - 40,
    width: 32,
    height: 40,
    tag: "obstacle"
  });
  tree.draw = context => context.drawImage(image, tree.x, tree.y, tree.width, tree.height);
  tree.depth = row * 16;
  scene.tilemap.setBlocked(col, row);
}
