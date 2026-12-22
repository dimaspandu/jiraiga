import { Sprite } from "../../engine/components/Sprite.js";

/**
 * Measures transparent padding below each frame so the visible shoe pixels,
 * rather than the sprite-cell edge, meet the world ground baseline.
 */
export function measureFrameBottomOffsets(image, frameWidth, frameHeight) {
  if (typeof document === "undefined" || !image?.naturalWidth || !image?.naturalHeight) return [];
  const columns = Math.floor(image.naturalWidth / frameWidth);
  const rows = Math.floor(image.naturalHeight / frameHeight);
  if (!columns || !rows) return [];

  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return [];

  try {
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const offsets = [];
    for (let frame = 0; frame < columns * rows; frame += 1) {
      const sourceX = (frame % columns) * frameWidth;
      const sourceY = Math.floor(frame / columns) * frameHeight;
      let bottom = -1;
      for (let y = frameHeight - 1; y >= 0 && bottom < 0; y -= 1) {
        for (let x = 0; x < frameWidth; x += 1) {
          const alphaIndex = ((sourceY + y) * canvas.width + sourceX + x) * 4 + 3;
          if (pixels[alphaIndex] > 0) {
            bottom = y;
            break;
          }
        }
      }
      offsets.push(bottom < 0 ? 0 : frameHeight - 1 - bottom);
    }
    return offsets;
  } catch {
    // Keep rendering functional if a browser blocks canvas pixel inspection.
    return [];
  }
}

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
    const frameBottomOffsets = measureFrameBottomOffsets(
      character.image,
      layout.frameWidth,
      layout.frameHeight
    );
    return new Sprite({
      image: character.image,
      frameWidth: layout.frameWidth,
      frameHeight: layout.frameHeight,
      frameBottomOffsets,
      anchorX: layout.anchor?.x ?? this.roster.sharedSpriteLayout.anchor.x,
      anchorY: layout.anchor?.y ?? this.roster.sharedSpriteLayout.anchor.y,
      smoothing: false,
      ...options
    });
  }
}
