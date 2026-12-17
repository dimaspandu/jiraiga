import { Scene } from "../engine/core/Scene.js";
import { Camera2D } from "../engine/rendering/Camera2D.js";
import { TileMap } from "../engine/world/TileMap.js";
import { TilemapRenderer } from "../engine/world/TilemapRenderer.js";
import { Sprite } from "../engine/components/Sprite.js";
import { Pathfinder } from "../engine/world/Pathfinder.js";
import { CharacterController } from "../game/components/CharacterController.js";
import { CharacterCatalog } from "../game/characters/CharacterCatalog.js";

export class DemoScene extends Scene {
  constructor(worldName = "Project World") {
    super(worldName, { background: "#17251f" });
    this.camera = new Camera2D({ zoom: 2.5 });
    this.tilemap = new TileMap({ width: 34, height: 24, tileWidth: 16, tileHeight: 16 });
    this.tilemapRenderer = null;
    this.pathfinder = new Pathfinder(this.tilemap);
    this.player = null;
    this.playerController = null;
    this.assetsReady = false;
    this.characterCatalog = null;
    this.npcObjects = new Map();
    this.pendingNpc = null;
    this.nearbyNpcId = null;
    this.workCharacters = [];

  }

  async init() {
    const assets = this.game.assets;
    await assets.loadImages([
      ["tileset", "/assets/tileset.png"],
      ["tree", "/assets/tree.png"],
      ["guild-house", "/assets/guild-house.png"]
    ]);
    this.characterCatalog = await CharacterCatalog.load(assets);
    this._createWorld();
    this._createProps();
    this._createPlayer();
    this.camera.follow(this.player);
    this.assetsReady = true;
  }

  _createWorld() {
    const map = this.tilemap;
    map.fill("ground", "grass");
    for (let row = 0; row < map.height; row++) {
      for (let col = 0; col < map.width; col++) {
        if ((col * 7 + row * 11) % 37 === 0) map.setTile("detail", col, row, "grass-detail");
      }
    }
    // Winding village road.
    for (let col = 0; col < 34; col++) {
      const row = col < 10 ? 15 : col < 20 ? 14 : 13;
      for (let offset = 0; offset < 3; offset++) map.setTile("ground", col, row + offset, "path");
    }
    for (let row = 10; row <= 17; row++) {
      for (let col = 15; col <= 17; col++) map.setTile("ground", col, row, "path");
    }
    // Small pond and shore.
    for (let row = 4; row <= 8; row++) {
      for (let col = 4; col <= 9; col++) {
        const edge = row === 4 || row === 8 || col === 4 || col === 9;
        map.setTile("ground", col, row, edge ? "shore" : "water");
        if (!edge) map.setBlocked(col, row);
      }
    }
    // Decorative grass patches.
    for (const [col, row] of [[2,3],[3,10],[11,5],[12,6],[25,4],[28,8],[30,18],[5,20],[21,20],[24,19],[31,5]]) {
      map.setTile("detail", col, row, "flower");
    }

    this.tilemapRenderer = new TilemapRenderer(map, {
      tileset: this.game.assets.get("tileset"), tileSize: 32, columns: 8
    });
    this.tilemapRenderer
      .define("grass", 4)
      .define("grass-detail", 1)
      .define("path", 11)
      .define("water", 24)
      .define("flower", 56)
      .define("shore", 33)
      .define("stone", 40)
      .define("bridge", 48);
  }

  _createProps() {
    this._createBuilding("guild-house", 20, 7, 4, 2);
    this._createTree(12, 9);
    this._createTree(28, 10);
    this._createTree(30, 7);
    this._createTree(3, 17);
    this._createTree(24, 18);
  }

  _createBuilding(id, col, row, footprintWidth, footprintHeight) {
    const image = this.game.assets.get("guild-house");
    const object = this.createObject("Guild Hall", { x: col * 16 - 8, y: row * 16 - 64, width: 64, height: 80, tag: "building" });
    object.draw = ctx => ctx.drawImage(image, object.x, object.y, object.width, object.height);
    object.depth = object.y + object.height;
    for (let y = row; y < row + footprintHeight; y++) for (let x = col; x < col + footprintWidth; x++) this.tilemap.setBlocked(x, y);
    return object;
  }

  _createTree(col, row) {
    const image = this.game.assets.get("tree");
    const object = this.createObject("Tree", { x: col * 16 - 8, y: row * 16 - 40, width: 32, height: 40, tag: "obstacle" });
    object.draw = ctx => ctx.drawImage(image, object.x, object.y, object.width, object.height);
    object.depth = row * 16;
    this.tilemap.setBlocked(col, row);
    return object;
  }
  
  _createPlayer() {
    const sprite = this.characterCatalog.createSprite(
      "engineer-green",
      { scale: 1 }
    );

    const player = this.createObject("Engineer", {
      x: 13 * 16,
      y: 15 * 16 - 24,
      width: 16,
      height: 24,
      tag: "player"
    });

    player.draw = ctx => {
      const footX = player.x + player.width / 2;
      const footY = player.y + player.height;

      // Draw a soft shadow beneath the character.
      ctx.save();
      ctx.fillStyle = "rgba(20, 28, 20, 0.28)";
      ctx.beginPath();
      ctx.ellipse(
        footX,
        footY - 1,
        6,
        2.2,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      // Always use the current sprite from the controller.
      const currentSprite = this.playerController?.sprite ?? sprite;
      currentSprite.draw(ctx, footX, footY);
    };

    player.depth = player.y + player.height;

    this.player = player;

    this.playerController = player.addComponent(
      "controller",
      CharacterController,
      {
        speed: 76,
        sprite,
        tilemap: this.tilemap,
        pathfinder: this.pathfinder
      }
    );
  }

  setWorkContext(characters = []) {
    this.workCharacters = Array.isArray(characters) ? characters : [];
    for (const object of this.npcObjects.values()) this.removeObject(object);
    this.npcObjects.clear();
    this.pendingNpc = null;
    this.nearbyNpcId = null;

    const occupied = new Set();
    const palette = this.characterCatalog.list().filter(character => character.id !== "engineer-green");
    const candidates = [];
    for (let row = 2; row < this.tilemap.height - 2; row++) {
      for (let col = 2; col < this.tilemap.width - 2; col++) {
        if (!this.tilemap.isBlocked(col, row) && !(col >= 12 && col <= 14 && row >= 14 && row <= 16)) {
          candidates.push({ col, row });
        }
      }
    }

    this.workCharacters.forEach((character, index) => {
      if (!candidates.length) return;
      const available = candidates.filter(point => !occupied.has(`${point.col},${point.row}`));
      if (!available.length) return;
      const pick = available[Math.floor(Math.random() * available.length)];
      occupied.add(`${pick.col},${pick.row}`);
      const appearance = palette[index % Math.max(1, palette.length)] || this.characterCatalog.list()[0];
      const sprite = this.characterCatalog.createSprite(appearance.id, { scale: 1 });
      sprite.setFrame(1);
      const object = this.createObject(character.full_name || character.username || `Adventurer ${index + 1}`, {
        x: pick.col * 16,
        y: pick.row * 16 - 8,
        width: 16,
        height: 24,
        tag: "npc"
      });
      object.character = character;
      object.draw = ctx => {
        const footX = object.x + object.width / 2;
        const footY = object.y + object.height;
        ctx.save();
        ctx.fillStyle = "rgba(20, 28, 20, 0.25)";
        ctx.beginPath();
        ctx.ellipse(footX, footY - 1, 6, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        sprite.draw(ctx, footX, footY);
        ctx.font = "5px sans-serif";
        const label = String(character.full_name || character.username || "Adventurer");
        const width = Math.min(66, ctx.measureText(label).width + 8);
        ctx.fillStyle = "rgba(34, 52, 39, .88)";
        ctx.fillRect(footX - width / 2, object.y - 10, width, 8);
        ctx.fillStyle = "#fff8e8";
        ctx.textAlign = "center";
        ctx.fillText(label.slice(0, 18), footX, object.y - 4, width - 4);
        ctx.restore();
      };
      object.depth = object.y + object.height;
      this.npcObjects.set(String(character.id), object);
    });
  }

  _interactWithNpc(character) {
    if (!character) return;
    this.nearbyNpcId = String(character.id);
    this.pendingNpc = null;
    this.game.emit("npc:interact", { character });
  }

  _checkNearbyNpc() {
    const px = this.player.x + this.player.width / 2;
    const py = this.player.y + this.player.height;
    let nearest = null;
    let nearestDistance = Infinity;
    for (const object of this.npcObjects.values()) {
      const nx = object.x + object.width / 2;
      const ny = object.y + object.height;
      const distance = Math.hypot(px - nx, py - ny);
      if (distance < nearestDistance) {
        nearest = object;
        nearestDistance = distance;
      }
    }
    if (nearest && nearestDistance <= 25) {
      if (this.nearbyNpcId !== String(nearest.character.id)) this._interactWithNpc(nearest.character);
      return;
    }
    if (nearestDistance > 38) this.nearbyNpcId = null;
  }

  _handleNpcClick(world) {
    const clicked = [...this.npcObjects.values()].find(npc =>
      world.x >= npc.x - 4 && world.x <= npc.x + npc.width + 4 &&
      world.y >= npc.y - 8 && world.y <= npc.y + npc.height
    );
    if (!clicked) return false;
    const playerX = this.player.x + this.player.width / 2;
    const playerY = this.player.y + this.player.height;
    const npcX = clicked.x + clicked.width / 2;
    const npcY = clicked.y + clicked.height;
    const distance = Math.hypot(playerX - npcX, playerY - npcY);
    if (distance <= 25) {
      this._interactWithNpc(clicked.character);
      return true;
    }
    const target = this.tilemap.worldToTile(npcX, npcY);
    const adjacent = [
      { col: target.col, row: target.row + 1 },
      { col: target.col - 1, row: target.row },
      { col: target.col + 1, row: target.row },
      { col: target.col, row: target.row - 1 }
    ].find(point => this.tilemap.isInside(point.col, point.row) && !this.tilemap.isBlocked(point.col, point.row));
    if (adjacent) {
      this.pendingNpc = clicked.character;
      this.playerController.moveTo(adjacent.col, adjacent.row);
    }
    return true;
  }

  update(dt) {
    super.update(dt);
    this._handleInput();
    this._checkNearbyNpc();
    this.game.input.endFrame();
  }

  _handleInput() {
    const input = this.game.input;
    const controller = this.playerController;
    if (!controller) return;
    if (input.wasPressed()) {
      const world = this.camera.screenToWorld(input.pointer.x, input.pointer.y);
      if (this._handleNpcClick(world)) return;
      const tile = this.tilemap.worldToTile(world.x, world.y);
      if (this.tilemap.isInside(tile.col, tile.row) && !this.tilemap.isBlocked(tile.col, tile.row)) controller.moveTo(tile.col, tile.row);
    }
    if (controller.path.length) return;
    const current = controller.getTilePosition();
    let dx = 0; let dy = 0;
    if (input.isDown("ArrowLeft", "KeyA")) dx = -1;
    else if (input.isDown("ArrowRight", "KeyD")) dx = 1;
    else if (input.isDown("ArrowUp", "KeyW")) dy = -1;
    else if (input.isDown("ArrowDown", "KeyS")) dy = 1;
    if (dx || dy) controller.moveTo(current.col + dx, current.row + dy);
  }
  

  resetCamera() { this.camera.reset(this.player); }
}
