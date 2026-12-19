import { escapeHTML } from "../utils/dom.js";
import { itemName } from "./world/items.js";
import { renderWorldPanel } from "./world/panels.js";

const MENU_ITEMS = [
  ["quests", "⚑", "My Tasks"],
  ["stories", "▤", "My Quests"],
  ["characters", "♙", "Team"],
  ["epics", "◈", "Epics"],
  ["search", "⌕", "Search"],
  ["activity", "◷", "Activity"],
];

function activeContextLabel(selected) {
  if (selected.task) return itemName(selected.task);
  if (selected.story) return itemName(selected.story);
  if (selected.epic) return itemName(selected.epic);
  if (selected.character) return itemName(selected.character);
  return "Free exploration";
}

function renderTopBar(project, zoom) {
  const title = project?.name || project?.slug || "Unknown World";
  return `
    <header class="world-topbar">
      <button class="world-brand" id="back-to-menu" type="button">
        <span>J</span><span>JIRAIGA<small>WORLD GATE</small></span>
      </button>
      <div class="world-location">
        <span class="location-pin">⌖</span>
        <span><small>NOW EXPLORING</small><strong>${escapeHTML(title)}</strong></span>
      </div>
      <div class="world-top-actions">
        <div class="world-zoom" role="group" aria-label="Camera zoom">
          ${[2, 3, 4].map(level => `<button type="button" data-camera-zoom="${level}" aria-pressed="${zoom === level}" aria-label="Set camera zoom to ${level} times">${level}x</button>`).join("")}
        </div>
        <span class="world-presence"><i></i> CONNECTED</span>
        <button id="exit-world" class="exit-world" type="button">EXIT WORLD ↗</button>
      </div>
    </header>`;
}

function renderHud(panel) {
  const buttons = MENU_ITEMS.map(([id, icon, label]) => `
    <button type="button" class="hud-button ${panel === id ? "is-active" : ""}" data-panel="${id}">
      <span>${icon}</span><small>${label}</small>
    </button>`).join("");
  return `<nav class="world-hud" aria-label="World menu">${buttons}</nav>`;
}

function renderPanel(panel, panelContent, message) {
  if (!panel) return "";
  return `
    <aside class="world-panel" id="world-panel">
      <header class="world-panel__header" title="Drag to move panel">
        <div><span class="eyebrow">JIRAIGA / ${escapeHTML(panel.toUpperCase())}</span></div>
        <button id="close-panel" type="button" aria-label="Close panel">×</button>
      </header>
      <div class="world-panel__body">
        ${panelContent}
        <p class="panel-feedback" role="status">${escapeHTML(message)}</p>
      </div>
    </aside>`;
}

export function worldView({
  project,
  panel = "",
  data = {},
  selected = {},
  query = "",
  message = "",
  zoom = 2,
} = {}) {
  const panelContent = panel ? renderWorldPanel(panel, data, selected, query) : "";
  const currentContext = activeContextLabel(selected);

  return `
    <main class="world-screen">
      <canvas id="game" aria-label="Interactive 2D project world"></canvas>
      <div class="world-vignette" aria-hidden="true"></div>
      ${renderTopBar(project, zoom)}
      <div class="world-context">
        <span class="context-mark">✧</span>
        <span><small>ACTIVE CONTEXT</small><strong id="active-context">${escapeHTML(currentContext)}</strong></span>
      </div>
      ${renderHud(panel)}
      ${renderPanel(panel, panelContent, message)}
      <div class="world-help"><span>WASD / ARROWS</span> MOVE <i></i><span>CLICK</span> WALK <i></i><span>ESC</span> CLOSE PANEL</div>
      <div id="world-toast" class="world-toast" role="status" aria-live="polite">${escapeHTML(message)}</div>
    </main>`;
}
