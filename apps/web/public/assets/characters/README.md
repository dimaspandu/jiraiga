# Jiraiga Character Roster

The roster uses one shared 3-column x 4-row sprite layout. Each frame is 16x24 pixels; rows are ordered down, left, right, up. Each row contains three walking frames.

## Available appearances

| ID | Name | Role | Asset |
|---|---|---|---|
| `engineer-green` | Greenhill | General | `/assets/hero.png` |
| `engineer-blue` | Azure | Developer | `/assets/characters/hero-blue.png` |
| `engineer-rust` | Ember | Reviewer | `/assets/characters/hero-rust.png` |
| `engineer-violet` | Iris | Designer | `/assets/characters/hero-violet.png` |
| `engineer-teal` | River | QA | `/assets/characters/hero-teal.png` |
| `engineer-rose` | Bloom | Product | `/assets/characters/hero-rose.png` |

## Runtime usage

`CharacterCatalog.load(game.assets)` loads the manifest and all referenced images. Use `catalog.list()` to inspect appearances and `catalog.createSprite(id)` to create a compatible `Sprite`. In the demo, press **C** to cycle through the roster.

## Adding an appearance

1. Add a PNG with the same 48x96 dimensions and transparent background.
2. Keep each frame 16x24 and preserve the 3x4 direction layout.
3. Add its metadata entry to `roster.json`.
4. No gameplay code changes are required.

The current roster provides outfit palette variants over a shared base animation. It is an extensible starter roster, not a set of distinct body rigs or gender-specific silhouettes yet.
