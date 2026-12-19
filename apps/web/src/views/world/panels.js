import { escapeHTML } from "../../utils/dom.js";
import { renderCharacterDetail, renderQuestDetail } from "./details.js";
import { itemName, renderItems, renderMyTasks } from "./items.js";

function renderEpicsPanel(data, selected) {
  return `
    <div class="panel-kicker">OPTIONAL WORLD CONTEXT</div>
    <h2>Explore Epics</h2>
    <p class="panel-description">Epics are loaded only when you open this panel. Your personal task list does not depend on them.</p>
    ${renderItems(data.epics || [], "epics", selected.epic?.id)}`;
}

function renderStoriesPanel(data, selected) {
  const inEpic = Boolean(selected.epic);
  const heading = inEpic ? `Stories in ${itemName(selected.epic)}` : "User Stories I work on";
  const description = inEpic
    ? "Only User Stories linked to this Epic are requested from Taiga."
    : "Stories are derived from your assigned Tasks. No project-wide User Story collection is downloaded.";
  const emptyMessage = inEpic
    ? "This Epic has no linked User Stories, or Taiga returned no matching records."
    : "No User Stories found in your assigned Tasks yet.";

  return `
    <div class="panel-kicker">${inEpic ? "EPIC CONTENTS" : "MY QUESTS"}</div>
    <h2>${escapeHTML(heading)}</h2>
    <p class="panel-description">${escapeHTML(description)}</p>
    ${renderItems(data.stories || [], "stories", selected.story?.id, emptyMessage)}`;
}

function renderSearchPanel(query) {
  return `
    <div class="panel-kicker">PERSONAL WORK INDEX</div>
    <h2>Find my tasks</h2>
    <p class="panel-description">Search only within Tasks assigned to your Taiga account.</p>
    <label class="panel-search">
      <span>⌕</span>
      <input id="world-data-search" type="search" value="${escapeHTML(query)}" placeholder="Search my tasks or User Stories..." />
    </label>
    <div id="search-results" class="data-list"></div>`;
}

function renderTeamPanel(data, selected) {
  const content = selected.story
    ? renderItems(data.characters || [], "characters", selected.character?.id)
    : `<div class="panel-empty">Select one of your Tasks to discover its teammates.</div>`;

  return `
    <div class="panel-kicker">QUEST PARTY</div>
    <h2>Team on this Quest</h2>
    <p class="panel-description">Choose one of your Tasks first. Jiraiga will then show the other assignees working on the same User Story.</p>
    ${content}`;
}

function renderWorkPanel(data, selected) {
  const details = selected.story
    ? renderQuestDetail(selected.story, data, selected.task)
    : `<div class="panel-hint">Your User Story and its team are loaded only when you select one of your Tasks.</div>`;

  return `
    <div class="panel-kicker">PERSONAL QUEST LOG</div>
    <h2>My Tasks</h2>
    <p class="panel-description">Tasks assigned to ${escapeHTML(data.currentUser?.full_name || data.currentUser?.username || "you")}. Select a task to see its User Story and teammates.</p>
    <div class="quest-log-list">${renderMyTasks(data.myTasks || [], selected.task)}</div>
    ${details}`;
}

function renderActivityPanel() {
  return `
    <div class="panel-kicker">WORLD EVENTS</div>
    <h2>Activity</h2>
    <p class="panel-description">Recent project activity from Taiga.</p>
    <div class="panel-empty">An activity endpoint has not yet been confirmed for this Taiga instance. No activity is fabricated here.</div>`;
}

export function renderWorldPanel(panel, data, selected, query) {
  const panelRenderers = {
    epics: () => renderEpicsPanel(data, selected),
    stories: () => renderStoriesPanel(data, selected),
    search: () => renderSearchPanel(query),
    characters: () => renderTeamPanel(data, selected),
    character: () => `
      <div class="panel-kicker">CHARACTER PROFILE</div>
      <h2>Quest Party Member</h2>
      ${renderCharacterDetail(selected.character)}`,
    quests: () => renderWorkPanel(data, selected),
    activity: renderActivityPanel,
  };

  return panelRenderers[panel]?.() || `<div class="panel-empty">This panel is not available.</div>`;
}
