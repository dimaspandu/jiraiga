# Greenhill Environment Assets

- `tileset.png`: runtime atlas, 8 columns × 8 rows, 32px source tiles.
- `tileset.json`: index manifest and palette.
- `environment-atlas-source.png`: high-resolution art reference.
- `hero.png`, `tree.png`, `guild-house.png`: existing v0.1.0 sprites retained for compatibility.

## Renderer settings

Use nearest-neighbor sampling (`ctx.imageSmoothingEnabled = false`). The engine currently draws source tiles at 32×32 into 16×16 world cells. This preserves crisp pixel edges while allowing the camera and character to move smoothly in world space.

## Atlas coordinates

For tile index `i`, source coordinates are:

```js
const sx = (i % 8) * 32;
const sy = Math.floor(i / 8) * 32;
ctx.drawImage(tileset, sx, sy, 32, 32, dx, dy, 16, 16);
```
