import { escapeHTML } from "../../utils/dom.js";

export function itemName(item) {
  return item?.subject || item?.name || item?.full_name || item?.username || `Item #${item?.id ?? "?"}`;
}

export function statusName(item) {
  return item?.status_extra_info?.name
    || item?.status_name
    || (typeof item?.status === "string" ? item.status : "Unknown status");
}

export function belongsToStory(task, story) {
  if (!story) return true;
  const storyId = String(story.id);
  return [task?.user_story, task?.user_story_id, task?.user_story_extra_info?.id]
    .some(value => value !== null
      && value !== undefined
      && String(typeof value === "object" ? value.id : value) === storyId);
}

export function renderItems(items, kind, activeId, emptyMessage = `No ${kind} found for this world.`) {
  if (!items.length) return `<div class="panel-empty">${escapeHTML(emptyMessage)}</div>`;
  const markers = { epics: "◈", stories: "▤", characters: "♙" };

  return items.map(item => `
    <button class="data-row ${String(item.id) === String(activeId) ? "is-active" : ""}"
      type="button"
      data-select-kind="${escapeHTML(kind)}"
      data-select-id="${escapeHTML(item.id)}">
      <span class="data-row__marker">${markers[kind] || "•"}</span>
      <span class="data-row__main">
        <strong>${escapeHTML(itemName(item))}</strong>
        <small>${escapeHTML(statusName(item))}</small>
      </span>
      <span class="data-row__arrow">↗</span>
    </button>`).join("");
}

export function renderMyTasks(tasks, selectedTask) {
  if (!tasks.length) return `<div class="panel-empty">You have no tasks assigned in this World.</div>`;

  return tasks.map(task => {
    const story = task.user_story_extra_info?.subject
      || (task.user_story ? `User Story #${task.user_story}` : "No linked User Story");
    return `
      <button class="data-row ${String(task.id) === String(selectedTask?.id) ? "is-active" : ""}"
        type="button" data-select-kind="tasks" data-select-id="${escapeHTML(task.id)}">
        <span class="data-row__marker">•</span>
        <span class="data-row__main">
          <strong>${escapeHTML(itemName(task))}</strong>
          <small>${escapeHTML(story)} · ${escapeHTML(statusName(task))}</small>
        </span>
        <span class="data-row__arrow">↗</span>
      </button>`;
  }).join("");
}
