import { escapeHTML } from "../utils/dom.js";

const MENU_ITEMS = [
  ["quests", "⚑", "My Tasks"], ["stories", "▤", "My Quests"],
  ["characters", "♙", "Team"], ["epics", "◈", "Epics"], ["search", "⌕", "Search"], ["activity", "◷", "Activity"]
];

function itemName(item) {
  return item?.subject || item?.name || item?.full_name || item?.username || `Item #${item?.id ?? "?"}`;
}

function statusName(item) {
  return item?.status_extra_info?.name || item?.status_name || (typeof item?.status === "string" ? item.status : "Unknown status");
}

function belongsToStory(task, story) {
  if (!story) return true;
  const storyId = String(story.id);
  return [task?.user_story, task?.user_story_id, task?.user_story_extra_info?.id]
    .some(value => value !== null && value !== undefined && String(typeof value === "object" ? value.id : value) === storyId);
}

function renderItems(items, kind, activeId, emptyMessage = `No ${kind} found for this world.`) {
  if (!items.length) return `<div class="panel-empty">${escapeHTML(emptyMessage)}</div>`;
  return items.map(item => `<button class="data-row ${String(item.id) === String(activeId) ? "is-active" : ""}" type="button" data-select-kind="${kind}" data-select-id="${escapeHTML(item.id)}">
    <span class="data-row__marker">${kind === "epics" ? "◈" : kind === "stories" ? "▤" : "•"}</span>
    <span class="data-row__main"><strong>${escapeHTML(itemName(item))}</strong><small>${escapeHTML(statusName(item))}</small></span>
    <span class="data-row__arrow">↗</span>
  </button>`).join("");
}


function renderMyTasks(tasks, selectedTask) {
  if (!tasks.length) return `<div class="panel-empty">You have no tasks assigned in this World.</div>`;
  return tasks.map(task => {
    const story = task.user_story_extra_info?.subject || (task.user_story ? `User Story #${task.user_story}` : "No linked User Story");
    return `<button class="data-row ${String(task.id) === String(selectedTask?.id) ? "is-active" : ""}" type="button" data-select-kind="tasks" data-select-id="${escapeHTML(task.id)}">
      <span class="data-row__marker">•</span>
      <span class="data-row__main"><strong>${escapeHTML(itemName(task))}</strong><small>${escapeHTML(story)} · ${escapeHTML(statusName(task))}</small></span>
      <span class="data-row__arrow">↗</span>
    </button>`;
  }).join("");
}
function renderStatusSelect(item, statuses, attribute) {
  if (!statuses?.length) return `<span class="quest-state">${escapeHTML(statusName(item))}</span>`;
  return `<label class="work-status"><span>Status</span><select ${attribute}="${escapeHTML(item.id)}"><option value="">${escapeHTML(statusName(item))}</option>${statuses.map(status => `<option value="${escapeHTML(status.id)}" ${String(status.id) === String(item.status) ? "selected" : ""}>${escapeHTML(status.name)}</option>`).join("")}</select></label>`;
}

function renderQuestDetail(story, data, selectedTask) {
  if (!story) return `<div class="panel-empty">Choose a User Story from the list to inspect its quest and objectives.</div>`;
  const tasks = (data.tasks || []).filter(task => belongsToStory(task, story));
  return `<article class="quest-detail">
    ${renderStatusSelect(story, data.storyStatuses, "data-update-story-status")}
    <h3>${escapeHTML(itemName(story))}</h3>
    <p>${escapeHTML(story.description || "No description provided.")}</p>
    <dl><div><dt>Assigned to</dt><dd>${escapeHTML(story.assigned_to_extra_info?.full_name || story.assigned_to_extra_info?.username || "Unassigned")}</dd></div><div><dt>Objectives</dt><dd>${tasks.length}</dd></div><div><dt>Priority</dt><dd>${escapeHTML(story.priority_extra_info?.name || "Not set")}</dd></div><div><dt>Epic</dt><dd>${escapeHTML(story.epic_extra_info?.name || story.epics?.map(epic => epic.subject || epic.name).filter(Boolean).join(", ") || "Not assigned")}</dd></div></dl>
    <div class="quest-task-list"><div class="quest-task-list__heading"><strong>OBJECTIVES</strong><span>${tasks.length} ITEMS</span></div>
      ${tasks.map(task => `<div class="quest-task ${String(selectedTask?.id) === String(task.id) ? "is-active" : ""}"><button type="button" class="quest-task__select" data-select-kind="tasks" data-select-id="${escapeHTML(task.id)}"><strong>${escapeHTML(itemName(task))}</strong><small>${escapeHTML(task.assigned_to_extra_info?.full_name || task.assigned_to_extra_info?.username || "Unassigned")}</small></button>${renderStatusSelect(task, data.taskStatuses, "data-update-task-status")}</div>`).join("") || `<p>No objectives linked to this quest yet.</p>`}
    </div>
    ${selectedTask ? `<section class="objective-detail"><span class="panel-kicker">SELECTED OBJECTIVE</span><h4>${escapeHTML(itemName(selectedTask))}</h4><p>${escapeHTML(selectedTask.description || "No description provided.")}</p><small>Assigned to: ${escapeHTML(selectedTask.assigned_to_extra_info?.full_name || selectedTask.assigned_to_extra_info?.username || "Unassigned")}</small></section>` : ""}
    <form id="create-objective-form" class="work-create-form"><strong>ADD OBJECTIVE</strong><label>Title<input name="subject" required maxlength="255" placeholder="What needs to be done?" /></label><label>Description<textarea name="description" rows="2" placeholder="Optional details"></textarea></label><button type="submit">CREATE OBJECTIVE ↗</button></form>
  </article>`;
}

function renderCharacterDetail(character) {
  if (!character) return `<div class="panel-empty">Click an assigned character in the world to see their work.</div>`;
  const tasks = character.assignedTasks || [];
  const stories = character.assignedStories || [];
  const epics = character.assignedEpics || [];
  const rows = [
    ...epics.map(item => ({ item, type: "Epic" })),
    ...stories.map(item => ({ item, type: "Quest" })),
    ...tasks.map(item => ({ item, type: "Objective" }))
  ];
  return `<article class="character-detail">
    <div class="character-detail__portrait">♙</div>
    <span class="panel-kicker">GUILD MEMBER / ASSIGNEE</span>
    <h3>${escapeHTML(character.full_name || character.username || `User #${character.id}`)}</h3>
    <p>${escapeHTML(character.username || "Taiga project member")}</p>
    <dl><div><dt>Quests</dt><dd>${stories.length}</dd></div><div><dt>Objectives</dt><dd>${tasks.length}</dd></div></dl>
    <div class="quest-task-list"><div class="quest-task-list__heading"><strong>ASSIGNED WORK</strong><span>${rows.length} ITEMS</span></div>
      ${rows.map(({ item, type }) => `<div class="character-work-row"><span><small>${type}</small><strong>${escapeHTML(itemName(item))}</strong></span><small>${escapeHTML(statusName(item))}</small></div>`).join("") || `<p>No assigned work in this context.</p>`}
    </div>
  </article>`;
}

export function worldView({ project, panel = "", data = {}, selected = {}, query = "", message = "" } = {}) {
  const title = project?.name || project?.slug || "Unknown World";
  let panelContent = "";
  if (panel === "epics") panelContent = `<div class="panel-kicker">OPTIONAL WORLD CONTEXT</div><h2>Explore Epics</h2><p class="panel-description">Epics are loaded only when you open this panel. Your personal task list does not depend on them.</p>${renderItems(data.epics || [], "epics", selected.epic?.id)}`;
  if (panel === "stories") {
    const scopedStories = data.stories || [];
    const inEpic = Boolean(selected.epic);
    const heading = inEpic ? `Stories in ${itemName(selected.epic)}` : "User Stories I work on";
    const description = inEpic
      ? "Only User Stories linked to this Epic are requested from Taiga."
      : "Stories are derived from your assigned Tasks. No project-wide User Story collection is downloaded.";
    const emptyMessage = inEpic
      ? "This Epic has no linked User Stories, or Taiga returned no matching records."
      : "No User Stories found in your assigned Tasks yet.";
    panelContent = `<div class="panel-kicker">${inEpic ? "EPIC CONTENTS" : "MY QUESTS"}</div><h2>${escapeHTML(heading)}</h2><p class="panel-description">${escapeHTML(description)}</p>${renderItems(scopedStories, "stories", selected.story?.id, emptyMessage)}`;
  }
  if (panel === "search") panelContent = `<div class="panel-kicker">PERSONAL WORK INDEX</div><h2>Find my tasks</h2><p class="panel-description">Search only within Tasks assigned to your Taiga account.</p><label class="panel-search"><span>⌕</span><input id="world-data-search" type="search" value="${escapeHTML(query)}" placeholder="Search my tasks or User Stories..." /></label><div id="search-results" class="data-list"></div>`;
  if (panel === "characters") panelContent = `<div class="panel-kicker">QUEST PARTY</div><h2>Team on this Quest</h2><p class="panel-description">Choose one of your Tasks first. Jiraiga will then show the other assignees working on the same User Story.</p>${selected.story ? renderItems(data.characters || [], "characters", selected.character?.id) : `<div class="panel-empty">Select one of your Tasks to discover its teammates.</div>`}`;
  if (panel === "character") panelContent = `<div class="panel-kicker">CHARACTER PROFILE</div><h2>Quest Party Member</h2>${renderCharacterDetail(selected.character)}`;
  if (panel === "quests") panelContent = `<div class="panel-kicker">PERSONAL QUEST LOG</div><h2>My Tasks</h2><p class="panel-description">Tasks assigned to ${escapeHTML(data.currentUser?.full_name || data.currentUser?.username || "you")}. Select a task to see its User Story and teammates.</p><div class="quest-log-list">${renderMyTasks(data.myTasks || [], selected.task)}</div>${selected.story ? renderQuestDetail(selected.story, data, selected.task) : `<div class="panel-hint">Your User Story and its team are loaded only when you select one of your Tasks.</div>`}`;
  if (panel === "activity") panelContent = `<div class="panel-kicker">WORLD EVENTS</div><h2>Activity</h2><p class="panel-description">Recent project activity from Taiga.</p><div class="panel-empty">An activity endpoint has not yet been confirmed for this Taiga instance. No activity is fabricated here.</div>`;
  if (panel && !panelContent) panelContent = `<div class="panel-empty">This panel is not available.</div>`;
  const activeLabel = selected.task ? itemName(selected.task) : selected.story ? itemName(selected.story) : selected.epic ? itemName(selected.epic) : selected.character ? itemName(selected.character) : "Free exploration";
  return `<main class="world-screen">
    <canvas id="game" aria-label="Interactive 2D project world"></canvas>
    <div class="world-vignette" aria-hidden="true"></div>
    <header class="world-topbar"><button class="world-brand" id="back-to-menu" type="button"><span>J</span><span>JIRAIGA<small>WORLD GATE</small></span></button><div class="world-location"><span class="location-pin">⌖</span><span><small>NOW EXPLORING</small><strong>${escapeHTML(title)}</strong></span></div><div class="world-top-actions"><span class="world-presence"><i></i> CONNECTED</span><button id="exit-world" class="exit-world" type="button">EXIT WORLD ↗</button></div></header>
    <div class="world-context"><span class="context-mark">✧</span><span><small>ACTIVE CONTEXT</small><strong id="active-context">${escapeHTML(activeLabel)}</strong></span></div>
    <nav class="world-hud" aria-label="World menu">${MENU_ITEMS.map(([id, icon, label]) => `<button type="button" class="hud-button ${panel === id ? "is-active" : ""}" data-panel="${id}"><span>${icon}</span><small>${label}</small></button>`).join("")}</nav>
    ${panel ? `<aside class="world-panel" id="world-panel"><header class="world-panel__header" title="Drag to move panel"><div><span class="eyebrow">JIRAIGA / ${panel.toUpperCase()}</span></div><button id="close-panel" type="button" aria-label="Close panel">×</button></header><div class="world-panel__body">${panelContent}<p class="panel-feedback" role="status">${escapeHTML(message)}</p></div></aside>` : ""}
    <div class="world-help"><span>WASD / ARROWS</span> MOVE <i></i><span>CLICK</span> WALK <i></i><span>ESC</span> CLOSE PANEL</div>
    <div id="world-toast" class="world-toast" role="status" aria-live="polite">${escapeHTML(message)}</div>
  </main>`;
}
