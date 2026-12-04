const token = location.hash.slice(1) || sessionStorage.getItem("arc-phi-token");
if (location.hash) {
  sessionStorage.setItem("arc-phi-token", token);
  history.replaceState(null, "", "/");
}
let lang = localStorage.getItem("arc-phi-language") === "fr" ? "fr" : "en";
let stage = 0,
  source,
  inventory,
  choices,
  plan,
  job,
  state = { runs: [] },
  pending = false;
const $ = (selector) => document.querySelector(selector);
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const flat = (nodes) => nodes.flatMap((n) => [n, ...flat(n.children || [])]);
const words = {
  en: {
    local: "On your computer",
    workflow: "Migration assistant",
    steps: ["Connect", "Customize", "Review & import"],
    aside: "Your browsing data stays on this computer. You choose what moves.",
    footer: "Independent community project. Not affiliated with Arc or Phi.",
    startTitle: "Import from Arc to Phi.",
    startIntro:
      "Choose your spaces, folders and tabs, then review their destinations before importing.",
    sourceTitle: "Start with your Arc sidebar",
    sourceText:
      "Find the installed Windows sidebar, or choose a StorableSidebar.json backup.",
    analyze: "Find my Arc data",
    choose: "Or choose a sidebar file",
    setup: "Prepare Phi",
    setup1: "Open Phi Browser on this computer.",
    setup2: "In Settings → Developer, enable both agent controls:",
    setup3: "Allow agents to control Phi",
    setup4: "Allow agents to operate your Spaces",
    setup5: "For Essentials, select Profile as the pinned-tab scope.",
    connect: "Connect to Phi",
    connecting: "Connecting…",
    localOnly: "Local processing",
    selective: "Selective import",
    noDelete: "Existing data preserved",
    previous: "Previous imports",
    resume: "Resume",
    verify: "Verify",
    customize: "Choose what comes with you.",
    customIntro:
      "Select spaces and individual items. Spaces sharing an Arc profile will also share their Essentials in Phi.",
    profiles: "Profiles & Essentials",
    profilesIntro:
      "Choose one destination per Arc profile. Distinct Arc profiles remain separate.",
    newProfile: "Create a new profile",
    profileName: "New profile name",
    targetProfile: "Destination profile",
    essentials: "Essentials",
    spaces: "Spaces",
    spaceName: "Name for the new space",
    targetSpace: "Destination space",
    newSpace: "Create a new space",
    theme: "Theme for the new space",
    tabMode: "Import selected tabs as",
    tabsAsBookmarks: "Bookmark folder (kept after restart)",
    tabsAsOpen: "Open tabs (Phi session)",
    tabPersistence:
      "Phi may not restore imported open tabs after restarting. Choose a bookmark folder to keep their links.",
    bookmarks: "Bookmarks",
    tabs: "Open tabs",
    all: "All",
    none: "None",
    empty: "No items in this section.",
    selected: "spaces selected",
    itemsSelected: "items selected",
    review: "Review import",
    back: "Back",
    new: "New",
    existing: "Existing",
    reviewTitle: "Check your import.",
    reviewIntro:
      "Review the destinations and counts. Import starts only when you confirm below.",
    destination: "Phi destination",
    sourceSpace: "Arc space",
    profile: "Profile",
    folders: "Folders",
    notesTitle: "Before you import",
    notes: [
      "Existing spaces are kept. Selected bookmarks and Essentials are appended; matching existing links are not deduplicated.",
      "Existing destination spaces keep their names, icons and themes. New spaces use your chosen name and theme.",
      "Split bookmarks become folders; open splits become separate tabs. Dynamic folders become static.",
      "Cookies, passwords, history and extensions are not transferred.",
      "Opening tabs may switch Phi spaces and load pages. Sign-ins are not transferred.",
    ],
    confirm: "I have reviewed the plan and want to add these items to Phi.",
    import: "Import to Phi",
    demo: "Demo · no changes to Phi",
    demoNote: "This is a fictional example. Import is disabled in demo mode.",
    running: "Import in progress.",
    runningIntro:
      "Keep Phi and this window open. The local journal records each confirmed creation.",
    completed: "objects recorded",
    done: "Your import is verified.",
    doneIntro:
      "The selected objects were read back from Phi and compared with the plan. You can verify again after restarting Phi.",
    failed: "This import needs attention.",
    retry: "Resume this import",
    again: "Verify again",
    restart: "Start another import",
    runLabel: "Local run",
    wait: "Please wait…",
    planned: "Prepared, not imported",
    "in-progress": "Import started",
    "verification-failed": "Verification failed",
    verified: "Verified",
    "needs-review": "Needs review",
    report:
      "Plans, journals and reports are saved under private/runs in the project folder. Never attach them to a public issue.",
    fileRead: "Could not read the selected file.",
    selectionEmpty: "Select at least one space.",
    sourceChanged: "Selection changed. Review a new plan.",
    loading: "Loading…",
  },
  fr: {
    local: "Sur votre ordinateur",
    workflow: "Assistant de migration",
    steps: ["Connecter", "Personnaliser", "Vérifier et importer"],
    aside:
      "Vos données de navigation restent sur cet ordinateur. Vous choisissez quoi transférer.",
    footer:
      "Projet communautaire indépendant, sans affiliation avec Arc ou Phi.",
    startTitle: "Importer d’Arc vers Phi.",
    startIntro:
      "Choisissez vos espaces, dossiers et onglets, puis vérifiez leurs destinations avant l’import.",
    sourceTitle: "Commencez par votre barre latérale Arc",
    sourceText:
      "Recherchez les données Windows installées ou choisissez une sauvegarde StorableSidebar.json.",
    analyze: "Rechercher mes données Arc",
    choose: "Ou choisir un fichier de barre latérale",
    setup: "Préparer Phi",
    setup1: "Ouvrez Phi Browser sur cet ordinateur.",
    setup2: "Dans Settings → Developer, activez les deux contrôles :",
    setup3: "Allow agents to control Phi",
    setup4: "Allow agents to operate your Spaces",
    setup5:
      "Pour les Essentiels, choisissez la portée Profile des onglets épinglés.",
    connect: "Se connecter à Phi",
    connecting: "Connexion…",
    localOnly: "Traitement local",
    selective: "Import au choix",
    noDelete: "Données existantes conservées",
    previous: "Imports précédents",
    resume: "Reprendre",
    verify: "Vérifier",
    customize: "Choisissez ce qui vous accompagne.",
    customIntro:
      "Sélectionnez les espaces et les éléments. Les espaces liés au même profil Arc partageront aussi leurs Essentiels dans Phi.",
    profiles: "Profils et Essentiels",
    profilesIntro:
      "Une destination par profil Arc. Les profils Arc distincts restent séparés.",
    newProfile: "Créer un nouveau profil",
    profileName: "Nom du nouveau profil",
    targetProfile: "Profil de destination",
    essentials: "Essentiels",
    spaces: "Espaces",
    spaceName: "Nom du nouvel espace",
    targetSpace: "Espace de destination",
    newSpace: "Créer un nouvel espace",
    theme: "Thème du nouvel espace",
    tabMode: "Importer les onglets choisis comme",
    tabsAsBookmarks: "Dossier de favoris (conservé après redémarrage)",
    tabsAsOpen: "Onglets ouverts (session Phi)",
    tabPersistence:
      "Phi peut ne pas restaurer les onglets importés après redémarrage. Choisissez un dossier de favoris pour conserver les liens.",
    bookmarks: "Favoris",
    tabs: "Onglets ouverts",
    all: "Tout",
    none: "Aucun",
    empty: "Aucun élément dans cette section.",
    selected: "espaces sélectionnés",
    itemsSelected: "éléments sélectionnés",
    review: "Vérifier le plan",
    back: "Retour",
    new: "Nouveau",
    existing: "Existant",
    reviewTitle: "Vérifiez votre import.",
    reviewIntro:
      "Vérifiez les destinations et les quantités. L’import démarre uniquement après votre confirmation.",
    destination: "Destination Phi",
    sourceSpace: "Espace Arc",
    profile: "Profil",
    folders: "Dossiers",
    notesTitle: "Avant d’importer",
    notes: [
      "Les espaces existants sont conservés. Les favoris et Essentiels choisis sont ajoutés à la suite, sans dédoublonner les liens déjà présents.",
      "Les espaces de destination existants conservent leurs noms, icônes et thèmes. Vos choix s’appliquent aux nouveaux espaces.",
      "Les favoris en vue partagée deviennent des dossiers ; les vues partagées ouvertes deviennent des onglets séparés. Les dossiers dynamiques deviennent statiques.",
      "Cookies, mots de passe, historique et extensions ne sont pas transférés.",
      "L’ouverture des onglets peut changer l’espace affiché et charger les pages. Les connexions ne sont pas transférées.",
    ],
    confirm: "J’ai vérifié le plan et je souhaite ajouter ces éléments à Phi.",
    import: "Importer dans Phi",
    demo: "Démo · aucune modification de Phi",
    demoNote:
      "Ces données sont fictives. L’import est désactivé en mode démonstration.",
    running: "Import en cours.",
    runningIntro:
      "Gardez Phi et cette fenêtre ouverts. Le journal local enregistre chaque création confirmée.",
    completed: "objets enregistrés",
    done: "Votre import a été vérifié.",
    doneIntro:
      "Les éléments sélectionnés ont été relus dans Phi et comparés au plan. Vous pouvez vérifier à nouveau après un redémarrage de Phi.",
    failed: "Cet import demande votre attention.",
    retry: "Reprendre cet import",
    again: "Vérifier à nouveau",
    restart: "Démarrer un autre import",
    runLabel: "Exécution locale",
    wait: "Veuillez patienter…",
    planned: "Préparé, non importé",
    "in-progress": "Import commencé",
    "verification-failed": "Échec de vérification",
    verified: "Vérifié",
    "needs-review": "À examiner",
    report:
      "Plans, journaux et rapports sont dans private/runs dans le dossier du projet. Ne les joignez jamais à une issue publique.",
    fileRead: "Impossible de lire ce fichier.",
    selectionEmpty: "Sélectionnez au moins un espace.",
    sourceChanged: "La sélection a changé. Vérifiez un nouveau plan.",
    loading: "Chargement…",
  },
};
const t = (key) => words[lang][key] || key;
async function api(route, input) {
  const response = await fetch("/api/" + route, {
    method: input === undefined ? "GET" : "POST",
    headers: {
      "X-Arc-Phi-Token": token || "",
      "Content-Type": "application/json",
    },
    ...(input === undefined ? {} : { body: JSON.stringify(input) }),
  });
  const value = await response.json();
  if (!response.ok)
    throw Object.assign(new Error(value.error), { status: response.status });
  return value;
}
function notice(message = "") {
  $("#notice").textContent = message;
  $("#notice").hidden = !message;
}
async function action(fn) {
  if (pending) return;
  pending = true;
  notice();
  document.querySelectorAll("button").forEach((b) => (b.disabled = true));
  try {
    await fn();
  } catch (e) {
    notice(e.message);
  } finally {
    pending = false;
    document.querySelectorAll("button").forEach((b) => (b.disabled = false));
    syncConfirmation();
  }
}
function initializeChoices() {
  choices = {
    profiles: Object.fromEntries(
      Object.values(source.profiles).map((p) => [
        p.id,
        {
          name: p.name,
          targetId: "",
          essentials: p.essentials.map((n) => n.id),
        },
      ]),
    ),
    spaces: source.spaces.map((s) => ({
      id: s.id,
      enabled: true,
      name: s.name,
      targetId: "",
      theme: "mist",
      tabMode: "bookmarks",
      items: flat(s.bookmarks).map((n) => n.id),
    })),
  };
}
function options(rows, idKey, nameKey, selected, first) {
  return (
    `<option value="">${esc(first)}</option>` +
    rows
      .map(
        (row) =>
          `<option value="${esc(row[idKey])}" ${row[idKey] === selected ? "selected" : ""}>${esc(row[nameKey] || row[idKey])}</option>`,
      )
      .join("")
  );
}
function nodeTree(nodes, selected, owner, category, root = true) {
  if (!nodes.length) return `<p class="empty">${t("empty")}</p>`;
  return `<ul class="tree ${root ? "root" : ""}">${nodes.map((n) => `<li><label class="checkbox-label"><input type="checkbox" data-node="${esc(n.id)}" data-owner="${esc(owner)}" data-category="${category}" ${selected.includes(n.id) ? "checked" : ""}><span class="node-title">${n.kind !== "tab" ? "▱ " : ""}${esc(n.title)}</span></label>${n.url ? `<span class="node-url">${esc(n.url)}</span>` : ""}${n.children.length ? nodeTree(n.children, selected, owner, category, false) : ""}</li>`).join("")}</ul>`;
}
function category(nodes, selected, owner, kind, title) {
  return `<div class="tree-toolbar"><h3>${t(title)} <span class="small">(${flat(nodes).filter((n) => n.kind === "tab").length})</span></h3><button class="text-button" data-bulk="all" data-owner="${esc(owner)}" data-category="${kind}">${t("all")}</button><button class="text-button" data-bulk="none" data-owner="${esc(owner)}" data-category="${kind}">${t("none")}</button></div><div class="tree-container">${nodeTree(nodes, selected, owner, kind)}</div>`;
}
function render() {
  document.documentElement.lang = lang;
  $("#language").textContent = lang === "en" ? "FR" : "EN";
  $("#local-badge").textContent = state.demo ? t("demo") : t("local");
  $("#workflow-label").textContent = t("workflow");
  $("#aside-note").textContent = t("aside");
  $("#footer-text").textContent = t("footer");
  $("#steps").innerHTML = t("steps")
    .map(
      (label, i) =>
        `<div class="step ${Math.min(stage, 2) === i ? "active" : i < stage ? "done" : ""}"><b>${i < stage ? "✓" : i + 1}</b>${esc(label)}</div>`,
    )
    .join("");
  if (stage === 0) renderStart();
  else if (stage === 1) renderSelection();
  else if (stage === 2) renderReview();
  else renderProgress();
}
function renderStart() {
  $("#workspace").innerHTML =
    `<p class="eyebrow">Arc → Phi ${state.demo ? " / DEMO" : ""}</p><h1>${t("startTitle")}</h1><p class="intro">${t("startIntro")}</p><section class="source-block"><div class="source-mark">↗</div><div class="source-body"><h2>${t("sourceTitle")}</h2><p class="small">${t("sourceText")}</p><button class="primary" data-action="scan">${t("analyze")}</button><div><label class="file-label small">${t("choose")}<br><input id="source-file" type="file" accept=".json,application/json" aria-label="${t("choose")}"></label></div></div></section><div class="feature-list"><span>${t("localOnly")}</span><span>${t("selective")}</span><span>${t("noDelete")}</span></div><section class="section setup"><h2><span class="number">01</span>${t("setup")}</h2><ol class="setup-list"><li>${t("setup1")}</li><li>${t("setup2")}<br><strong>${t("setup3")}</strong><br><strong>${t("setup4")}</strong></li><li>${t("setup5")}</li></ol>${source ? `<button class="secondary" data-action="connect">${t("connect")}</button>` : ""}</section>${state.runs.length ? `<section class="section"><h2>${t("previous")}</h2>${state.runs.map((run) => `<div class="run"><span class="small">${esc(new Date(run.at).toLocaleString(lang))} · ${run.counts.spaces} ${t("spaces")}<br>${esc(t(run.status))}</span>${run.started ? `<button class="quiet" data-run="${run.id}" data-mode="apply">${t("resume")}</button><button class="quiet" data-run="${run.id}" data-mode="verify">${t("verify")}</button>` : ""}</div>`).join("")}</section>` : ""}`;
}
function renderSelection() {
  $("#workspace").innerHTML =
    `<p class="eyebrow">Arc → Phi</p><h1>${t("customize")}</h1><p class="intro">${t("customIntro")}</p><section class="section"><h2>${t("profiles")}</h2><p class="small">${t("profilesIntro")}</p>${Object.values(
      source.profiles,
    )
      .map((p) => {
        const c = choices.profiles[p.id];
        return `<div class="profile"><div class="profile-heading"><h3>${esc(p.name)}</h3><span class="tag">${source.spaces.filter((s) => s.profileId === p.id).length} ${t("spaces")}</span></div><div class="fields"><label>${t("targetProfile")}<select data-profile="${p.id}" data-field="targetId">${options(
          inventory.profiles.filter((p) => !p.agentOnly),
          "profileId",
          "displayName",
          c.targetId,
          t("newProfile"),
        )}</select></label><label>${t("profileName")}<input maxlength="100" data-profile="${p.id}" data-field="name" value="${esc(c.name)}" ${c.targetId ? "disabled" : ""}></label></div><details><summary>${t("essentials")} (${p.essentials.length})</summary>${category(p.essentials, c.essentials, p.id, "essentials", "essentials")}</details></div>`;
      })
      .join(
        "",
      )}</section><section class="section"><div class="section-head"><h2>${t("spaces")}</h2><div><button class="text-button" data-action="all-spaces">${t("all")}</button> <button class="text-button" data-action="no-spaces">${t("none")}</button></div></div>${source.spaces
      .map((s) => {
        const c = choices.spaces.find((x) => x.id === s.id),
          p = choices.profiles[s.profileId];
        return `<article class="space ${c.enabled ? "" : "unselected"}" data-space-container="${esc(s.id)}"><div class="space-heading"><input type="checkbox" data-space="${esc(s.id)}" data-field="enabled" aria-label="${esc(s.name)}" ${c.enabled ? "checked" : ""}><span class="space-icon">${esc(s.icon || "◈")}</span><span class="space-title">${esc(s.name)}</span><span class="small">${esc(source.profiles[s.profileId].name)}</span></div><div class="space-body"><div class="fields"><label>${t("targetSpace")}<select data-space="${esc(s.id)}" data-field="targetId">${options(
          inventory.spaces.filter((row) => row.profileId === p.targetId),
          "spaceId",
          "name",
          c.targetId,
          t("newSpace"),
        )}</select></label><label>${t("spaceName")}<input data-space="${esc(s.id)}" data-field="name" maxlength="100" value="${esc(c.name)}" ${c.targetId ? "disabled" : ""}></label><label>${t("theme")}<select data-space="${esc(s.id)}" data-field="theme" ${c.targetId ? "disabled" : ""}>${["mist", "pure", "mint", "aqua", "iris", "petal", "coral", "amber"].map((theme) => `<option ${theme === c.theme ? "selected" : ""}>${theme}</option>`).join("")}</select></label></div><details><summary>${t("bookmarks")} (${flat(s.bookmarks).filter((n) => n.kind === "tab").length})</summary>${category(s.bookmarks, c.items, s.id, "bookmarks", "bookmarks")}</details><details><summary>${t("tabs")} (${flat(s.tabs).filter((n) => n.kind === "tab").length})</summary><div class="fields"><label>${t("tabMode")}<select data-space="${esc(s.id)}" data-field="tabMode"><option value="bookmarks" ${c.tabMode === "bookmarks" ? "selected" : ""}>${t("tabsAsBookmarks")}</option><option value="open" ${c.tabMode === "open" ? "selected" : ""}>${t("tabsAsOpen")}</option></select></label></div><p class="small">${t("tabPersistence")}</p>${category(s.tabs, c.items, s.id, "tabs", "tabs")}</details></div></article>`;
      })
      .join(
        "",
      )}</section><div class="summary-bar"><div><p id="selection-total"></p><small>${state.demo ? t("demoNote") : t("noDelete")}</small></div><button class="primary" data-action="review">${t("review")} →</button></div>`;
  updateTotal();
}
function updateTotal() {
  const enabled = choices.spaces.filter((s) => s.enabled),
    profiles = new Set(
      enabled.map((s) => source.spaces.find((x) => x.id === s.id).profileId),
    );
  const count =
    enabled.reduce((a, s) => a + s.items.length, 0) +
    [...profiles].reduce(
      (a, id) => a + choices.profiles[id].essentials.length,
      0,
    );
  $("#selection-total").textContent =
    `${enabled.length} ${t("selected")} · ${count} ${t("itemsSelected")}`;
}
function countsHtml(counts) {
  return `<div class="count-strip">${Object.entries(counts)
    .map(
      ([key, value]) =>
        `<div><strong>${value}</strong><span>${key === "profiles" ? (lang === "en" ? "Profiles" : "Profils") : t(key)}</span></div>`,
    )
    .join("")}</div>`;
}
function renderReview() {
  $("#workspace").innerHTML =
    `<p class="eyebrow">Arc → Phi</p><h1>${t("reviewTitle")}</h1><p class="intro">${t("reviewIntro")}</p>${countsHtml(plan.counts)}<table class="review-table"><thead><tr><th>${t("sourceSpace")}</th><th>${t("destination")}</th><th>${t("profile")}</th></tr></thead><tbody>${plan.spaces.map((s) => `<tr><td>${esc(source.spaces.find((x) => x.id === s.id).name)}</td><td>${esc(s.targetId ? inventory.spaces.find((x) => x.spaceId === s.targetId)?.name : s.name)} <span class="small">· ${s.targetId ? t("existing") : t("new")}</span></td><td>${esc(plan.profiles[s.profileId].targetId ? inventory.profiles.find((p) => p.profileId === plan.profiles[s.profileId].targetId)?.displayName : plan.profiles[s.profileId].name)}</td></tr>`).join("")}</tbody></table><p class="small">${t("tabPersistence")}</p><h3>${t("notesTitle")}</h3><ul class="notes">${t(
      "notes",
    )
      .map((note) => `<li>${esc(note)}</li>`)
      .join(
        "",
      )}</ul><div class="confirmation"><label class="checkbox-label"><input type="checkbox" id="confirm-import" ${state.demo ? "disabled" : ""}>${t("confirm")}</label></div>${state.demo ? `<p class="small">${t("demoNote")}</p>` : ""}<div class="actions"><button class="secondary" data-action="back">← ${t("back")}</button><button class="primary" id="import-button" data-action="import" disabled>${t("import")} →</button></div><p class="small">${t("report")}</p>`;
}
function syncConfirmation() {
  if ($("#import-button"))
    $("#import-button").disabled =
      pending || !!state.demo || !$("#confirm-import")?.checked;
}
function renderProgress() {
  const running = job?.status === "running",
    done = job?.status === "complete";
  $("#workspace").innerHTML =
    `<p class="eyebrow">Arc → Phi</p>${done ? '<div class="complete-mark">✓</div>' : ""}<h1>${t(running ? "running" : done ? "done" : "failed")}</h1><p class="intro">${t(running ? "runningIntro" : done ? "doneIntro" : "report")}</p>${running ? '<div class="progress-track running" role="progressbar" aria-label="Import in progress"></div>' : ""}<p class="small">${job?.completed || 0} ${t("completed")}</p>${job?.error ? `<p class="small">${esc(job.error)}</p>` : ""}<p class="small">${t("runLabel")} : ${esc(job?.runId || plan?.id)}</p>${!running ? `<div class="actions"><button class="primary" data-action="${done ? "verify" : "resume"}">${t(done ? "again" : "retry")}</button><button class="secondary" data-action="restart">${t("restart")}</button></div>` : ""}<p class="small">${t("report")}</p>`;
}
async function connect() {
  inventory = await api("connect", {});
  if (source) {
    if (!choices) initializeChoices();
    stage = 1;
  }
  render();
}
async function scan(input = {}) {
  source = await api("scan", input);
  choices = null;
  render();
  await connect();
}
async function begin(id, mode = "apply", confirmed = false) {
  const started = await api(mode, { id, confirmed });
  stage = 3;
  job = { id: started.id, runId: id, status: "running", completed: 0 };
  render();
  poll();
}
async function poll() {
  try {
    job = await api("job?id=" + job.id);
    render();
    if (job.status === "running") setTimeout(poll, 1200);
    else {
      state = await api("state");
    }
  } catch (e) {
    notice(e.message);
    if ([403, 404].includes(e.status)) {
      job.status = "failed";
      job.error = e.message;
      render();
      return;
    }
    setTimeout(poll, 3000);
  }
}
$("#language").addEventListener("click", () => {
  lang = lang === "en" ? "fr" : "en";
  localStorage.setItem("arc-phi-language", lang);
  render();
});
$("#workspace").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.run)
    return action(() => begin(button.dataset.run, button.dataset.mode));
  if (button.dataset.bulk) {
    const { owner, category } = button.dataset,
      selected =
        category === "essentials"
          ? choices.profiles[owner].essentials
          : choices.spaces.find((s) => s.id === owner).items;
    const nodes =
      category === "essentials"
        ? source.profiles[owner].essentials
        : source.spaces.find((s) => s.id === owner)[category];
    const ids = flat(nodes).map((n) => n.id),
      values = new Set(selected);
    ids.forEach((id) =>
      button.dataset.bulk === "all" ? values.add(id) : values.delete(id),
    );
    selected.splice(0, selected.length, ...values);
    document.querySelectorAll("input[data-node]").forEach((input) => {
      if (
        input.dataset.owner === owner &&
        input.dataset.category === category
      ) {
        input.checked = values.has(input.dataset.node);
        input.indeterminate = false;
      }
    });
    updateTotal();
    return;
  }
  const cmd = button.dataset.action;
  if (cmd === "all-spaces" || cmd === "no-spaces") {
    choices.spaces.forEach((s) => (s.enabled = cmd === "all-spaces"));
    render();
    return;
  }
  if (cmd === "back") {
    stage = 1;
    render();
    return;
  }
  if (cmd === "restart")
    return action(async () => {
      state = await api("state");
      stage = 0;
      source = null;
      choices = null;
      render();
    });
  action(async () => {
    if (cmd === "scan") await scan();
    if (cmd === "connect") await connect();
    if (cmd === "review") {
      plan = await api("plan", {
        profiles: choices.profiles,
        spaces: choices.spaces.filter((s) => s.enabled),
      });
      stage = 2;
      render();
      window.scrollTo(0, 0);
    }
    if (cmd === "import" && $("#confirm-import").checked && !state.demo)
      await begin(plan.id, "apply", true);
    if (cmd === "resume" || cmd === "verify")
      await begin(job.runId, cmd === "verify" ? "verify" : "apply");
  });
});
$("#workspace").addEventListener("input", (event) => {
  const el = event.target;
  if (el.dataset.field === "name") {
    if (el.dataset.space)
      choices.spaces.find((s) => s.id === el.dataset.space).name = el.value;
    else if (el.dataset.profile)
      choices.profiles[el.dataset.profile].name = el.value;
  }
});
$("#workspace").addEventListener("change", (event) => {
  const el = event.target;
  if (el.id === "source-file" && el.files[0])
    return action(async () => {
      if (el.files[0].size > 64 * 1024 * 1024)
        throw new Error("Maximum file size: 64 MB.");
      await scan({ contents: await el.files[0].text() });
    });
  if (el.id === "confirm-import") return syncConfirmation();
  if (el.dataset.profile) {
    const c = choices.profiles[el.dataset.profile];
    c[el.dataset.field] = el.value;
    if (el.dataset.field === "targetId") {
      source.spaces
        .filter((s) => s.profileId === el.dataset.profile)
        .forEach(
          (s) => (choices.spaces.find((c) => c.id === s.id).targetId = ""),
        );
      render();
    }
    return;
  }
  if (el.dataset.space) {
    const c = choices.spaces.find((s) => s.id === el.dataset.space);
    c[el.dataset.field] = el.type === "checkbox" ? el.checked : el.value;
    if (["enabled", "targetId"].includes(el.dataset.field)) render();
    return;
  }
  if (el.dataset.node) {
    const { owner, category } = el.dataset,
      selected =
        category === "essentials"
          ? choices.profiles[owner].essentials
          : choices.spaces.find((s) => s.id === owner).items;
    const nodes =
      category === "essentials"
        ? source.profiles[owner].essentials
        : source.spaces.find((s) => s.id === owner)[category];
    const node = flat(nodes).find((n) => n.id === el.dataset.node),
      ids = flat([node]).map((n) => n.id),
      values = new Set(selected);
    ids.forEach((id) => (el.checked ? values.add(id) : values.delete(id)));
    // Keep only containers with selected descendants, except deliberately selected empty folders.
    function reconcile(nodes) {
      for (const n of nodes) {
        reconcile(n.children);
        if (n.children.length) {
          const children = flat(n.children);
          if (children.some((c) => values.has(c.id))) values.add(n.id);
          else values.delete(n.id);
        }
      }
    }
    reconcile(nodes);
    selected.splice(0, selected.length, ...values);
    document.querySelectorAll("input[data-node]").forEach((input) => {
      if (
        input.dataset.owner === owner &&
        input.dataset.category === category
      ) {
        input.checked = values.has(input.dataset.node);
        const n = flat(nodes).find((n) => n.id === input.dataset.node);
        input.indeterminate =
          !!n?.children.length &&
          flat(n.children).some((c) => values.has(c.id)) &&
          flat(n.children).some((c) => !values.has(c.id));
      }
    });
    updateTotal();
  }
});
render();
action(async () => {
  state = await api("state");
  if (state.activeJob) {
    job = state.activeJob;
    stage = 3;
    poll();
  }
  render();
});
