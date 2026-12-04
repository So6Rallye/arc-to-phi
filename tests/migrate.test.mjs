import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import syncFs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fixture } from "./fixture.mjs";
import { parseArc, selectPlan, flatten } from "../src/arc.mjs";
import { migrate, atomicWrite } from "../src/migrate.mjs";
import { fakePhi } from "./fake-phi.mjs";

async function setup(t, existing = false) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "arc-phi-test-"));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const bytes = Buffer.from(JSON.stringify(fixture())),
    source = parseArc(bytes),
    fake = fakePhi();
  const choices = {
    profiles: Object.fromEntries(
      Object.values(source.profiles).map((p) => [
        p.id,
        { name: p.name, essentials: p.essentials.map((n) => n.id) },
      ]),
    ),
    spaces: source.spaces.map((s) => ({
      id: s.id,
      name: s.name,
      tabMode: "open",
      items: flatten([...s.bookmarks, ...s.tabs]).map((n) => n.id),
    })),
  };
  if (existing) {
    choices.spaces = choices.spaces.slice(0, 1);
    choices.spaces[0].targetId = "existing-space";
    choices.profiles[source.spaces[0].profileId].targetId = "existing";
  }
  const plan = selectPlan(source, choices, {
    profiles: fake.state.profiles,
    spaces: fake.state.spaces,
  });
  plan.source = path.join(directory, "source.json");
  await fs.writeFile(plan.source, bytes);
  await fs.writeFile(path.join(directory, "plan.json"), JSON.stringify(plan));
  return { directory, plan, ...fake };
}
test("full import preserves shared profiles, hierarchy and exact selected counts", async (t) => {
  const x = await setup(t);
  const r = await migrate(x.api, { directory: x.directory, scope: "profile" });
  assert.equal(r.status, "verified");
  assert.equal(x.state.profiles.length, 3);
  assert.equal(x.state.spaces.length, 4);
  assert.equal(x.state.spaces[1].profileId, x.state.spaces[2].profileId);
  assert.equal(x.state.writes, 26);
});
test("repeating and verifying a run creates no duplicates", async (t) => {
  const x = await setup(t);
  await migrate(x.api, { directory: x.directory, scope: "profile" });
  const count = x.state.writes;
  await migrate(x.api, { directory: x.directory, scope: "profile" });
  await migrate(x.api, {
    directory: x.directory,
    scope: "profile",
    verifyOnly: true,
  });
  assert.equal(x.state.writes, count);
});
test("appends into an explicit existing space while preserving its original data", async (t) => {
  const x = await setup(t, true);
  const before = structuredClone(x.state.bookmarks["existing-space"][0]);
  await migrate(x.api, { directory: x.directory, scope: "profile" });
  assert.deepEqual(x.state.bookmarks["existing-space"][0], before);
  assert.equal(x.state.profiles.length, 1);
  assert.equal(x.state.spaces.length, 1);
});
test("changed Arc data blocks before the first browser write", async (t) => {
  const x = await setup(t);
  await fs.appendFile(x.plan.source, " ");
  await assert.rejects(
    migrate(x.api, { directory: x.directory, scope: "profile" }),
    /SOURCE_CHANGED/,
  );
  assert.equal(x.state.writes, 0);
});
test("profile scope requirement blocks before the first browser write", async (t) => {
  const x = await setup(t);
  await assert.rejects(
    migrate(x.api, { directory: x.directory, scope: "space" }),
    /PIN_SCOPE/,
  );
  assert.equal(x.state.writes, 0);
});
test("a write that succeeds but loses its reply is never retried automatically", async (t) => {
  const x = await setup(t);
  const create = x.api.createProfile;
  x.api.createProfile = async (...args) => {
    await create(...args);
    throw new Error("simulated lost reply");
  };
  await assert.rejects(
    migrate(x.api, { directory: x.directory, scope: "profile" }),
  );
  assert.equal(x.state.writes, 1);
  x.api.createProfile = create;
  await assert.rejects(
    migrate(x.api, { directory: x.directory, scope: "profile" }),
    /UNCERTAIN_WRITE/,
  );
  assert.equal(x.state.writes, 1);
});
test("readback detects modified bookmarked URLs", async (t) => {
  const x = await setup(t);
  await migrate(x.api, { directory: x.directory, scope: "profile" });
  const tree = x.state.bookmarks[x.state.spaces[1].spaceId];
  tree[0].children[0].url = "https://example.org/changed";
  await assert.rejects(
    migrate(x.api, {
      directory: x.directory,
      scope: "profile",
      verifyOnly: true,
    }),
    /VERIFY_FAILED/,
  );
  const report = JSON.parse(
    await fs.readFile(path.join(x.directory, "report.json")),
  );
  assert.ok(report.errors.includes("BOOKMARK_MISMATCH"));
});
test("verification of an unstarted run performs no browser mutations", async (t) => {
  const x = await setup(t);
  await assert.rejects(
    migrate(x.api, {
      directory: x.directory,
      scope: "profile",
      verifyOnly: true,
    }),
    /MISSING_OBJECT/,
  );
  assert.equal(x.state.writes, 0);
  await assert.rejects(fs.access(path.join(x.directory, "journal.json")));
});
test("missing explicit destination is rejected before creating anything", async (t) => {
  const x = await setup(t, true);
  x.state.spaces = [];
  await assert.rejects(
    migrate(x.api, { directory: x.directory, scope: "profile" }),
    /TARGET_CHANGED/,
  );
  assert.equal(x.state.writes, 0);
});

test("verification waits for an initial blank tab to receive its intended URL", async (t) => {
  const x = await setup(t);
  const list = x.api.listSpaceTabs;
  let first = true;
  x.api.listSpaceTabs = async (...args) => {
    const rows = await list(...args);
    if (first && rows.length) {
      first = false;
      rows[0].url = "about:blank";
    }
    return rows;
  };
  const result = await migrate(x.api, {
    directory: x.directory,
    scope: "profile",
  });
  assert.equal(result.status, "verified");
  assert.equal(first, false);
});

test("a live Arc source is checked before first apply, but no longer needed for resume or verify", async (t) => {
  const x = await setup(t);
  const live = path.join(x.directory, "live-arc.json");
  x.plan.discoveredSource = live;
  await fs.copyFile(x.plan.source, live);
  await fs.writeFile(
    path.join(x.directory, "plan.json"),
    JSON.stringify(x.plan),
  );
  await fs.appendFile(live, " ");
  await assert.rejects(
    migrate(x.api, { directory: x.directory, scope: "profile" }),
    /SOURCE_CHANGED/,
  );
  assert.equal(x.state.writes, 0);
  await fs.copyFile(x.plan.source, live);
  await migrate(x.api, { directory: x.directory, scope: "profile" });
  const count = x.state.writes;
  await fs.unlink(live);
  await migrate(x.api, {
    directory: x.directory,
    scope: "profile",
    verifyOnly: true,
  });
  await migrate(x.api, { directory: x.directory, scope: "profile" });
  assert.equal(x.state.writes, count);
});

test("journal commits flush data and retry transient Windows rename locks", async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "arc-phi-atomic-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, "journal.json");
  await fs.writeFile(file, "{}");
  const rename = syncFs.renameSync,
    flush = syncFs.fsyncSync;
  let attempts = 0,
    flushes = 0;
  t.mock.method(syncFs, "renameSync", (...args) => {
    if (++attempts < 3)
      throw Object.assign(new Error("busy"), { code: "EPERM" });
    return rename(...args);
  });
  t.mock.method(syncFs, "fsyncSync", (...args) => {
    flushes++;
    return flush(...args);
  });
  atomicWrite(file, { completed: 4 });
  assert.equal(attempts, 3);
  assert.equal(flushes, 1);
  assert.deepEqual(JSON.parse(await fs.readFile(file, "utf8")), {
    completed: 4,
  });
});

test("changed runtime tab IDs are distinguished from missing source URLs", async (t) => {
  const x = await setup(t);
  await migrate(x.api, { directory: x.directory, scope: "profile" });
  for (const rows of Object.values(x.state.tabs))
    for (const row of rows) row.tabId = "restarted-" + row.tabId;
  await assert.rejects(
    migrate(x.api, {
      directory: x.directory,
      scope: "profile",
      verifyOnly: true,
    }),
    /VERIFY_FAILED/,
  );
  const report = JSON.parse(
    await fs.readFile(path.join(x.directory, "report.json"), "utf8"),
  );
  assert.deepEqual(report.errors, ["TAB_SESSION_CHANGED"]);
});
