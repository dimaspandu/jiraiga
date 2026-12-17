import { Sprite } from "../../engine/components/Sprite.js";

/**
 * Loads and exposes the available character appearances.
 * The catalog keeps roster metadata separate from gameplay behavior.
 */
export class CharacterCatalog {
  constructor({ assets, roster }) {
    this.assets = assets;
    this.roster = roster;
    this.characters = new Map(roster.characters.map(character => [character.id, character]));
  }

  static async load(assets, url = "/assets/characters/roster.json") {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to load character roster: ${response.status}`);
    const roster = await response.json();
    await assets.loadImages(roster.characters.map(character => [character.id, character.image]));
    return new CharacterCatalog({ assets, roster });
  }

  list() {
    return this.roster.characters.map(character => ({ ...character }));
  }

  get(id) {
    const character = this.characters.get(id);
    if (!character) throw new Error(`Unknown character: ${id}`);
    return { ...character, image: this.assets.get(id) };
  }

  createSprite(id, options = {}) {
    const character = this.get(id);
    const layout = this.roster.sharedSpriteLayout;
    return new Sprite({
      image: character.image,
      frameWidth: layout.frameWidth,
      frameHeight: layout.frameHeight,
      anchorX: layout.anchor.x,
      anchorY: layout.anchor.y,
      smoothing: false,
      ...options
    });
  }
}
