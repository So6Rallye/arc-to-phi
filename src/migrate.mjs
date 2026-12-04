import fs from "node:fs";
import path from "node:path";
import { flatten, sha256 } from "./arc.mjs";

const read = (file) =>
  JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
export function atomicWrite(file, value) {
  const descriptor = fs.openSync(file + ".tmp", "w", 0o600);
  try {
    fs.writeFileSync(descriptor, JSON.stringify(value, null, 2));
    fs.fsyncSync(descriptor);
  } finally {
    fs.closeSync(descriptor);
  }
  for (let attempt = 0; ; attempt++) {
    try {
      fs.renameSync(file + ".tmp", file);
      return;
    } catch (error) {
      if (attempt >= 7 || !["EPERM", "EACCES", "EBUSY"].includes(error.code))
        throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    }
  }
}
const normalized = (url) => {
  try {
    return new URL(url).href;
  } catch {
    return url;
  }
};

// All browser writes pass through the installed Phi runner. Never writes browser databases.
export async function migrate(api, { directory, verifyOnly = false, scope }) {
  const plan = read(path.join(directory, "plan.json"));
  const journalFile = path.join(directory, "journal.json");
  const started = fs.existsSync(journalFile);
  const sourceHash = (file) => {
    try {
      return sha256(fs.readFileSync(file));
    } catch (error) {
      if (error.code === "ENOENT") throw new Error("SOURCE_MISSING");
      throw error;
    }
  };
  if (sourceHash(plan.source) !== plan.sourceHash)
    throw new Error("SOURCE_CHANGED");
  if (
    !started &&
    !verifyOnly &&
    plan.discoveredSource &&
    sourceHash(plan.discoveredSource) !== plan.sourceHash
  )
    throw new Error("SOURCE_CHANGED");
  if (verifyOnly && !started) throw new Error("MISSING_OBJECT");
  if (
    Object.values(plan.profiles).some((p) => p.essentials.length) &&
    scope !== "profile"
  )
    throw new Error("PIN_SCOPE");
  const lockPath = path.join(directory, "migration.lock");
  const lock = fs.openSync(lockPath, "wx");
  try {
    const j = fs.existsSync(journalFile)
      ? read(journalFile)
      : {
          schema: 1,
          planHash: sha256(JSON.stringify(plan)),
          profiles: {},
          spaces: {},
          items: {},
          completed: 0,
        };
    if (j.planHash !== sha256(JSON.stringify(plan)))
      throw new Error("PLAN_CHANGED");
    if (j.pending) throw new Error("UNCERTAIN_WRITE");
    if (
      verifyOnly &&
      (Object.values(plan.profiles).some((p) => !j.profiles[p.id]) ||
        plan.spaces.some((s) => !j.spaces[s.id]))
    )
      throw new Error("MISSING_OBJECT");
    const save = () => atomicWrite(journalFile, j);
    const progress = () =>
      api.progress?.({ completed: j.completed, status: "running" });
    const profiles = await api.listProfiles(),
      spaces = await api.listSpaces();
    // Validate every existing mapping before creating the first object.
    for (const p of Object.values(plan.profiles)) {
      const id = j.profiles[p.id] || p.targetId;
      if (id && !profiles.some((row) => row.profileId === id && !row.agentOnly))
        throw new Error("TARGET_CHANGED");
    }
    for (const s of plan.spaces) {
      const id = j.spaces[s.id] || s.targetId;
      if (
        id &&
        !spaces.some(
          (row) =>
            row.spaceId === id &&
            row.profileId ===
              (j.profiles[s.profileId] || plan.profiles[s.profileId].targetId),
        )
      )
        throw new Error("TARGET_CHANGED");
    }
    // Reject drift in previously recorded objects before continuing an incomplete run.
    for (const p of Object.values(plan.profiles)) {
      const recorded = p.essentials.filter(
        (n) => j.items[`pin:${p.id}:${n.id}`],
      );
      if (!recorded.length) continue;
      const pins = await api.listPinnedTabs({ profile: j.profiles[p.id] });
      for (const n of recorded) {
        const m = j.items[`pin:${p.id}:${n.id}`],
          row = pins.find((r) => r.guid === m.guid);
        if (
          !row ||
          row.title !== n.title ||
          normalized(row.url) !== normalized(n.url) ||
          pins.indexOf(row) !== m.index
        ) {
          if (!verifyOnly) throw new Error("TARGET_CHANGED");
        }
      }
    }
    for (const s of plan.spaces) {
      if (!j.spaces[s.id] || verifyOnly) continue;
      const recorded = flatten(s.bookmarks).filter(
        (n) => j.items[`bookmark:${s.id}:${n.id}`],
      );
      const tree = recorded.length
        ? (await api.listBookmarks({ space: j.spaces[s.id] })).bookmarks
        : [];
      const all = flatten(tree);
      for (const n of recorded) {
        const m = j.items[`bookmark:${s.id}:${n.id}`],
          row = all.find((r) => r.guid === m.guid);
        const siblings = m.parent
          ? all.find((r) => r.guid === m.parent)?.children
          : tree;
        if (
          !row ||
          row.title !== n.title ||
          siblings?.indexOf(row) !== m.index ||
          (n.kind === "tab" && normalized(row.url) !== normalized(n.url))
        )
          throw new Error("TARGET_CHANGED");
      }
    }
    if (!verifyOnly) {
      j.status = "in-progress";
      j.startedAt ??= new Date().toISOString();
      save();
    }
    async function create(key, operation, commit, intent) {
      if (verifyOnly) throw new Error("MISSING_OBJECT");
      j.status = "in-progress";
      j.pending = { key, at: new Date().toISOString(), ...intent };
      save();
      const value = await operation();
      // A timeout may mean the write happened. Keep pending until an identity was recorded.
      commit(value);
      j.completed++;
      delete j.pending;
      save();
      progress();
      return value;
    }
    for (const p of Object.values(plan.profiles)) {
      if (!j.profiles[p.id]) {
        if (p.targetId) {
          j.profiles[p.id] = p.targetId;
          save();
        } else
          await create(
            `profile:${p.id}`,
            () => api.createProfile(p.name),
            (row) => {
              if (!row.profileId) throw new Error("UNCONFIRMED_WRITE");
              j.profiles[p.id] = row.profileId;
            },
            { kind: "profile", title: p.name, table: "profiles", entry: p.id },
          );
      }
    }
    for (const s of plan.spaces) {
      if (!j.spaces[s.id]) {
        if (s.targetId) {
          j.spaces[s.id] = s.targetId;
          save();
        } else
          await create(
            `space:${s.id}`,
            () =>
              api.createSpace(s.name, {
                profile: j.profiles[s.profileId],
                themeId: s.theme,
                ...(s.icon ? { iconName: s.icon } : {}),
              }),
            (row) => {
              if (!row.spaceId) throw new Error("UNCONFIRMED_WRITE");
              j.spaces[s.id] = row.spaceId;
            },
            {
              kind: "space",
              title: s.name,
              profile: j.profiles[s.profileId],
              table: "spaces",
              entry: s.id,
            },
          );
      }
    }
    for (const p of Object.values(plan.profiles)) {
      const profile = j.profiles[p.id];
      for (const n of p.essentials) {
        const key = `pin:${p.id}:${n.id}`;
        if (j.items[key]) continue;
        const existing = await api.listPinnedTabs({ profile });
        const index = existing.length;
        await create(
          key,
          () => api.addPinnedTab(n.url, { title: n.title, profile, index }),
          (row) => {
            if (!row.guid) throw new Error("UNCONFIRMED_WRITE");
            j.items[key] = { guid: row.guid, index, profile };
          },
          {
            kind: "pin",
            title: n.title,
            url: n.url,
            table: "items",
            entry: key,
            record: { index, profile },
          },
        );
      }
    }
    for (const s of plan.spaces) {
      const space = j.spaces[s.id];
      async function walk(nodes, parent = null) {
        for (const n of nodes) {
          const key = `bookmark:${s.id}:${n.id}`;
          if (!j.items[key]) {
            const tree = (await api.listBookmarks({ space })).bookmarks;
            const siblings = parent
              ? flatten(tree).find((row) => row.guid === parent)?.children
              : tree;
            if (!siblings) throw new Error("TARGET_CHANGED");
            const index = siblings.length;
            await create(
              key,
              () =>
                n.kind === "tab"
                  ? api.addBookmark(n.url, {
                      title: n.title,
                      space,
                      folder: parent || undefined,
                      index,
                    })
                  : api.addBookmarkFolder(n.title, {
                      space,
                      parent: parent || undefined,
                      index,
                    }),
              (row) => {
                if (!row.guid) throw new Error("UNCONFIRMED_WRITE");
                j.items[key] = { guid: row.guid, parent, index, space };
              },
              {
                kind: n.kind === "tab" ? "bookmark" : "folder",
                title: n.title,
                url: n.url,
                table: "items",
                entry: key,
                record: { parent, index, space },
              },
            );
          }
          if (n.kind !== "tab") await walk(n.children, j.items[key].guid);
        }
      }
      await walk(s.bookmarks);
      const tabs = flatten(s.tabs).filter((n) => n.kind === "tab");
      for (const n of tabs) {
        const key = `tab:${s.id}:${n.id}`;
        if (j.items[key]) continue;
        if (verifyOnly) throw new Error("MISSING_OBJECT");
        let current = (await api.listSpaces()).find(
          (row) => row.spaceId === space,
        );
        if (!current?.windowIds?.length) {
          await api.activateSpace(space);
          current = (await api.listSpaces()).find(
            (row) => row.spaceId === space,
          );
        }
        if (current?.windowIds?.length !== 1)
          throw new Error("MULTIPLE_WINDOWS");
        await create(
          key,
          () =>
            api.openSpaceTab(space, n.url, {
              activate: false,
              window: current.windowIds[0],
            }),
          (row) => {
            if (!row.tabId) throw new Error("UNCONFIRMED_WRITE");
            j.items[key] = {
              tabId: row.tabId,
              space,
              window: current.windowIds[0],
            };
          },
          {
            kind: "tab",
            title: n.title,
            url: n.url,
            table: "items",
            entry: key,
            record: { space, window: current.windowIds[0] },
          },
        );
      }
    }
    const errors = [];
    const liveProfiles = await api.listProfiles(),
      liveSpaces = await api.listSpaces();
    for (const p of Object.values(plan.profiles)) {
      if (!liveProfiles.some((row) => row.profileId === j.profiles[p.id]))
        errors.push("PROFILE_MISSING");
      const pins = p.essentials.length
        ? await api.listPinnedTabs({ profile: j.profiles[p.id] })
        : [];
      for (const n of p.essentials) {
        const m = j.items[`pin:${p.id}:${n.id}`],
          row = pins.find((r) => r.guid === m?.guid);
        if (
          !row ||
          row.title !== n.title ||
          normalized(row.url) !== normalized(n.url) ||
          pins.indexOf(row) !== m.index
        )
          errors.push("PIN_MISMATCH");
      }
    }
    for (const s of plan.spaces) {
      const space = j.spaces[s.id],
        live = liveSpaces.find((row) => row.spaceId === space);
      if (
        !live ||
        live.profileId !== j.profiles[s.profileId] ||
        (!s.targetId && live.name !== s.name)
      )
        errors.push("SPACE_MISMATCH");
      const tree = (await api.listBookmarks({ space })).bookmarks;
      function verify(nodes, rows, parent = null) {
        for (const n of nodes) {
          const m = j.items[`bookmark:${s.id}:${n.id}`],
            row = rows.find((r) => r.guid === m?.guid);
          if (
            !row ||
            row.title !== n.title ||
            parent !== m.parent ||
            rows.indexOf(row) !== m.index ||
            (n.kind === "tab" && normalized(row.url) !== normalized(n.url))
          )
            errors.push("BOOKMARK_MISMATCH");
          if (n.kind !== "tab")
            verify(n.children, row?.children || [], m?.guid);
        }
      }
      verify(s.bookmarks, tree);
      const expected = flatten(s.tabs).filter((n) => n.kind === "tab");
      if (expected.length) {
        if (live?.windowIds?.length !== 1) {
          errors.push("TAB_SPACE_NOT_OPEN");
          continue;
        }
        let current =
          live?.windowIds?.length === 1
            ? await api.listSpaceTabs(space, { window: live.windowIds[0] })
            : [];
        // Phi can confirm a new tab's identity before its initial navigation is visible.
        for (let attempt = 0; attempt < 10; attempt++) {
          const initializing = expected.some((n) => {
            const m = j.items[`tab:${s.id}:${n.id}`];
            const row = current.find((r) => r.tabId === m?.tabId);
            return (
              row &&
              normalized(row.url) !== normalized(n.url) &&
              ["", "about:blank", "chrome://newtab/"].includes(row.url || "")
            );
          });
          if (!initializing || live?.windowIds?.length !== 1) break;
          await new Promise((resolve) => setTimeout(resolve, 200));
          current = await api.listSpaceTabs(space, {
            window: live.windowIds[0],
          });
        }
        const expectedIds = expected.map(
          (n) => j.items[`tab:${s.id}:${n.id}`]?.tabId,
        );
        const matchedIdentities = current.filter((row) =>
          expectedIds.includes(row.tabId),
        ).length;
        if (!matchedIdentities) {
          const remaining = current.map((row) => normalized(row.url));
          const allUrlsPresent = expected.every((n) => {
            const index = remaining.indexOf(normalized(n.url));
            if (index < 0) return false;
            remaining.splice(index, 1);
            return true;
          });
          if (allUrlsPresent) {
            errors.push("TAB_SESSION_CHANGED");
            continue;
          }
        }
        if (
          JSON.stringify(
            current
              .filter((row) => expectedIds.includes(row.tabId))
              .map((row) => row.tabId),
          ) !== JSON.stringify(expectedIds)
        )
          errors.push("TAB_ORDER_MISMATCH");
        for (const n of expected) {
          const m = j.items[`tab:${s.id}:${n.id}`],
            row = current.find((r) => r.tabId === m?.tabId);
          if (!row || normalized(row.url) !== normalized(n.url))
            errors.push("TAB_MISSING_OR_REDIRECTED");
        }
      }
    }
    const report = {
      at: new Date().toISOString(),
      status: errors.length ? "verification-failed" : "verified",
      errors: [...new Set(errors)],
      completed: j.completed,
      counts: plan.counts,
    };
    atomicWrite(path.join(directory, "report.json"), report);
    j.status = report.status;
    save();
    if (errors.length) throw new Error("VERIFY_FAILED");
    return report;
  } finally {
    fs.closeSync(lock);
    fs.unlinkSync(lockPath);
  }
}
