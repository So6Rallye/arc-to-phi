// Entirely fictional Swift-Codable-style Arc document, never derived from user browsing data.
export function fixture() {
  const defaultProfile = { default: true },
    otherProfile = {
      custom: {
        _0: { directoryBasename: "Profile 2", machineID: "fictional-machine" },
      },
    };
  const items = [];
  function add(id, parentID, data, childrenIds = [], title = "") {
    items.push(id, {
      id,
      parentID,
      data,
      childrenIds,
      ...(title ? { title } : {}),
    });
  }
  const tab = (id, parent, title, slug) =>
    add(id, parent, {
      tab: { savedURL: `https://example.com/${slug}`, savedTitle: title },
    });
  add(
    "essential-root-a",
    null,
    { itemContainer: { containerType: { topApps: { _0: defaultProfile } } } },
    ["mail", "calendar"],
  );
  tab("mail", "essential-root-a", "Mail", "mail");
  tab("calendar", "essential-root-a", "Calendar", "calendar");
  add(
    "essential-root-b",
    null,
    { itemContainer: { containerType: { topApps: { _0: otherProfile } } } },
    ["design"],
  );
  tab("design", "essential-root-b", "Design library", "design");
  const spaces = [];
  for (const [id, title, profile, icon] of [
    ["personal", "Personal", defaultProfile, "🌿"],
    ["reading", "Reading", defaultProfile, "📚"],
    ["work", "Work", otherProfile, "✳️"],
  ]) {
    spaces.push(id, {
      id,
      title,
      profile,
      customInfo: { iconType: { emoji_v2: icon } },
      newContainerIDs: [
        { pinned: {} },
        `${id}-pinned`,
        { unpinned: {} },
        `${id}-open`,
      ],
    });
    add(
      `${id}-pinned`,
      null,
      { itemContainer: { containerType: { spaceItems: { _0: id } } } },
      [`${id}-folder`, `${id}-home`],
    );
    add(
      `${id}-folder`,
      `${id}-pinned`,
      { list: {} },
      [`${id}-docs`, `${id}-nested`],
      "Resources",
    );
    tab(`${id}-docs`, `${id}-folder`, "Documentation", `${id}/docs`);
    add(
      `${id}-nested`,
      `${id}-folder`,
      { list: {} },
      [`${id}-reference`],
      "Reference",
    );
    tab(
      `${id}-reference`,
      `${id}-nested`,
      "Getting started",
      `${id}/getting-started`,
    );
    tab(`${id}-home`, `${id}-pinned`, "Start page", `${id}/home`);
    add(
      `${id}-open`,
      null,
      { itemContainer: { containerType: { spaceItems: { _0: id } } } },
      [`${id}-today`],
    );
    tab(`${id}-today`, `${id}-open`, "Today", `${id}/today`);
  }
  return {
    version: 1,
    sidebar: {
      containers: [
        { global: {} },
        {
          spaces,
          items,
          topAppsContainerIDs: [
            defaultProfile,
            "essential-root-a",
            otherProfile,
            "essential-root-b",
          ],
        },
      ],
    },
    firebaseSyncState: {
      syncData: { orderedSpaceIDs: { value: ["personal", "reading", "work"] } },
    },
  };
}
