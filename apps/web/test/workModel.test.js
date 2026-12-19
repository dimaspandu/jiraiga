import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCharacterRoster,
  createEmptyWorldData,
  deriveMyStories,
  getVisibleStories,
} from "../src/services/workModel.js";

test("createEmptyWorldData returns fresh collections", () => {
  const first = createEmptyWorldData();
  const second = createEmptyWorldData();
  first.tasks.push({ id: 1 });

  assert.deepEqual(second.tasks, []);
  assert.deepEqual(Object.keys(second), [
    "epics", "stories", "tasks", "myTasks", "characters", "storyStatuses", "taskStatuses", "members",
  ]);
});

test("deriveMyStories returns distinct stories and fills missing metadata", () => {
  const tasks = [
    { id: 1, user_story: 8, user_story_extra_info: { id: 8, subject: "Story eight" } },
    { id: 2, user_story: 8 },
    { id: 3, user_story: 9 },
    { id: 4 },
  ];

  assert.deepEqual(deriveMyStories(tasks), [
    { id: 8, subject: "Story eight" },
    { id: 9, subject: "User Story #9" },
  ]);
});

test("getVisibleStories chooses Epic stories or derives personal stories", () => {
  const personalTasks = [{ user_story: 10 }];
  const epicStories = [{ id: 11 }];

  assert.deepEqual(getVisibleStories({ myTasks: personalTasks }), [{ id: 10, subject: "User Story #10" }]);
  assert.deepEqual(getVisibleStories({ epic: { id: 2 }, stories: epicStories, myTasks: personalTasks }), epicStories);
});

test("buildCharacterRoster groups assignees, deduplicates work, and excludes current user", () => {
  const story = { id: 5, assigned_to: 7, assigned_to_extra_info: { username: "teammate" } };
  const tasks = [
    { id: 1, assigned_to: 7, assigned_to_extra_info: { full_name: "Teammate" } },
    { id: 2, assigned_to: 8, assigned_to_extra_info: { username: "other" } },
    { id: 3, assigned_to: 9, subject: "Current user's task" },
    { id: 1, assigned_to: 7 },
  ];

  const roster = buildCharacterRoster({ story, tasks, currentUser: { id: 9 } });

  assert.equal(roster.length, 2);
  assert.deepEqual(roster.map(person => person.id), [7, 8]);
  assert.equal(roster[0].assignedStories.length, 1);
  assert.equal(roster[0].assignedTasks.length, 1);
  assert.equal(roster[0].workItems.length, 2);
  assert.equal(roster[1].full_name, "other");
});
