import test from "node:test";
import assert from "node:assert/strict";
import { WorldDataStore } from "../src/services/worldData.js";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

test("WorldDataStore shares an in-flight collection request", async () => {
  const pending = deferred();
  let requestCount = 0;
  const store = new WorldDataStore({
    myTasks: () => {
      requestCount += 1;
      return pending.promise;
    },
  });

  const first = store.ensureCollection("myTasks", 5, 9);
  const second = store.ensureCollection("myTasks", 5, 9);
  pending.resolve([{ id: 1 }]);

  assert.deepEqual(await first, [{ id: 1 }]);
  assert.deepEqual(await second, [{ id: 1 }]);
  assert.equal(requestCount, 1);
  assert.deepEqual(store.data.myTasks, [{ id: 1 }]);
});

test("WorldDataStore ignores results from requests started before reset", async () => {
  const pending = deferred();
  const store = new WorldDataStore({ myTasks: () => pending.promise });

  const request = store.ensureCollection("myTasks", 5, 9);
  const newData = store.reset();
  pending.resolve([{ id: 1 }]);
  await request;

  assert.deepEqual(store.data, newData);
  assert.deepEqual(store.data.myTasks, []);
});

test("WorldDataStore caches story context and updates only the active story", async () => {
  let storyRequests = 0;
  const store = new WorldDataStore({
    story: async id => {
      storyRequests += 1;
      return { id, subject: `Story ${id}` };
    },
    storyTasks: async (_projectId, id) => [{ id: 1, user_story: id }],
  });

  const isActiveStory = storyId => String(storyId) === "10";
  const activeContext = await store.ensureStoryContext(5, 10, isActiveStory);
  await store.ensureStoryContext(5, 10, isActiveStory);

  assert.equal(storyRequests, 1);
  assert.deepEqual(store.data.stories, [activeContext.story]);
  assert.deepEqual(store.data.tasks, activeContext.tasks);
});

test("WorldDataStore does not let an old story request replace a newer selection", async () => {
  const pending = deferred();
  const store = new WorldDataStore({
    story: () => pending.promise,
    storyTasks: async () => [{ id: 1 }],
  });
  let selectedStoryId = 10;

  const request = store.ensureStoryContext(5, 10, id => String(selectedStoryId) === String(id));
  selectedStoryId = 11;
  pending.resolve({ id: 10, subject: "Old story" });
  await request;

  assert.deepEqual(store.data.stories, []);
  assert.deepEqual(store.data.tasks, []);
});
