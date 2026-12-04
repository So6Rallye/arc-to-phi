import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createApp } from "../src/server.mjs";
import { fixture } from "./fixture.mjs";
import { flatten } from "../src/arc.mjs";

async function setup(t, options = {}) {
  const privateRoot = await fs.mkdtemp(path.join(os.tmpdir(), "arc-phi-http-"));
  t.after(() => fs.rm(privateRoot, { recursive: true, force: true }));
  const app = await createApp({ privateRoot, ...options });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  t.after(
    () =>
      new Promise((r) => {
        app.server.closeAllConnections();
        app.server.close(r);
      }),
  );
  const base = "http://127.0.0.1:" + app.server.address().port;
  const request = (route, body, headers = {}) =>
    fetch(base + route, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        "X-Arc-Phi-Token": app.token,
        "Content-Type": "application/json",
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  return { ...app, base, privateRoot, request };
}
test("rejects unauthenticated and cross-origin access to local browser controls", async (t) => {
  const x = await setup(t);
  assert.equal((await fetch(x.base + "/api/state")).status, 403);
  assert.equal(
    (await x.request("/api/connect", {}, { Origin: "https://example.com" }))
      .status,
    403,
  );
  assert.equal((await x.request("/api/state")).status, 200);
});
test("does not expose local files and serves a strict content security policy", async (t) => {
  const x = await setup(t);
  assert.equal(
    (await fetch(x.base + "/private/legacy/journal.json")).status,
    404,
  );
  const r = await fetch(x.base + "/");
  assert.equal(r.status, 200);
  assert.match(
    r.headers.get("content-security-policy"),
    /frame-ancestors 'none'/,
  );
});
test("demo scans only fictional data and cannot mutate Phi or save a real plan", async (t) => {
  let called = false;
  const x = await setup(t, {
    demo: true,
    apply: async () => {
      called = true;
    },
  });
  const source = await (
    await x.request("/api/scan", { contents: "invalid" })
  ).json();
  assert.equal(source.spaces.length, 3);
  await x.request("/api/connect", {});
  const choices = {
    profiles: Object.fromEntries(
      Object.values(source.profiles).map((p) => [
        p.id,
        { name: p.name, essentials: [] },
      ]),
    ),
    spaces: source.spaces.slice(0, 1).map((s) => ({
      id: s.id,
      name: s.name,
      items: flatten(s.bookmarks).map((n) => n.id),
    })),
  };
  const plan = await (await x.request("/api/plan", choices)).json();
  assert.equal(plan.id, "demo");
  assert.equal((await x.request("/api/apply", { id: "demo" })).status, 400);
  assert.equal(called, false);
  assert.deepEqual(await fs.readdir(x.privateRoot), []);
});
test("plan does not write to Phi; apply uses only a saved validated run", async (t) => {
  let writes = 0;
  const x = await setup(t, {
    inspect: async () => ({ profiles: [], spaces: [] }),
    apply: async () => {
      writes++;
      return { status: "verified" };
    },
  });
  const source = await (
    await x.request("/api/scan", { contents: JSON.stringify(fixture()) })
  ).json();
  await x.request("/api/connect", {});
  const choices = {
    profiles: Object.fromEntries(
      Object.values(source.profiles).map((p) => [
        p.id,
        { name: p.name, essentials: [] },
      ]),
    ),
    spaces: source.spaces
      .slice(0, 1)
      .map((s) => ({ id: s.id, name: s.name, items: [] })),
  };
  const plan = await (await x.request("/api/plan", choices)).json();
  assert.equal(writes, 0);
  assert.equal(
    (await x.request("/api/apply", { id: "../../escape" })).status,
    400,
  );
  const initialState = await (await x.request("/api/state")).json();
  assert.equal(initialState.runs[0].started, false);
  assert.equal((await x.request("/api/apply", { id: plan.id })).status, 400);
  assert.equal((await x.request("/api/verify", { id: plan.id })).status, 400);
  assert.equal(writes, 0);
  const job = await (
    await x.request("/api/apply", { id: plan.id, confirmed: true })
  ).json();
  await new Promise((r) => setImmediate(r));
  const status = await (await x.request("/api/job?id=" + job.id)).json();
  assert.equal(status.status, "complete");
  assert.equal(writes, 1);
  const files = await fs.readdir(path.join(x.privateRoot, "runs", plan.id));
  assert.deepEqual(files.sort(), [
    "phi-before.json",
    "plan.json",
    "source.json",
  ]);
});

test("automatic discovery saves an independent source snapshot and keeps the original path separately", async (t) => {
  const x = await setup(t, {
    inspect: async () => ({ profiles: [], spaces: [] }),
  });
  const previous = process.env.LOCALAPPDATA;
  process.env.LOCALAPPDATA = path.join(x.privateRoot, "fake-local-app-data");
  t.after(() => {
    if (previous === undefined) delete process.env.LOCALAPPDATA;
    else process.env.LOCALAPPDATA = previous;
  });
  const original = path.join(
    process.env.LOCALAPPDATA,
    "Packages/TheBrowserCompany.Arc_Fictional/LocalCache/Local/Arc/StorableSidebar.json",
  );
  await fs.mkdir(path.dirname(original), { recursive: true });
  await fs.writeFile(original, JSON.stringify(fixture()));
  const source = await (await x.request("/api/scan", {})).json();
  await x.request("/api/connect", {});
  const choices = {
    profiles: Object.fromEntries(
      Object.values(source.profiles).map((p) => [
        p.id,
        { name: p.name, essentials: [] },
      ]),
    ),
    spaces: source.spaces
      .slice(0, 1)
      .map((s) => ({ id: s.id, name: s.name, items: [] })),
  };
  const plan = await (await x.request("/api/plan", choices)).json();
  assert.equal(plan.discoveredSource, original);
  assert.notEqual(plan.source, original);
  await fs.unlink(original);
  assert.deepEqual(
    JSON.parse(await fs.readFile(plan.source, "utf8")),
    fixture(),
  );
});
