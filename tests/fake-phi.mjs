// Stateful test double: checks the migration against a separate in-memory browser model.
export function fakePhi() {
  const state = {
    profiles: [
      { profileId: "existing", displayName: "Existing", agentOnly: false },
    ],
    spaces: [
      {
        spaceId: "existing-space",
        name: "Existing",
        profileId: "existing",
        windowIds: ["win-existing"],
      },
    ],
    bookmarks: {
      "existing-space": [
        {
          guid: "original",
          title: "Keep me",
          url: "https://example.org/",
          children: [],
        },
      ],
    },
    pins: { existing: [] },
    tabs: { "existing-space": [] },
    writes: 0,
  };
  let id = 0;
  const next = () => String(++id);
  const api = {
    listProfiles: async () => structuredClone(state.profiles),
    listSpaces: async () => structuredClone(state.spaces),
    createProfile: async (name) => {
      state.writes++;
      const row = { profileId: "p" + next(), displayName: name };
      state.profiles.push(row);
      state.pins[row.profileId] = [];
      return row;
    },
    createSpace: async (name, options) => {
      state.writes++;
      const row = {
        spaceId: "s" + next(),
        name,
        profileId: options.profile,
        windowIds: [],
      };
      state.spaces.push(row);
      state.bookmarks[row.spaceId] = [];
      state.tabs[row.spaceId] = [];
      return row;
    },
    listPinnedTabs: async ({ profile }) => structuredClone(state.pins[profile]),
    addPinnedTab: async (url, { profile, title, index }) => {
      state.writes++;
      const row = { guid: "pin" + next(), url: new URL(url).href, title };
      state.pins[profile].splice(index, 0, row);
      return row;
    },
    listBookmarks: async ({ space }) => ({
      bookmarks: structuredClone(state.bookmarks[space]),
    }),
    addBookmark: async (url, o) =>
      add(
        { url: new URL(url).href, title: o.title, children: [] },
        o.space,
        o.folder,
        o.index,
      ),
    addBookmarkFolder: async (title, o) =>
      add({ title, children: [] }, o.space, o.parent, o.index),
    activateSpace: async (space) => {
      state.spaces.find((s) => s.spaceId === space).windowIds = [
        "win-" + space,
      ];
    },
    listSpaceTabs: async (space) => structuredClone(state.tabs[space]),
    openSpaceTab: async (space, url) => {
      state.writes++;
      const row = { tabId: next(), url: new URL(url).href };
      state.tabs[space].push(row);
      return row;
    },
  };
  function add(row, space, parent, index) {
    state.writes++;
    const all = (nodes) => nodes.flatMap((n) => [n, ...all(n.children)]);
    const siblings = parent
      ? all(state.bookmarks[space]).find((n) => n.guid === parent).children
      : state.bookmarks[space];
    row.guid = "b" + next();
    siblings.splice(index, 0, row);
    return row;
  }
  return { api, state };
}
