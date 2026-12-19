export function createEmptyWorldData() {
  return {
    epics: [],
    stories: [],
    tasks: [],
    myTasks: [],
    characters: [],
    storyStatuses: [],
    taskStatuses: [],
    members: [],
  };
}

export function deriveMyStories(tasks = []) {
  const stories = new Map();
  for (const task of tasks) {
    const story = task.user_story_extra_info;
    const storyId = task.user_story ?? story?.id;
    if (!storyId) continue;
    const key = String(storyId);
    const existing = stories.get(key);
    if (!existing || story?.id) {
      stories.set(key, story?.id ? story : { id: storyId, subject: `User Story #${storyId}` });
    }
  }
  return [...stories.values()];
}

export function getVisibleStories({ epic, stories = [], myTasks = [] } = {}) {
  return epic ? stories : deriveMyStories(myTasks);
}

export function buildCharacterRoster({
  story,
  epic,
  epicTaskContexts = [],
  tasks = [],
  currentUser,
} = {}) {
  const contexts = story ? [{ story, tasks }] : epicTaskContexts;
  const users = new Map();

  const addAssignee = (userId, user, item, type) => {
    if (userId === null || userId === undefined) return;
    if (currentUser?.id !== undefined && String(userId) === String(currentUser.id)) return;

    const key = String(userId);
    if (!users.has(key)) {
      users.set(key, {
        ...(user || {}),
        id: userId,
        full_name: user?.full_name || user?.full_name_display || user?.username || `User #${userId}`,
        assignedTasks: [],
        assignedStories: [],
        assignedEpics: epic ? [epic] : [],
      });
    }

    const person = users.get(key);
    const workField = type === "task" ? "assignedTasks" : "assignedStories";
    if (item && !person[workField].some(existing => String(existing.id) === String(item.id))) {
      person[workField].push(item);
    }
  };

  for (const context of contexts) {
    const currentStory = context.story;
    if (currentStory?.assigned_to !== null && currentStory?.assigned_to !== undefined) {
      addAssignee(currentStory.assigned_to, currentStory.assigned_to_extra_info, currentStory, "story");
    }
    for (const task of context.tasks || []) {
      addAssignee(task.assigned_to, task.assigned_to_extra_info, task, "task");
    }
  }

  return [...users.values()].map(person => ({
    ...person,
    workItems: [...person.assignedStories, ...person.assignedTasks],
  }));
}
