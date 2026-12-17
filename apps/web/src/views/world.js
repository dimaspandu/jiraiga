import { escapeHTML } from "../utils/dom.js";

const MENU_ITEMS = [
  ["search", "⌕", "Search"], ["epics", "◈", "Epics"], ["stories", "▤", "Stories"],
  ["characters", "♙", "Characters"], ["quests", "⚑", "Quest Log"], ["activity", "◷", "Activity"]
];

function itemName(item) {
  return item.subject || item.name || item.full_name || item.username || `Item #${item.id}`;
}

function renderItems(items, kind, activeId) {
  if (!items.length) return `<div class="panel-empty">No ${kind} found for this world.</div>`;
  return items.map(item => `<button class="data-row ${String(item.id) === String(activeId) ? "is-active" : ""}" type="button" data-select-kind="${kind}" data-select-id="${escapeHTML(item.id)}">
    <span class="data-row__marker">${kind === "epics" ? "◈" : kind === "stories" ? "▤" : "•"}</span>
    <span class="data-row__main"><strong>${escapeHTML(itemName(item))}</strong><small>${escapeHTML(item.status_extra_info?.name || item.status || item.description || "")}</small></span>
    <span class="data-row__arrow">↗</span>
  </button>`).join("");
}

export function worldView({ project, panel = "", data = {}, selected = {}, query = "", message = "" } = {}) {
  const title = project?.name || project?.slug || "Unknown World";
  const activeItem = selected.story || selected.epic || null;
  let panelContent = "";
  if (panel === "epics") panelContent = `<div class="panel-kicker">REGIONS / CHAPTERS</div><h2>Explore Epics</h2><p class="panel-description">Choose a region to focus the world on its related quests.</p>${renderItems(data.epics || [], "epics", selected.epic?.id)}`;
  if (panel === "stories") panelContent = `<div class="panel-kicker">QUEST BOARD</div><h2>User Stories</h2><p class="panel-description">Select a story to inspect its quest details.</p>${renderItems((data.stories || []).filter(story => !selected.epic || story.epic === selected.epic.id || story.epic_extra_info?.id === selected.epic.id), "stories", selected.story?.id)}`;
  if (panel === "search") panelContent = `<div class="panel-kicker">WORLD INDEX</div><h2>Search this world</h2><p class="panel-description">Search the Epics, User Stories, and Tasks already loaded from Taiga.</p><label class="panel-search"><span>⌕</span><input id="world-data-search" type="search" value="${escapeHTML(query)}" placeholder="Search quests, epics, tasks..." /></label><div id="search-results" class="data-list"></div>`;
  if (panel === "characters") panelContent = `<div class="panel-kicker">GUILD ROSTER</div><h2>Characters</h2><p class="panel-description">Team members are resolved from real Taiga assignee data.</p>${renderItems(data.characters || [], "characters", selected.character?.id)}`;
  if (panel === "quests") panelContent = `<div class="panel-kicker">ACTIVE JOURNEY</div><h2>Quest Log</h2><p class="panel-description">Your selected User Story and its related objectives.</p>${selected.story || selected.task ? `<article class="quest-detail"><span class="quest-state">${escapeHTML((selected.task || selected.story).status_extra_info?.name || (selected.task || selected.story).status || "QUEST")}</span><h3>${escapeHTML(itemName(selected.task || selected.story))}</h3><p>${escapeHTML((selected.task || selected.story).description || "No description provided.")}</p><dl><dt>Assigned to</dt><dd>${escapeHTML((selected.task || selected.story).assigned_to_extra_info?.full_name || (selected.task || selected.story).assigned_to_extra_info?.username || "Unassigned")}</dd><dt>Related tasks</dt><dd>${(data.tasks || []).filter(task => task.user_story === selected.story?.id).length}</dd></dl>${selected.story ? `<div class="quest-task-list"><strong>OBJECTIVES</strong>${(data.tasks || []).filter(task => task.user_story === selected.story.id).map(task => `<div class="quest-task"><span>${escapeHTML(itemName(task))}</span><small>${escapeHTML(task.status_extra_info?.name || task.status || "Unknown status")}</small></div>`).join("") || `<p>No tasks linked to this story.</p>`}</div>` : ""}</article>` : `<div class="panel-empty">Select a User Story or Task to make it your active quest.</div>`}`;
  if (panel === "activity") panelContent = `<div class="panel-kicker">WORLD EVENTS</div><h2>Activity</h2><p class="panel-description">Recent project activity from Taiga.</p><div class="panel-empty">The current Jiraiga API exposes a generic Taiga proxy, but no activity feed has been confirmed in this project. No activity is fabricated here.</div>`;
  if (panel && !panelContent) panelContent = `<div class="panel-empty">This panel is not available.</div>`;
  const activeLabel = selected.task ? itemName(selected.task) : selected.story ? itemName(selected.story) : selected.epic ? itemName(selected.epic) : selected.character ? itemName(selected.character) : "Free exploration";
  return `<main class="world-screen">
    <canvas id="game" aria-label="Interactive 2D project world"></canvas>
    <div class="world-vignette" aria-hidden="true"></div>
    <header class="world-topbar"><button class="world-brand" id="back-to-menu" type="button"><span>J</span><span>JIRAIGA<small>WORLD GATE</small></span></button><div class="world-location"><span class="location-pin">⌖</span><span><small>NOW EXPLORING</small><strong>${escapeHTML(title)}</strong></span></div><div class="world-top-actions"><span class="world-presence"><i></i> CONNECTED</span><button id="exit-world" class="exit-world" type="button">EXIT WORLD ↗</button></div></header>
    <div class="world-context"><span class="context-mark">✧</span><span><small>ACTIVE CONTEXT</small><strong id="active-context">${escapeHTML(activeLabel)}</strong></span></div>
    <nav class="world-hud" aria-label="World menu">${MENU_ITEMS.map(([id, icon, label]) => `<button type="button" class="hud-button ${panel === id ? "is-active" : ""}" data-panel="${id}"><span>${icon}</span><small>${label}</small></button>`).join("")}</nav>
    ${panel ? `<aside class="world-panel" id="world-panel"><header class="world-panel__header"><div><span class="eyebrow">JIRAIGA / ${panel.toUpperCase()}</span></div><button id="close-panel" type="button" aria-label="Close panel">×</button></header><div class="world-panel__body">${panelContent}<p class="panel-feedback" role="status">${escapeHTML(message)}</p></div></aside>` : ""}
    <div class="world-help"><span>WASD / ARROWS</span> MOVE <i></i><span>CLICK</span> WALK <i></i><span>ESC</span> CLOSE PANEL</div>
    <div id="world-toast" class="world-toast" role="status" aria-live="polite">${escapeHTML(message)}</div>
  </main>`;
}
