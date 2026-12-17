export function worldView() {
  return `<div class="world-page">
    <div class="world-toolbar"><div><div class="eyebrow">GAME EXPERIENCE</div><h1>Greenhill Outskirts</h1><p>Jelajahi prototype world Jiraiga. Integrasi quest dan karakter akan menyusul.</p></div><div class="world-controls"><span id="status">Loading world…</span><span id="fps">— FPS</span><button id="pause" class="button button-secondary" type="button">Pause</button><button id="reset" class="button button-secondary" type="button">Reset view</button></div></div>
    <div class="world-canvas-wrap"><canvas id="game" aria-label="Jiraiga 2D game world"></canvas><div class="location-tag">● GREENHILL · SOUTH GATE</div><div class="help-tip">WASD / Arrow keys to move · Click to walk · C to change character</div></div>
  </div>`;
}
