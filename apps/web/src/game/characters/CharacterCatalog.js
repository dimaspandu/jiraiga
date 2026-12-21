import { Sprite } from "../../engine/components/Sprite.js";

/** Selects a stable team appearance from an assignee identifier. */
export function selectAppearanceForAssignee(assigneeId, appearances = []) {
  if (!appearances.length) return null;
  const value = String(assigneeId ?? "unknown");
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const stableAppearances = [...appearances].sort((left, right) => String(left.id).localeCompare(String(right.id)));
  return stableAppearances[(hash >>> 0) % stableAppearances.length];
}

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
    return this.roster.characters.map(character => ({
      ...character,
      animationProfile: typeof character.animationProfile === "string"
        ? this.roster.animationProfiles?.[character.animationProfile]
        : character.animationProfile
    }));
  }

  get(id) {
    const character = this.characters.get(id);
    if (!character) throw new Error(`Unknown character: ${id}`);
    const animationProfile = typeof character.animationProfile === "string"
      ? this.roster.animationProfiles?.[character.animationProfile]
      : character.animationProfile;
    return { ...character, animationProfile, image: this.assets.get(id) };
  }

  createSprite(id, options = {}) {
    const character = this.get(id);
    const spriteLayout = typeof character.spriteLayout === "string"
      ? this.roster.spriteLayouts?.[character.spriteLayout]
      : character.spriteLayout;
    const layout = spriteLayout ?? this.roster.sharedSpriteLayout;
    return new Sprite({
      image: character.image,
      frameWidth: layout.frameWidth,
      frameHeight: layout.frameHeight,
      anchorX: layout.anchor?.x ?? this.roster.sharedSpriteLayout.anchor.x,
      anchorY: layout.anchor?.y ?? this.roster.sharedSpriteLayout.anchor.y,
      smoothing: false,
      ...options
    });
  }
}
