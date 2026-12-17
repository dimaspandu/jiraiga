import { Scene } from "../engine/core/Scene.js";
import { Camera2D } from "../engine/rendering/Camera2D.js";
import { TileMap } from "../engine/world/TileMap.js";
import { TilemapRenderer } from "../engine/world/TilemapRenderer.js";
import { Sprite } from "../engine/components/Sprite.js";
import { Pathfinder } from "../engine/world/Pathfinder.js";
import { CharacterController } from "../game/components/CharacterController.js";
import { CharacterCatalog } from "../game/characters/CharacterCatalog.js";

export class DemoScene extends Scene {
  constructor() {
    super("Greenhill Outskirts", { background: "#17251f" });
    this.camera = new Camera2D({ zoom: 2.5 });
    this.tilemap = new TileMap({ width: 34, height: 24, tileWidth: 16, tileHeight: 16 });
    this.tilemapRenderer = null;
    this.pathfinder = new Pathfinder(this.tilemap);
    this.player = null;
    this.playerController = null;
    this.assetsReady = false;
    this.characterCatalog = null;
    this.characterIndex = 0;
    this.characterIds = [];
  }

  async init() {
    const assets = this.game.assets;
    await assets.loadImages([
      ["tileset", "/assets/tileset.png"],
      ["tree", "/assets/tree.png"],
      ["guild-house", "/assets/guild-house.png"]
    ]);
    this.characterCatalog = await CharacterCatalog.load(assets);
    this.characterIds = this.characterCatalog.list().map(character => character.id);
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
      this.characterIds[this.characterIndex],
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

  update(dt) {
    super.update(dt);
    this._handleInput();
    this.game.input.endFrame();
  }

  _handleInput() {
    const input = this.game.input;
    const controller = this.playerController;
    if (!controller) return;
    if (input.wasKeyPressed("KeyC")) this._cycleCharacter();
    if (input.wasPressed()) {
      const world = this.camera.screenToWorld(input.pointer.x, input.pointer.y);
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
  
  _cycleCharacter() {
    if (!this.characterCatalog || !this.playerController) {
      return;
    }

    this.characterIndex =
      (this.characterIndex + 1) % this.characterIds.length;

    const id = this.characterIds[this.characterIndex];

    const nextSprite = this.characterCatalog.createSprite(id, {
      scale: 1
    });

    nextSprite.setFrame(this.playerController.sprite.frame);

    this.playerController.sprite = nextSprite;
    this.playerController.animator.setFrame(nextSprite.frame);
    this.playerController.currentCharacter =
      this.characterCatalog.get(id);
  }

  resetCamera() { this.camera.reset(this.player); }
}
