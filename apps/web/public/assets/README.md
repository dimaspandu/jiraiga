# Greenhill Environment Assets

- `tileset.png`: runtime atlas, 8 columns × 8 rows, 32px source tiles.
- `tileset.json`: index manifest and palette.
- `environment-atlas-source.png`: high-resolution art reference.
- `hero.png`, `tree.png`, `guild-house.png`: existing v0.1.0 sprites retained for compatibility.

## Renderer settings

Use nearest-neighbor sampling (`ctx.imageSmoothingEnabled = false`). The atlas has a 2px semi-transparent inset along the top and left edges of each 32px cell; the renderer crops that inset before drawing tiles into 16×16 world cells. The current grid size remains 16 world units to preserve movement, collision, pathfinding, and interaction behavior.

## Atlas coordinates

For tile index `i`, source coordinates are:

```js
const inset = 2;
const sx = (i % 8) * 32 + inset;
const sy = Math.floor(i / 8) * 32 + inset;
ctx.drawImage(tileset, sx, sy, 30, 30, dx, dy, 16, 16);
```
