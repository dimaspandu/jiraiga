# Jiraiga Living World Environment Assets

## Runtime atlas

- `tileset.png`: production runtime atlas, 8 columns × 8 rows, 32px source tiles.
- `tileset.json`: atlas manifest, tile index groups, palette, and runtime world dimensions.
- `world-layout.json`: named districts, dimensions, and runtime collision/rendering contract.
- `environment-atlas-source.png`: high-resolution art reference; not loaded by the runtime.
- `hero.png`, `tree.png`, `guild-house.png`: character and landmark sprites retained for compatibility.

## Rendering contract

The game world uses 16 × 16 world units per tile. Atlas sampling uses nearest-neighbor rendering with image smoothing disabled. The current atlas renderer crops the 2px top/left inset from each 32px source cell before drawing it into a 16px world cell.

The map is intentionally built from modular ground and detail layers. Collision remains a separate `TileMap` concern and is never inferred from decorative pixels.

## Tile groups

| Source indices | Group | Usage |
|---|---|---|
| 0–7 | Grass | Meadow base and variants |
| 8–15 | Dirt | Walkways and natural paths |
| 16–23 | Grass transitions | Grass/dirt edge transitions |
| 24–31 | Water | River and pond surfaces |
| 32–39 | Shore | Water edges and banks |
| 40–47 | Stone | Plaza and paved paths |
| 48–55 | Bridge | River crossings |
| 56–63 | Decorations | Flowers, shrubs, and ground accents |

## World layout

The expanded world is 56 × 40 tiles (896 × 640 world units). The world generator is `src/scenes/demoWorld.js`. It builds the meadow, central office plaza, connected paths, river crossings, ponds, and tree clusters deterministically so the map remains stable between sessions.
