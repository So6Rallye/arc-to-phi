import { createHash } from "node:crypto";
export const sha256 = (value) =>
  createHash("sha256").update(value).digest("hex");
const require = (ok, message) => {
  if (!ok) throw new Error(message);
};
export function pairs(value) {
  if (value && !Array.isArray(value) && typeof value === "object")
    return Object.entries(value);
  require(Array.isArray(value) &&
    value.length % 2 === 0, "Unrecognized Arc dictionary.");
  return Array.from({ length: value.length / 2 }, (_, i) => [
    value[i * 2],
    value[i * 2 + 1],
  ]);
}
function profileKey(profile) {
  if (profile?.default === true && Object.keys(profile).length === 1)
    return "default";
  const custom = profile?.custom?._0;
  require(typeof custom?.directoryBasename === "string" &&
    typeof custom?.machineID === "string", "Incomplete Arc profile.");
  return JSON.stringify(
    Object.fromEntries(
      Object.entries(custom).sort(([a], [b]) => a.localeCompare(b)),
    ),
  );
}
export const flatten = (nodes) =>
  nodes.flatMap((n) => [n, ...flatten(n.children || [])]);
export function parseArc(bytes) {
  require(bytes.length <= 64 * 1024 * 1024, "Arc file exceeds 64 MB.");
  let doc;
  try {
    doc = JSON.parse(bytes.toString("utf8").replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("Invalid Arc JSON file.");
  }
  require(doc?.version === 1, "Unsupported Arc sidebar version.");
  const globals = pairs(doc.sidebar?.containers).filter(
    ([k]) => k && typeof k === "object" && "global" in k,
  );
  require(globals.length === 1, "Missing or ambiguous Arc global container.");
  const global = globals[0][1];
  let spaces = pairs(global.spaces).map(([, s]) => s);
  const ids = spaces.map((s) => s?.id);
  require(ids.length > 0 &&
    ids.every(
      (id) =>
        typeof id === "string" &&
        !["__proto__", "constructor", "prototype", "toString"].includes(id),
    ) &&
    new Set(ids).size === ids.length, "Invalid Arc spaces.");
  const ordered = doc.firebaseSyncState?.syncData?.orderedSpaceIDs?.value;
  if (ordered !== undefined) {
    require(Array.isArray(ordered) &&
      ordered.length === ids.length &&
      new Set(ordered).size === ids.length &&
      ordered.every((id) => ids.includes(id)), "Ambiguous Arc space order.");
    spaces = ordered.map((id) => spaces.find((s) => s.id === id));
  }
  const items = new Map();
  for (const [id, item] of pairs(global.items)) {
    require(typeof id === "string" &&
      item?.id === id &&
      !items.has(id) &&
      Array.isArray(item.childrenIds), "Invalid Arc item.");
    items.set(id, item);
  }
  for (const item of items.values()) {
    require(new Set(item.childrenIds).size ===
      item.childrenIds.length, "Duplicate Arc child reference.");
    for (const id of item.childrenIds)
      require(items.get(id)?.parentID ===
        item.id, "Broken Arc parent-child reference.");
  }
  const tops = new Map();
  for (const [profile, id] of pairs(global.topAppsContainerIDs)) {
    const key = profileKey(profile);
    const actual =
      items.get(id)?.data?.itemContainer?.containerType?.topApps?._0;
    require(!tops.has(key) &&
      actual &&
      profileKey(actual) === key, "Ambiguous Arc Essentials profile.");
    tops.set(key, id);
  }
  const warnings = new Set();
  function tree(id, chain = []) {
    require(items.has(id) &&
      !chain.includes(id) &&
      chain.length < 150, "Cycle or excessive Arc nesting.");
    const item = items.get(id),
      kinds = Object.keys(item.data || {}),
      kind = kinds[0];
    require(kinds.length === 1 &&
      ["tab", "list", "splitView"].includes(
        kind,
      ), "Unsupported Arc item type.");
    const node = {
      id,
      kind,
      title: item.title || "",
      children: item.childrenIds.map((child) => tree(child, [...chain, id])),
    };
    if (kind === "tab") {
      const tab = item.data.tab;
      require(typeof tab?.savedURL === "string" &&
        node.children.length === 0, "Incomplete Arc tab.");
      try {
        require(["https:", "http:", "about:", "file:"].includes(
          new URL(tab.savedURL).protocol,
        ), "Unsupported URL scheme.");
      } catch {
        throw new Error("Unsupported or invalid Arc URL.");
      }
      node.url = tab.savedURL;
      node.title ||= tab.savedTitle || node.url;
      if (node.url.startsWith("file:")) warnings.add("LOCAL_FILES");
    } else {
      node.title ||= kind === "splitView" ? "Arc split view" : "Folder";
      if (kind === "splitView") warnings.add("SPLITS_AS_FOLDERS_OR_TABS");
      if (item.data[kind]?.automaticLiveFolderData != null)
        warnings.add("LIVE_FOLDERS_STATIC");
    }
    return node;
  }
  const profiles = {};
  const result = spaces.map((space) => {
    require(typeof space.title === "string", "Missing Arc space name.");
    const key = profileKey(space.profile),
      profileId = sha256(key);
    if (!profiles[profileId]) {
      const profile = {
        id: profileId,
        name:
          key === "default"
            ? "Arc Default"
            : `Arc Profile ${Object.keys(profiles).length + 1}`,
        essentials: tops.has(key)
          ? items.get(tops.get(key)).childrenIds.map((id) => tree(id))
          : [],
      };
      require(profile.essentials.every(
        (n) => n.kind === "tab",
      ), "Folders in Arc Essentials require an agent-assisted migration.");
      profiles[profileId] = profile;
    }
    const rootPairs = pairs(space.newContainerIDs);
    require(rootPairs.length === 2, "Invalid Arc space sections.");
    const roots = new Map(rootPairs.map(([k, id]) => [Object.keys(k)[0], id]));
    require(roots.has("pinned") &&
      roots.has("unpinned"), "Missing Arc space section.");
    for (const id of roots.values())
      require(items.get(id)?.data?.itemContainer?.containerType?.spaceItems
        ?._0 === space.id, "Invalid Arc space container.");
    const bookmarks = items
      .get(roots.get("pinned"))
      .childrenIds.map((id) => tree(id));
    const tabs = items
      .get(roots.get("unpinned"))
      .childrenIds.map((id) => tree(id));
    const all = flatten([...bookmarks, ...tabs]);
    require(new Set(all.map((n) => n.id)).size ===
      all.length, "Arc item referenced more than once in a space.");
    return {
      id: space.id,
      name: space.title,
      profileId,
      icon: space.customInfo?.iconType?.emoji_v2 || "",
      bookmarks,
      tabs,
    };
  });
  return {
    schema: 1,
    sourceHash: sha256(bytes),
    spaces: result,
    profiles,
    warnings: [...warnings],
  };
}
export function selectPlan(source, choices, inventory) {
  require(Array.isArray(choices?.spaces), "Select at least one space.");
  const targetProfiles = {},
    selected = [],
    usedTargets = new Set();
  const filter = (nodes, ids) =>
    nodes.flatMap((node) => {
      const children = filter(node.children, ids);
      return ids.has(node.id) || children.length ? [{ ...node, children }] : [];
    });
  for (const choice of choices.spaces) {
    const space = source.spaces.find((s) => s.id === choice.id);
    require(space &&
      !selected.some((s) => s.id === space.id), "Invalid space selection.");
    const profileChoice = choices.profiles?.[space.profileId];
    require(profileChoice, "Choose a destination for each Arc profile.");
    const targetProfileId = profileChoice.targetId || null;
    if (targetProfileId)
      require(inventory.profiles.some(
        (p) => p.profileId === targetProfileId && !p.agentOnly,
      ), "Destination profile no longer exists.");
    for (const [id, p] of Object.entries(targetProfiles))
      require(id === space.profileId ||
        !targetProfileId ||
        p.targetId !==
          targetProfileId, "Distinct Arc profiles must stay separate.");
    const sourceProfile = source.profiles[space.profileId],
      essentialIds = new Set(profileChoice.essentials || []);
    require([...essentialIds].every((id) =>
      sourceProfile.essentials.some((n) => n.id === id),
    ), "Unknown Essential selected.");
    const profileName = String(profileChoice.name || sourceProfile.name).trim();
    require(profileName.length > 0 &&
      profileName.length <=
        100, "Profile names must contain 1–100 characters.");
    if (!targetProfileId) {
      const lower = profileName.toLocaleLowerCase();
      require(!inventory.profiles.some(
        (p) => String(p.displayName).toLocaleLowerCase() === lower,
      ), "This profile name already exists. Choose the existing profile or use another name.");
      require(!Object.entries(targetProfiles).some(
        ([id, p]) =>
          id !== space.profileId &&
          !p.targetId &&
          p.name.toLocaleLowerCase() === lower,
      ), "Choose distinct names for new profiles.");
    }
    targetProfiles[space.profileId] = {
      id: space.profileId,
      targetId: targetProfileId,
      name: profileName,
      essentials: sourceProfile.essentials.filter((n) =>
        essentialIds.has(n.id),
      ),
    };
    const name = String(choice.name || "").trim();
    require(name.length > 0 &&
      name.length <= 100, "Space names must contain 1–100 characters.");
    const targetId = choice.targetId || null;
    if (targetId) {
      const target = inventory.spaces.find((s) => s.spaceId === targetId);
      require(target &&
        target.profileId === targetProfileId &&
        !usedTargets.has(
          targetId,
        ), "Choose a distinct destination space in the correct profile.");
      usedTargets.add(targetId);
    }
    const ids = new Set(choice.items || []),
      nodes = flatten([...space.bookmarks, ...space.tabs]);
    require([...ids].every((id) =>
      nodes.some((n) => n.id === id),
    ), "Unknown item selected.");
    const bookmarks = filter(space.bookmarks, ids);
    const tabs = filter(space.tabs, ids);
    const tabMode = choice.tabMode === "open" ? "open" : "bookmarks";
    if (tabMode === "bookmarks" && tabs.length) {
      const folderId = `arc-to-phi:open-tabs:${space.id}`;
      require(!nodes.some(
        (n) => n.id === folderId,
      ), "Reserved Arc item identifier.");
      bookmarks.push({
        id: folderId,
        kind: "list",
        title: "Arc open tabs",
        children: tabs,
      });
    }
    selected.push({
      ...space,
      name,
      targetId,
      theme: [
        "pure",
        "mist",
        "mint",
        "aqua",
        "iris",
        "petal",
        "coral",
        "amber",
      ].includes(choice.theme)
        ? choice.theme
        : "mist",
      tabMode,
      bookmarks,
      tabs: tabMode === "bookmarks" ? [] : tabs,
    });
  }
  require(selected.length > 0, "Select at least one space.");
  const counts = {
    profiles: Object.keys(targetProfiles).length,
    spaces: selected.length,
    essentials: Object.values(targetProfiles).reduce(
      (a, p) => a + p.essentials.length,
      0,
    ),
    bookmarks: selected.reduce(
      (a, s) => a + flatten(s.bookmarks).filter((n) => n.kind === "tab").length,
      0,
    ),
    folders: selected.reduce(
      (a, s) => a + flatten(s.bookmarks).filter((n) => n.kind !== "tab").length,
      0,
    ),
    tabs: selected.reduce(
      (a, s) => a + flatten(s.tabs).filter((n) => n.kind === "tab").length,
      0,
    ),
  };
  return {
    schema: 1,
    sourceHash: source.sourceHash,
    profiles: targetProfiles,
    spaces: selected,
    counts,
    warnings: source.warnings,
  };
}
