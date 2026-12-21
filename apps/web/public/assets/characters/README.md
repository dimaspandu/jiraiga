# Jiraiga Character Roster

The active roster uses the v02 pixel-art sheets. The player uses `/assets/hero.png`; NPC assignees use `/assets/characters/v02/hero-1.png` through `hero-8.png`.

## Sprite layout

- Sheet size: 140 × 175 pixels.
- Grid: 4 columns × 5 rows.
- Frame size: 35 × 35 pixels.
- Rows 1–4: down, left, right, and up walking cycles (four frames each).
- Row 5: sitting transition/pose frames.
- Anchor: horizontal center, bottom baseline.
- Rendering uses nearest-neighbor sampling.

## Active appearances

| ID | Name | Usage | Asset |
|---|---|---|---|
| `player-hero` | Arga | Player | `/assets/hero.png` |
| `team-01` … `team-08` | Team Member 01 … 08 | Assignee NPCs | `/assets/characters/v02/hero-1.png` … `hero-8.png` |

NPC appearance selection is deterministic from the Taiga assignee ID, so a team member keeps the same appearance when roster order changes.

## Adding an appearance

Add a transparent PNG with the same 140 × 175 sheet dimensions, then register it in `roster.json` with the `office-v02` layout and animation profile.
