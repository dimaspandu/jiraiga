import test from "node:test";
import assert from "node:assert/strict";
import { createWorkService, PaginationLimitError } from "../src/services/work.js";

function page(data, count) {
  return {
    data,
    headers: new Headers({ "x-pagination-count": String(count) }),
  };
}

test("myTasks follows pagination while preserving the assigned user filter", async () => {
  const paths = [];
  const pages = [
    page([{ id: 1 }, { id: 2 }], 3),
    page([{ id: 3 }], 3),
  ];
  const service = createWorkService({
    getWithMeta: async path => {
      paths.push(path);
      return pages.shift();
    },
  });

  const rows = await service.myTasks(12, 45);

  assert.deepEqual(rows.map(row => row.id), [1, 2, 3]);
  assert.equal(paths.length, 2);
  assert.match(paths[0], /assigned_to=45/);
  assert.match(paths[0], /project=12/);
  assert.match(paths[0], /page_size=100/);
  assert.match(paths[1], /page=2/);
});

test("projectCollection reads Taiga result envelopes", async () => {
  const service = createWorkService({
    getWithMeta: async () => ({
      data: { results: [{ id: "story-1" }] },
      headers: new Headers({ "x-pagination-count": "1" }),
    }),
  });

  assert.deepEqual(await service.epics(3), [{ id: "story-1" }]);
});

test("projectCollection rejects results beyond the pagination safety limit", async () => {
  let requestCount = 0;
  const service = createWorkService({
    getWithMeta: async () => {
      requestCount += 1;
      return page([{ id: requestCount }], 1001);
    },
  });

  await assert.rejects(service.epics(3), PaginationLimitError);
  assert.equal(requestCount, 1000);
});

test("item updates encode IDs and pass JSON request options", async () => {
  let request;
  const service = createWorkService({
    get: async (path, options) => {
      request = { path, options };
      return { id: 7 };
    },
  });

  await service.updateTask("id/with spaces", { status: 4 });

  assert.equal(request.path, "/api/v1/work/objectives/id%2Fwith%20spaces");
  assert.equal(request.options.method, "PATCH");
  assert.deepEqual(JSON.parse(request.options.body), { status: 4 });
});
