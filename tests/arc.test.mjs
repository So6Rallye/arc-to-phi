import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixture.mjs";
import { parseArc, selectPlan, flatten } from "../src/arc.mjs";

export const parse = (doc) => parseArc(Buffer.from(JSON.stringify(doc)));
export function allChoices(source) {
  return {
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
}
const empty = { profiles: [], spaces: [] };
test("preserves ordered spaces, nested folders and shared profiles", () => {
  const source = parse(fixture());
  assert.deepEqual(
    source.spaces.map((s) => s.id),
    ["personal", "reading", "work"],
  );
  assert.equal(Object.keys(source.profiles).length, 2);
  assert.equal(source.spaces[0].profileId, source.spaces[1].profileId);
  assert.notEqual(source.spaces[0].profileId, source.spaces[2].profileId);
  assert.equal(
    source.spaces[0].bookmarks[0].children[1].children[0].title,
    "Getting started",
  );
});
test("honors authoritative Arc space order", () => {
  const doc = fixture();
  doc.firebaseSyncState.syncData.orderedSpaceIDs.value.reverse();
  assert.equal(parse(doc).spaces[0].id, "work");
});
test("rejects invalid JSON and unsupported versions", () => {
  assert.throws(() => parseArc(Buffer.from("{")), /Invalid/);
  const doc = fixture();
  doc.version = 2;
  assert.throws(() => parse(doc), /version/);
});
test("rejects broken parent-child links", () => {
  const doc = fixture();
  doc.sidebar.containers[1].items.find(
    (x) => x?.id === "personal-docs",
  ).parentID = "wrong";
  assert.throws(() => parse(doc), /parent-child/);
});
test("rejects active URL schemes before a preview can be imported", () => {
  const doc = fixture();
  doc.sidebar.containers[1].items.find(
    (x) => x?.id === "personal-docs",
  ).data.tab.savedURL = "javascript:alert(1)";
  assert.throws(() => parse(doc), /URL/);
});
test("rejects cyclic item trees", () => {
  const doc = fixture();
  const items = doc.sidebar.containers[1].items;
  const folder = items.find((x) => x?.id === "personal-folder");
  folder.childrenIds = ["personal-folder"];
  folder.parentID = folder.id;
  assert.throws(() => parse(doc), /parent-child|Cycle/);
});
test("rejects inconsistent authoritative order", () => {
  const doc = fixture();
  doc.firebaseSyncState.syncData.orderedSpaceIDs.value = [
    "personal",
    "personal",
    "work",
  ];
  assert.throws(() => parse(doc), /order/);
});
test("counts Essentials once for spaces sharing a profile", () => {
  const s = parse(fixture()),
    plan = selectPlan(s, allChoices(s), empty);
  assert.deepEqual(plan.counts, {
    profiles: 2,
    spaces: 3,
    essentials: 3,
    bookmarks: 9,
    folders: 6,
    tabs: 3,
  });
});
test("selecting a nested leaf retains ancestors but excludes its siblings", () => {
  const s = parse(fixture()),
    c = allChoices(s);
  c.spaces = c.spaces.slice(0, 1);
  c.spaces[0].items = ["personal-reference"];
  const plan = selectPlan(s, c, empty);
  assert.equal(plan.counts.bookmarks, 1);
  assert.equal(plan.counts.folders, 2);
  assert.equal(plan.counts.tabs, 0);
  assert.deepEqual(
    flatten(plan.spaces[0].bookmarks).map((n) => n.id),
    ["personal-folder", "personal-nested", "personal-reference"],
  );
});
test("rejects merging distinct Arc profiles into one Phi profile", () => {
  const s = parse(fixture()),
    c = allChoices(s);
  Object.values(c.profiles).forEach((p) => (p.targetId = "Default"));
  assert.throws(
    () =>
      selectPlan(s, c, { profiles: [{ profileId: "Default" }], spaces: [] }),
    /separate/,
  );
});
test("requires target space to belong to the selected profile", () => {
  const s = parse(fixture()),
    c = allChoices(s);
  c.spaces[0].targetId = "existing";
  assert.throws(
    () =>
      selectPlan(s, c, {
        profiles: [],
        spaces: [{ spaceId: "existing", profileId: "Default" }],
      }),
    /correct profile/,
  );
});
test("rejects unknown item IDs", () => {
  const s = parse(fixture()),
    c = allChoices(s);
  c.spaces[0].items.push("unknown");
  assert.throws(() => selectPlan(s, c, empty), /Unknown/);
});

test("ordinary tabs can become a persistent bookmark folder without opening pages", () => {
  const s = parse(fixture()),
    c = allChoices(s);
  c.spaces = c.spaces.slice(0, 1);
  c.spaces[0].tabMode = "bookmarks";
  const p = selectPlan(s, c, empty);
  assert.equal(p.counts.tabs, 0);
  assert.equal(p.counts.bookmarks, 4);
  assert.equal(p.counts.folders, 3);
  assert.equal(p.spaces[0].bookmarks.at(-1).title, "Arc open tabs");
  assert.equal(
    p.spaces[0].bookmarks.at(-1).children[0].url,
    "https://example.com/personal/today",
  );
});
