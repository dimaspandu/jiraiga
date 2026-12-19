import { escapeHTML } from "../../utils/dom.js";
import { belongsToStory, itemName, statusName } from "./items.js";

function renderStatusSelect(item, statuses, attribute) {
  if (!statuses?.length) return `<span class="quest-state">${escapeHTML(statusName(item))}</span>`;
  const options = statuses.map(status => `
    <option value="${escapeHTML(status.id)}" ${String(status.id) === String(item.status) ? "selected" : ""}>
      ${escapeHTML(status.name)}
    </option>`).join("");

  return `
    <label class="work-status">
      <span>Status</span>
      <select ${attribute}="${escapeHTML(item.id)}">
        <option value="">${escapeHTML(statusName(item))}</option>
        ${options}
      </select>
    </label>`;
}

export function renderQuestDetail(story, data, selectedTask) {
  if (!story) return `<div class="panel-empty">Choose a User Story from the list to inspect its quest and objectives.</div>`;

  const tasks = (data.tasks || []).filter(task => belongsToStory(task, story));
  const assignedTo = story.assigned_to_extra_info?.full_name
    || story.assigned_to_extra_info?.username
    || "Unassigned";
  const epicNames = story.epics?.map(epic => epic.subject || epic.name).filter(Boolean).join(", ");
  const epicName = story.epic_extra_info?.name || epicNames || "Not assigned";
  const taskRows = tasks.map(task => `
    <div class="quest-task ${String(selectedTask?.id) === String(task.id) ? "is-active" : ""}">
      <button type="button" class="quest-task__select"
        data-select-kind="tasks" data-select-id="${escapeHTML(task.id)}">
        <strong>${escapeHTML(itemName(task))}</strong>
        <small>${escapeHTML(task.assigned_to_extra_info?.full_name || task.assigned_to_extra_info?.username || "Unassigned")}</small>
      </button>
      ${renderStatusSelect(task, data.taskStatuses, "data-update-task-status")}
    </div>`).join("");
  const selectedTaskDetails = selectedTask ? `
    <section class="objective-detail">
      <span class="panel-kicker">SELECTED OBJECTIVE</span>
      <h4>${escapeHTML(itemName(selectedTask))}</h4>
      <p>${escapeHTML(selectedTask.description || "No description provided.")}</p>
      <small>Assigned to: ${escapeHTML(selectedTask.assigned_to_extra_info?.full_name || selectedTask.assigned_to_extra_info?.username || "Unassigned")}</small>
    </section>` : "";

  return `
    <article class="quest-detail">
      ${renderStatusSelect(story, data.storyStatuses, "data-update-story-status")}
      <h3>${escapeHTML(itemName(story))}</h3>
      <p>${escapeHTML(story.description || "No description provided.")}</p>
      <dl>
        <div><dt>Assigned to</dt><dd>${escapeHTML(assignedTo)}</dd></div>
        <div><dt>Objectives</dt><dd>${tasks.length}</dd></div>
        <div><dt>Priority</dt><dd>${escapeHTML(story.priority_extra_info?.name || "Not set")}</dd></div>
        <div><dt>Epic</dt><dd>${escapeHTML(epicName)}</dd></div>
      </dl>
      <div class="quest-task-list">
        <div class="quest-task-list__heading"><strong>OBJECTIVES</strong><span>${tasks.length} ITEMS</span></div>
        ${taskRows || `<p>No objectives linked to this quest yet.</p>`}
      </div>
      ${selectedTaskDetails}
      <form id="create-objective-form" class="work-create-form">
        <strong>ADD OBJECTIVE</strong>
        <label>Title<input name="subject" required maxlength="255" placeholder="What needs to be done?" /></label>
        <label>Description<textarea name="description" rows="2" placeholder="Optional details"></textarea></label>
        <button type="submit">CREATE OBJECTIVE ↗</button>
      </form>
    </article>`;
}

export function renderCharacterDetail(character) {
  if (!character) return `<div class="panel-empty">Click an assigned character in the world to see their work.</div>`;

  const tasks = character.assignedTasks || [];
  const stories = character.assignedStories || [];
  const epics = character.assignedEpics || [];
  const rows = [
    ...epics.map(item => ({ item, type: "Epic" })),
    ...stories.map(item => ({ item, type: "Quest" })),
    ...tasks.map(item => ({ item, type: "Objective" })),
  ];
  const workRows = rows.map(({ item, type }) => `
    <div class="character-work-row">
      <span><small>${type}</small><strong>${escapeHTML(itemName(item))}</strong></span>
      <small>${escapeHTML(statusName(item))}</small>
    </div>`).join("");

  return `
    <article class="character-detail">
      <div class="character-detail__portrait">♙</div>
      <span class="panel-kicker">GUILD MEMBER / ASSIGNEE</span>
      <h3>${escapeHTML(character.full_name || character.username || `User #${character.id}`)}</h3>
      <p>${escapeHTML(character.username || "Taiga project member")}</p>
      <dl>
        <div><dt>Quests</dt><dd>${stories.length}</dd></div>
        <div><dt>Objectives</dt><dd>${tasks.length}</dd></div>
      </dl>
      <div class="quest-task-list">
        <div class="quest-task-list__heading"><strong>ASSIGNED WORK</strong><span>${rows.length} ITEMS</span></div>
        ${workRows || `<p>No assigned work in this context.</p>`}
      </div>
    </article>`;
}
