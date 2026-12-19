# Jiraiga Character Roster

The roster supports both the original 3-column x 4-row sprites and the newer 4-column x 5-row sprites. Original frames are 16x24 pixels. Hero v2 frames are 32x40 pixels; rows are ordered down, left, right, up, and sitting.

## Available appearances

| ID | Name | Role | Asset |
|---|---|---|---|
| `engineer-green` | Greenhill | General | `/assets/hero.png` |
| `engineer-blue` | Azure | Developer | `/assets/characters/hero-blue.png` |
| `engineer-rust` | Ember | Reviewer | `/assets/characters/hero-rust.png` |
| `engineer-violet` | Iris | Designer | `/assets/characters/hero-violet.png` |
| `engineer-teal` | River | QA | `/assets/characters/hero-teal.png` |
| `engineer-rose` | Bloom | Product | `/assets/characters/hero-rose.png` |
| `engineer-1` | Adventurer 1 | General | `/assets/characters/hero-1.png` |
| `engineer-2` | Adventurer 2 | General | `/assets/characters/hero-2.png` |
| `engineer-3` | Adventurer 3 | General | `/assets/characters/hero-3.png` |
| `engineer-4` | Adventurer 4 | General | `/assets/characters/hero-4.png` |

## Runtime usage

`CharacterCatalog.load(game.assets)` loads the manifest and all referenced images. Use `catalog.list()` to inspect appearances and `catalog.createSprite(id)` to create a compatible `Sprite`. In the demo, press **C** to cycle through the roster.

## Adding an appearance

1. Add a PNG with a transparent background.
2. Choose the matching frame size and grid: legacy sprites use 16x24 frames in a 3x4 grid; hero-v2 sprites use 32x40 frames in a 4x5 grid.
3. Add its metadata entry to `roster.json` and reference the matching sprite layout and animation profile IDs.

Press **Space** to sit or stand when using a character with a sitting animation.

The roster can mix sprite sheets with different frame sizes and animation layouts. Characters that share a sheet format can reuse the same layout and animation profile metadata.
