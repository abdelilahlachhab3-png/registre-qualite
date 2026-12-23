const CURRENT_YEAR = new Date().getFullYear();
const MODULES = {
  itn: {
    code: "ITN",
    path: "/",
    recordLabel: "fiche ITN",
    recordLabelPlural: "fiches ITN",
    emptyLabel: "Aucun numéro ITN enregistré. Réservez des codes ou créez la première fiche pour lancer la numérotation.",
    exportSlug: "itn",
    placeholderPrefix: "QT230201-GSS-QA-ITN-01417",
  },
  rir: {
    code: "RIR",
    path: "/rir",
    recordLabel: "fiche RIR",
    recordLabelPlural: "fiches RIR",
    emptyLabel: "Aucun numéro RIR enregistré. Réservez des codes ou créez la première fiche pour lancer la numérotation.",
    exportSlug: "rir",
    placeholderPrefix: "QT230201-GSS-QA-RIR-01417",
  },
  mrr: {
    code: "MRR",
    path: "/mrr",
    recordLabel: "fiche MRR",
    recordLabelPlural: "fiches MRR",
    emptyLabel: "Aucun numéro MRR enregistré. Réservez des codes ou créez la première fiche pour lancer la numérotation.",
    exportSlug: "mrr",
    placeholderPrefix: "QT230201-GSS-QA-MRR-01417",
  },
  ncr: {
    code: "NCR",
    path: "/ncr",
    recordLabel: "fiche NCR",
    recordLabelPlural: "fiches NCR",
    emptyLabel: "Aucun numéro NCR enregistré. Réservez des codes ou créez la première fiche pour lancer la numérotation.",
    exportSlug: "ncr",
    placeholderPrefix: "QT230201-GSS-QA-NCR-01417",
  },
  qor: {
    code: "QOR",
    path: "/qor",
    recordLabel: "fiche QOR",
    recordLabelPlural: "fiches QOR",
    emptyLabel: "Aucun numéro QOR enregistré. Réservez des codes ou créez la première fiche pour lancer la numérotation.",
    exportSlug: "qor",
    placeholderPrefix: "QT230201-GSS-QA-QOR-01417",
  },
};
const MODULE_KEYS = Object.keys(MODULES);
const DEFAULT_MODULE_KEY = "itn";
// Nombre de fiches dessinees a la fois : tout afficher bloque les telephones.
const ROWS_PER_PAGE = 50;

function createDefaultFilters() {
  return { query: "", status: "all", owner: "all", year: "all" };
}

const state = {
  currentModule: getModuleFromPath(),
  records: [],
  visibleRows: ROWS_PER_PAGE,
  // Fiches cochees pour la suppression groupee (administrateur seulement).
  selectedIds: new Set(),
  lastSelectedIndex: null,
  recordsStamp: null,
  reusableRecords: [],
  ownerOptions: [],
  users: [],
  editingId: null,
  editingUserId: null,
  currentUser: null,
  settings: {
    prefix: MODULES[getModuleFromPath()].placeholderPrefix,
    nextNumber: "",
    nextFreshSerial: null,
    usingReservedNumber: false,
  },
  // Chaque module garde sa propre recherche et ses propres filtres.
  filtersByModule: Object.fromEntries(MODULE_KEYS.map((key) => [key, createDefaultFilters()])),
  summary: null,
  lastSyncLabel: "",
};
state.filters = state.filtersByModule[state.currentModule];

const statusLabels = {
  draft: "Brouillon",
  in_review: "En validation",
  approved: "Validée",
  reserved: "Réservée",
  unused: "Non utilisé",
  archived: "Archivée",
};
const STATUS_ORDER = ["in_review", "draft", "approved", "reserved", "unused", "archived"];

const roleLabels = {
  viewer: "Lecteur",
  editor: "Éditeur",
  admin: "Administrateur",
};

const elements = {
  authScreen: document.querySelector("#auth-screen"),
  appShell: document.querySelector("#app-shell"),
  loginForm: document.querySelector("#login-form"),
  loginUsername: document.querySelector("#login-username"),
  loginPassword: document.querySelector("#login-password"),
  authFeedback: document.querySelector("#auth-feedback"),
  passwordForm: document.querySelector("#password-form"),
  passwordWarning: document.querySelector("#password-warning"),
  passwordWarningButton: document.querySelector("#password-warning-button"),
  currentPassword: document.querySelector("#current-password"),
  newPassword: document.querySelector("#new-password"),
  confirmPassword: document.querySelector("#confirm-password"),
  currentUserName: document.querySelector("#current-user-name"),
  currentUserRole: document.querySelector("#current-user-role"),
  userAvatar: document.querySelector("#user-avatar"),
  userMenuButton: document.querySelector("#user-menu-button"),
  userMenuPanel: document.querySelector("#user-menu-panel"),
  logoutButton: document.querySelector("#logout-button"),
  moduleTabs: [...document.querySelectorAll(".module-tab")],
  moduleEyebrow: document.querySelector("#module-eyebrow"),
  moduleTitle: document.querySelector("#module-title"),
  settingsTitle: document.querySelector("#settings-title"),
  reserveTitle: document.querySelector("#reserve-title"),
  recordsTitle: document.querySelector("#records-title"),
  recordsWrapper: document.querySelector("#records-wrapper"),
  selectPage: document.querySelector("#select-page"),
  selectionBar: document.querySelector("#selection-bar"),
  selectionCount: document.querySelector("#selection-count"),
  selectAllRecordsButton: document.querySelector("#select-all-records"),
  clearSelectionButton: document.querySelector("#clear-selection"),
  deleteSelectedButton: document.querySelector("#delete-selected"),
  userForm: document.querySelector("#user-form"),
  userFormTitle: document.querySelector("#user-form-title"),
  userFormHint: document.querySelector("#user-form-hint"),
  userPasswordField: document.querySelector("#user-password-field"),
  userActiveField: document.querySelector("#user-active-field"),
  userSubmitButton: document.querySelector("#user-submit-button"),
  userCancelButton: document.querySelector("#user-cancel-button"),
  usersBody: document.querySelector("#users-body"),
  userRowTemplate: document.querySelector("#user-row-template"),
  quickReserveForm: document.querySelector("#quick-reserve-form"),
  quickReserveCount: document.querySelector("#quick-reserve-count"),
  quickReservePreferredField: document.querySelector("#quick-reserve-preferred-field"),
  quickReservePreferredList: document.querySelector("#quick-reserve-preferred-list"),
  quickReservePreview: document.querySelector("#quick-reserve-preview"),
  quickReserveButton: document.querySelector("#quick-reserve-button"),
  newRecordButton: document.querySelector("#new-record-button"),
  openReserveButton: document.querySelector("#open-reserve-button"),
  form: document.querySelector("#record-form"),
  formTitle: document.querySelector("#form-title"),
  submitButton: document.querySelector("#submit-button"),
  resetButton: document.querySelector("#reset-form"),
  refreshButton: document.querySelector("#refresh-button"),
  prefixInput: document.querySelector("#prefix-input"),
  savePrefixButton: document.querySelector("#save-prefix"),
  numberPreviewLabel: document.querySelector("#number-preview-label"),
  numberPreview: document.querySelector("#number-preview"),
  liveNumber: document.querySelector("#live-number"),
  liveNumberLabel: document.querySelector("#live-number-label"),
  syncStatus: document.querySelector("#sync-status"),
  feedback: document.querySelector("#feedback"),
  totalCount: document.querySelector("#total-count"),
  yearCount: document.querySelector("#year-count"),
  nextNumberLabel: document.querySelector("#next-number-label"),
  nextNumber: document.querySelector("#next-number"),
  reviewCount: document.querySelector("#review-count"),
  unusedCount: document.querySelector("#unused-count"),
  recordsBody: document.querySelector("#records-body"),
  rowTemplate: document.querySelector("#row-template"),
  emptyState: document.querySelector("#empty-state"),
  loadMore: document.querySelector("#load-more"),
  loadMoreText: document.querySelector("#load-more-text"),
  loadMoreButton: document.querySelector("#load-more-button"),
  exportButton: document.querySelector("#export-button"),
  searchInput: document.querySelector("#search-input"),
  statusFilter: document.querySelector("#status-filter"),
  ownerFilter: document.querySelector("#owner-filter"),
  yearFilter: document.querySelector("#year-filter"),
  statusChips: document.querySelector("#status-chips"),
  resultsCount: document.querySelector("#results-count"),
  clearFiltersButton: document.querySelector("#clear-filters"),
  globalSearchInput: document.querySelector("#global-search-input"),
  globalSearchResults: document.querySelector("#global-search-results"),
  reusableNumberField: document.querySelector("#reusable-number-field"),
  reusableNumberSelect: document.querySelector("#reusable-number-select"),
  dialogs: {
    record: document.querySelector("#record-dialog"),
    reserve: document.querySelector("#reserve-dialog"),
    password: document.querySelector("#password-dialog"),
    settings: document.querySelector("#settings-dialog"),
    users: document.querySelector("#users-dialog"),
  },
  userFields: {
    displayName: document.querySelector("#user-display-name"),
    username: document.querySelector("#user-username"),
    role: document.querySelector("#user-role"),
    password: document.querySelector("#user-password"),
    active: document.querySelector("#user-active"),
  },
  fields: {
    title: document.querySelector("#title"),
    year: document.querySelector("#year"),
    createdAt: document.querySelector("#created-at"),
    department: document.querySelector("#department"),
    owner: document.querySelector("#owner"),
    status: document.querySelector("#status"),
    notes: document.querySelector("#notes"),
  },
};

let feedbackTimer = null;
let globalSearchTimer = null;
let globalSearchRequest = 0;
let searchTimer = null;
let recordsRequest = 0;

initialize();

/* ---------- Modules et navigation ---------- */

function getModuleFromPath() {
  const normalizedPath = window.location.pathname.replace(/\/+$/, "") || "/";
  return Object.entries(MODULES).find(([, module]) => module.path === normalizedPath)?.[0] || DEFAULT_MODULE_KEY;
}

function getModuleConfig() {
  return MODULES[state.currentModule] || MODULES[DEFAULT_MODULE_KEY];
}

function buildModuleApiUrl(path, extraParams = null, moduleKey = state.currentModule) {
  const url = new URL(path, window.location.origin);
  url.searchParams.set("module", moduleKey);

  if (extraParams instanceof URLSearchParams) {
    extraParams.forEach((value, key) => {
      if (value !== "") {
        url.searchParams.set(key, value);
      }
    });
  }

  return `${url.pathname}${url.search}`;
}

async function switchModule(moduleKey, options = {}) {
  const { pushHistory = true, filters = null } = options;
  if (!MODULES[moduleKey]) return;

  const sameModule = moduleKey === state.currentModule;
  if (filters) {
    state.filtersByModule[moduleKey] = { ...createDefaultFilters(), ...filters };
  }
  if (sameModule && !filters) return;

  closeAllDialogs();
  state.currentModule = moduleKey;
  state.filters = state.filtersByModule[moduleKey];
  state.editingId = null;
  state.records = [];
  state.reusableRecords = [];
  state.settings.nextNumber = "";
  state.settings.nextFreshSerial = null;

  if (pushHistory && window.location.pathname !== MODULES[moduleKey].path) {
    window.history.pushState({ module: moduleKey }, "", MODULES[moduleKey].path);
  }

  applyFiltersToInputs();
  renderModuleChrome();
  // Les messages a garder (numeros reserves, numero de fiche) restent visibles.
  if (elements.feedback.dataset.persistent !== "true") {
    hideFeedback(elements.feedback);
  }
  elements.recordsWrapper.dataset.loading = "true";

  try {
    await Promise.all([loadSettings(), loadRecords()]);
    resetForm();
  } catch (error) {
    if (error.status === 401) showLogin();
  } finally {
    elements.recordsWrapper.dataset.loading = "false";
  }
}

function applyFiltersToInputs() {
  elements.searchInput.value = state.filters.query;
  elements.statusFilter.value = state.filters.status;
  // Les listes Responsable / Annee sont reconstruites au chargement des fiches.
}

function renderModuleChrome() {
  const module = getModuleConfig();

  document.title = `Registre Qualité ${module.code}`;
  elements.moduleEyebrow.textContent = `Suivi ${module.code}`;
  elements.moduleTitle.textContent = `Registre des fiches ${module.code}`;
  elements.settingsTitle.textContent = `Paramètres de numérotation ${module.code}`;
  elements.reserveTitle.textContent = `Générer plusieurs numéros ${module.code}`;
  elements.recordsTitle.textContent = `Liste des fiches ${module.code}`;
  elements.emptyState.textContent = module.emptyLabel;
  elements.prefixInput.placeholder = module.placeholderPrefix;
  elements.moduleTabs.forEach((tab) => {
    const active = tab.dataset.module === state.currentModule;
    tab.dataset.active = active ? "true" : "false";
    if (active) {
      tab.setAttribute("aria-current", "page");
    } else {
      tab.removeAttribute("aria-current");
    }
  });

  if (!state.editingId) {
    elements.formTitle.textContent = `Ajouter une ${module.recordLabel}`;
  }
}

function initialize() {
  renderModuleChrome();
  setDefaultFormValues();
  bindEvents();
  restoreSession();
  window.setInterval(() => {
    if (state.currentUser && !isAnyDialogOpen() && !document.hidden) {
      refreshIfChanged().catch(() => {});
    }
  }, 30000);
}

function bindEvents() {
  elements.loginForm.addEventListener("submit", handleLogin);
  elements.logoutButton.addEventListener("click", handleLogout);
  elements.passwordForm.addEventListener("submit", handleChangePassword);
  elements.quickReserveForm.addEventListener("submit", handleQuickReserve);
  elements.form.addEventListener("submit", handleSubmit);
  elements.userForm.addEventListener("submit", handleUserFormSubmit);
  elements.userCancelButton.addEventListener("click", resetUserForm);
  elements.dialogs.users.addEventListener("close", () => {
    if (state.editingUserId) resetUserForm();
  });
  elements.resetButton.addEventListener("click", () => {
    const editingId = state.editingId;
    resetForm();
    if (editingId) closeDialog(elements.dialogs.record);
  });
  elements.refreshButton.addEventListener("click", () => loadDashboard());
  elements.savePrefixButton.addEventListener("click", savePrefix);
  elements.exportButton.addEventListener("click", exportCsv);
  elements.newRecordButton.addEventListener("click", openNewRecordDialog);
  elements.openReserveButton.addEventListener("click", () => {
    updateQuickReservePreview();
    openDialog(elements.dialogs.reserve);
    elements.quickReserveCount.focus();
  });
  elements.passwordWarningButton.addEventListener("click", () => openDialog(elements.dialogs.password));

  // Onglets : changement de module sans rechargement de page.
  elements.moduleTabs.forEach((tab) => {
    tab.addEventListener("click", (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      switchModule(tab.dataset.module);
    });
  });
  window.addEventListener("popstate", () => {
    switchModule(getModuleFromPath(), { pushHistory: false });
  });

  // Filtres de la liste.
  elements.searchInput.addEventListener("input", (event) => {
    state.filters.query = event.target.value.trim().toLowerCase();
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      loadRecords({ silent: true }).catch(() => {});
    }, 250);
  });
  elements.statusFilter.addEventListener("change", (event) => setStatusFilter(event.target.value));
  elements.clearFiltersButton.addEventListener("click", clearFilters);
  elements.loadMoreButton.addEventListener("click", () => {
    const firstNewRow = state.visibleRows;
    state.visibleRows += ROWS_PER_PAGE;
    appendRows(firstNewRow);
    renderLoadMore();
    renderSelection();
  });
  elements.selectPage.addEventListener("change", (event) => selectDisplayedRecords(event.target.checked));
  elements.selectAllRecordsButton.addEventListener("click", selectAllRecords);
  elements.clearSelectionButton.addEventListener("click", clearSelection);
  elements.deleteSelectedButton.addEventListener("click", deleteSelectedRecords);
  elements.ownerFilter.addEventListener("change", (event) => {
    state.filters.owner = event.target.value;
    loadRecords({ silent: true }).catch(() => {});
  });
  elements.yearFilter.addEventListener("change", (event) => {
    state.filters.year = event.target.value;
    loadRecords({ silent: true }).catch(() => {});
  });

  elements.fields.year.addEventListener("input", updateLiveNumber);
  elements.reusableNumberSelect.addEventListener("change", updateLiveNumber);
  elements.quickReservePreferredList.addEventListener("change", updateQuickReservePreview);
  elements.quickReserveCount.addEventListener("input", updateQuickReservePreview);

  // Menu utilisateur.
  elements.userMenuButton.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleUserMenu();
  });
  elements.userMenuPanel.addEventListener("click", (event) => {
    const action = event.target.closest("[data-menu-action]")?.dataset.menuAction;
    if (!action) return;
    toggleUserMenu(false);
    handleMenuAction(action);
  });

  // Recherche dans tous les modules.
  elements.globalSearchInput.addEventListener("input", () => {
    window.clearTimeout(globalSearchTimer);
    globalSearchTimer = window.setTimeout(runGlobalSearch, 250);
  });
  elements.globalSearchInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      const first = elements.globalSearchResults.querySelector("[data-result]");
      if (first) first.click();
    }
    if (event.key === "Escape") {
      closeGlobalSearch();
      elements.globalSearchInput.blur();
    }
  });
  elements.globalSearchInput.addEventListener("focus", () => {
    if (elements.globalSearchResults.childElementCount > 0) {
      elements.globalSearchResults.hidden = false;
    }
  });

  // Fermeture des menus au clic exterieur.
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".user-menu")) toggleUserMenu(false);
    if (!event.target.closest(".global-search")) closeGlobalSearch();
  });

  // Fenetres.
  document.querySelectorAll("[data-close-dialog]").forEach((button) => {
    button.addEventListener("click", () => closeDialog(button.closest("dialog")));
  });
  Object.values(elements.dialogs).forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeDialog(dialog);
    });
  });
  elements.dialogs.record.addEventListener("close", () => {
    if (state.editingId) resetForm();
  });
  Object.values(elements.dialogs).forEach((dialog) => {
    dialog.addEventListener("close", syncModalLock);
  });

  document.addEventListener("keydown", handleShortcuts);
}

function handleShortcuts(event) {
  if (!state.currentUser || elements.appShell.hidden) return;

  // Alt+1..5 : changer de module (event.code fonctionne aussi en AZERTY).
  if (event.altKey && !event.ctrlKey && !event.metaKey) {
    const match = /^(?:Digit|Numpad)([1-5])$/.exec(event.code);
    if (match) {
      event.preventDefault();
      switchModule(MODULE_KEYS[Number(match[1]) - 1]);
      return;
    }
  }

  // Ctrl+K : recherche dans tous les modules.
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    elements.globalSearchInput.focus();
    elements.globalSearchInput.select();
  }
}

/* ---------- Menu utilisateur et fenetres ---------- */

function toggleUserMenu(force) {
  const open = typeof force === "boolean" ? force : elements.userMenuPanel.hidden;
  elements.userMenuPanel.hidden = !open;
  elements.userMenuButton.setAttribute("aria-expanded", open ? "true" : "false");
}

async function handleMenuAction(action) {
  if (action === "password") {
    openDialog(elements.dialogs.password);
    elements.currentPassword.focus();
    return;
  }

  if (action === "settings") {
    elements.prefixInput.value = state.settings.prefix;
    openDialog(elements.dialogs.settings);
    return;
  }

  if (action === "users" && isAdmin()) {
    openDialog(elements.dialogs.users);
    try {
      await loadUsersIfAllowed();
    } catch (error) {
      showFeedback(error.message, "error");
    }
  }
}

function openDialog(dialog) {
  if (!dialog) return;
  closeAllDialogs(dialog);
  const feedback = dialog.querySelector("[data-dialog-feedback]");
  if (feedback) hideFeedback(feedback);
  if (!dialog.open) dialog.showModal();
  // Bloque le defilement de la page en arriere-plan.
  document.body.classList.add("modal-open");
}

function syncModalLock() {
  document.body.classList.toggle("modal-open", isAnyDialogOpen());
}

function closeDialog(dialog) {
  if (dialog?.open) dialog.close();
}

function closeAllDialogs(except = null) {
  Object.values(elements.dialogs).forEach((dialog) => {
    if (dialog !== except) closeDialog(dialog);
  });
}

function isAnyDialogOpen() {
  return Object.values(elements.dialogs).some((dialog) => dialog.open);
}

function getOpenDialog() {
  return Object.values(elements.dialogs).find((dialog) => dialog.open) || null;
}

function openNewRecordDialog() {
  if (!canEdit()) return;
  resetForm();
  openDialog(elements.dialogs.record);
  elements.fields.title.focus();
}

/* ---------- Recherche dans tous les modules ---------- */

async function runGlobalSearch() {
  const query = elements.globalSearchInput.value.trim();
  const requestId = ++globalSearchRequest;

  if (query.length < 2) {
    closeGlobalSearch(true);
    return;
  }

  try {
    const response = await fetchJson(`/api/search?q=${encodeURIComponent(query)}`);
    if (requestId !== globalSearchRequest) return;
    renderGlobalSearchResults(response.results || [], query);
  } catch (error) {
    if (error.status === 401) showLogin();
  }
}

function renderGlobalSearchResults(results, query) {
  const container = elements.globalSearchResults;
  container.innerHTML = "";

  if (results.length === 0) {
    const empty = document.createElement("p");
    empty.className = "global-search__empty";
    empty.textContent = `Aucun résultat pour « ${query} ».`;
    container.append(empty);
  }

  results.forEach(({ module, record }) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "global-search__item";
    item.dataset.result = "true";

    const code = document.createElement("span");
    code.className = "global-search__module";
    code.textContent = MODULES[module]?.code || module;

    const body = document.createElement("span");
    body.className = "global-search__body";
    const number = document.createElement("strong");
    number.textContent = record.number;
    const title = document.createElement("small");
    title.textContent = `${record.title} · ${record.owner}`;
    body.append(number, title);

    item.append(code, body, createStatusPill(record.status));
    item.addEventListener("click", () => {
      closeGlobalSearch(true);
      elements.globalSearchInput.value = "";
      switchModule(module, { filters: { query: record.number.toLowerCase() } });
    });
    container.append(item);
  });

  container.hidden = false;
}

function closeGlobalSearch(clear = false) {
  elements.globalSearchResults.hidden = true;
  if (clear) elements.globalSearchResults.innerHTML = "";
}

/* ---------- Session ---------- */

async function restoreSession() {
  try {
    const response = await fetchJson("/api/auth/me");
    state.currentUser = response.user;
    showApplication();
    await loadDashboard({ quiet: true });
  } catch {
    showLogin();
  }
}

async function handleLogin(event) {
  event.preventDefault();
  hideFeedback(elements.authFeedback);

  try {
    const response = await fetchJson("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        username: elements.loginUsername.value.trim(),
        password: elements.loginPassword.value,
      }),
    });

    state.currentUser = response.user;
    elements.loginPassword.value = "";
    showApplication();
    await loadDashboard({ quiet: true });
    showFeedback("Connexion réussie.");
  } catch (error) {
    showFeedback(error.message, "error", elements.authFeedback);
  }
}

async function handleLogout() {
  toggleUserMenu(false);
  try {
    await fetchJson("/api/auth/logout", { method: "POST" });
  } catch {}

  state.currentUser = null;
  state.records = [];
  state.selectedIds.clear();
  state.reusableRecords = [];
  state.ownerOptions = [];
  state.users = [];
  state.summary = null;
  closeAllDialogs();
  resetForm();
  elements.passwordForm.reset();
  showLogin();
}

/* ---------- Chargement des donnees ---------- */

async function loadDashboard(options = {}) {
  try {
    await Promise.all([
      loadSettings(),
      loadRecords(),
      loadSummary(),
    ]);
    renderCurrentUser();
    renderPasswordWarning();
    if (!options.quiet) {
      showFeedback("Données synchronisées avec succès.");
    }
    if (state.currentUser?.mustChangePassword) {
      openDialog(elements.dialogs.password);
    }
  } catch (error) {
    if (error.status === 401) {
      showLogin();
      return;
    }
    showFeedback(error.message, "error");
  }
}

async function loadSettings() {
  const moduleKey = state.currentModule;
  const response = await fetchJson(buildModuleApiUrl("/api/settings", null, moduleKey));
  if (moduleKey !== state.currentModule) return;

  state.settings.prefix = response.prefix;
  state.settings.nextNumber = response.nextNumber;
  state.settings.nextFreshSerial = Number(response.nextFreshSerial) || null;
  state.settings.usingReservedNumber = Boolean(response.usingReservedNumber);
  elements.prefixInput.value = response.prefix;
  renderStats();
  updateLiveNumber();
  updateQuickReservePreview();
}

async function loadRecords(options = {}) {
  const moduleKey = state.currentModule;
  const filters = state.filters;
  const requestId = ++recordsRequest;
  const stamp = getModuleStamp(moduleKey);
  const params = new URLSearchParams();
  if (filters.query) params.set("search", filters.query);
  if (filters.status !== "all") params.set("status", filters.status);
  if (filters.owner !== "all") params.set("owner", filters.owner);
  if (filters.year !== "all") params.set("year", filters.year);

  try {
    const response = await fetchJson(buildModuleApiUrl("/api/records", params, moduleKey));
    // Ignore une reponse depassee (changement de module ou recherche plus recente).
    if (moduleKey !== state.currentModule || requestId !== recordsRequest) return;

    // Une nouvelle liste repart du debut ; une simple actualisation garde les fiches deja ouvertes.
    const listKey = `${moduleKey}?${params}`;
    if (listKey !== state.listKey) {
      state.listKey = listKey;
      state.visibleRows = ROWS_PER_PAGE;
      state.selectedIds.clear();
      state.lastSelectedIndex = null;
    } else {
      // Actualisation : on garde la selection, sans les fiches disparues.
      const ids = new Set(response.records.map((record) => record.id));
      state.selectedIds.forEach((id) => {
        if (!ids.has(id)) state.selectedIds.delete(id);
      });
    }
    state.recordsStamp = stamp;
    state.records = response.records;
    state.reusableRecords = response.reusableRecords || [];
    state.ownerOptions = response.owners || [];
    state.settings.prefix = response.prefix;
    updateLastSyncLabel();
    render();
  } catch (error) {
    if (!options.silent) {
      showFeedback(error.message, "error");
    }
    throw error;
  }
}

// Change des qu'une fiche du module est creee, modifiee ou supprimee.
function getModuleStamp(moduleKey) {
  const moduleSummary = state.summary?.[moduleKey];
  return moduleSummary ? JSON.stringify(moduleSummary) : null;
}

// Actualisation automatique : ne recharge la liste que si elle a change.
async function refreshIfChanged() {
  await loadSummary();
  if (state.recordsStamp === null || getModuleStamp(state.currentModule) !== state.recordsStamp) {
    await Promise.all([loadSettings(), loadRecords({ silent: true })]);
    return;
  }
  updateLastSyncLabel();
  updateSyncStatus();
}

function updateLastSyncLabel() {
  state.lastSyncLabel = new Intl.DateTimeFormat("fr-FR", { timeStyle: "short" }).format(new Date());
}

async function loadSummary() {
  const response = await fetchJson("/api/summary");
  state.summary = response.modules || null;
  renderModuleTabs();
  renderStats();
  renderStatusChips();
  renderResultsCount();
}

async function loadUsersIfAllowed() {
  if (!isAdmin()) {
    state.users = [];
    renderUsers();
    return;
  }

  const response = await fetchJson("/api/users");
  state.users = response.users;
  renderUsers();
}

async function refreshAfterChange() {
  await Promise.all([loadSettings(), loadRecords(), loadSummary()]);
}

/* ---------- Actions ---------- */

async function handleSubmit(event) {
  event.preventDefault();

  const payload = {
    title: elements.fields.title.value.trim(),
    year: Number(elements.fields.year.value),
    createdAt: elements.fields.createdAt.value,
    department: elements.fields.department.value.trim(),
    owner: elements.fields.owner.value.trim(),
    status: elements.fields.status.value,
    notes: elements.fields.notes.value.trim(),
    reusableRecordId: elements.reusableNumberSelect.value || null,
  };

  try {
    let message;
    let feedbackOptions = {};
    if (state.editingId) {
      await fetchJson(buildModuleApiUrl(`/api/records/${state.editingId}`), {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      message = "La fiche a été mise à jour.";
    } else {
      const response = await fetchJson(buildModuleApiUrl("/api/records"), {
        method: "POST",
        body: JSON.stringify(payload),
      });
      message = response.usedReservedNumber
        ? `La fiche a été créée avec le numéro non utilisé ${response.record.number}.`
        : `La fiche ${response.record.number} a été créée.`;
      // Le numero attribue reste affiche pour que l'utilisateur puisse le noter.
      feedbackOptions = { persistent: true, copyText: response.record.number };
    }

    resetForm();
    closeDialog(elements.dialogs.record);
    await refreshAfterChange();
    showFeedback(message, "success", undefined, feedbackOptions);
  } catch (error) {
    showFeedback(error.message, "error");
  }
}

async function handleQuickReserve(event) {
  event.preventDefault();

  const quantity = Number(elements.quickReserveCount.value);
  const preferredReusableRecordIds = getSelectedQuickReserveIds();

  if (preferredReusableRecordIds.length > quantity) {
    showFeedback("Le nombre de numéros non utilisés cochés dépasse la quantité demandée.", "error");
    return;
  }

  try {
    const response = await fetchJson(buildModuleApiUrl("/api/records/reserve"), {
      method: "POST",
      body: JSON.stringify({ quantity, preferredReusableRecordIds }),
    });

    elements.quickReserveCount.value = "1";
    clearQuickReserveSelections();
    closeDialog(elements.dialogs.reserve);
    await refreshAfterChange();
    updateQuickReservePreview();

    // Le message des numeros reserves reste affiche jusqu'a sa fermeture.
    const numbers = Array.isArray(response.numbers) ? response.numbers : [];
    let message;
    if (response.count === 1) {
      message = `Numéro réservé : ${response.firstNumber}`;
    } else if (response.selectedCount && numbers.length > 0) {
      message = `${response.count} numéros réservés (${response.selectedCount} choisi(s) + ${response.generatedCount} nouveau(x)) : ${numbers.join(" | ")}`;
    } else {
      message = `${response.count} numéros réservés : ${response.firstNumber} → ${response.lastNumber}`;
    }
    const copyText = numbers.length > 0
      ? numbers.join("\n")
      : `${response.firstNumber} → ${response.lastNumber}`;
    showFeedback(message, "success", undefined, { persistent: true, copyText });
  } catch (error) {
    showFeedback(error.message, "error");
  }
}

async function handleUserFormSubmit(event) {
  event.preventDefault();

  try {
    if (state.editingUserId) {
      const response = await fetchJson(`/api/users/${state.editingUserId}`, {
        method: "PUT",
        body: JSON.stringify({
          displayName: elements.userFields.displayName.value.trim(),
          role: elements.userFields.role.value,
          isActive: elements.userFields.active.checked,
        }),
      });

      // Si l'admin modifie son propre nom, le menu en haut est mis a jour.
      if (state.currentUser && response.user.id === state.currentUser.id) {
        state.currentUser = { ...state.currentUser, displayName: response.user.displayName };
        renderCurrentUser();
      }

      resetUserForm();
      await loadUsersIfAllowed();
      showFeedback(`L'utilisateur ${response.user.username} a été mis à jour.`);
      return;
    }

    await fetchJson("/api/users", {
      method: "POST",
      body: JSON.stringify({
        displayName: elements.userFields.displayName.value.trim(),
        username: elements.userFields.username.value.trim(),
        role: elements.userFields.role.value,
        password: elements.userFields.password.value,
      }),
    });

    resetUserForm();
    await loadUsersIfAllowed();
    showFeedback("Utilisateur créé avec succès.");
  } catch (error) {
    showFeedback(error.message, "error");
  }
}

function startEditingUser(user) {
  state.editingUserId = user.id;
  elements.userFormTitle.textContent = `Modifier l'utilisateur ${user.username}`;
  elements.userFields.displayName.value = user.displayName;
  elements.userFields.username.value = user.username;
  elements.userFields.username.disabled = true;
  elements.userFields.role.value = user.role;
  elements.userFields.active.checked = Boolean(user.isActive);
  elements.userFields.password.required = false;
  elements.userPasswordField.hidden = true;
  elements.userActiveField.hidden = false;
  elements.userFormHint.textContent = "Le nom d'utilisateur ne peut pas être modifié. Un compte désactivé ne peut plus se connecter.";
  elements.userSubmitButton.textContent = "Enregistrer les modifications";
  elements.userCancelButton.hidden = false;
  elements.userForm.dataset.mode = "edit";
  renderUsers();
  elements.userFields.displayName.focus();
}

function resetUserForm() {
  state.editingUserId = null;
  elements.userForm.reset();
  elements.userFormTitle.textContent = "Ajouter un utilisateur";
  elements.userFields.username.disabled = false;
  elements.userFields.role.value = "viewer";
  elements.userFields.active.checked = true;
  elements.userFields.password.required = true;
  elements.userPasswordField.hidden = false;
  elements.userActiveField.hidden = true;
  elements.userFormHint.textContent = "Les administrateurs gèrent les paramètres et suppressions. Les éditeurs modifient les fiches.";
  elements.userSubmitButton.textContent = "Ajouter l'utilisateur";
  elements.userCancelButton.hidden = true;
  delete elements.userForm.dataset.mode;
  renderUsers();
}

async function handleChangePassword(event) {
  event.preventDefault();

  const currentPassword = elements.currentPassword.value;
  const newPassword = elements.newPassword.value;
  const confirmPassword = elements.confirmPassword.value;

  if (newPassword !== confirmPassword) {
    showFeedback("La confirmation du mot de passe ne correspond pas.", "error");
    return;
  }

  try {
    const response = await fetchJson("/api/auth/change-password", {
      method: "POST",
      body: JSON.stringify({
        currentPassword,
        newPassword,
      }),
    });

    state.currentUser = response.user;
    elements.passwordForm.reset();
    closeDialog(elements.dialogs.password);
    renderCurrentUser();
    renderPasswordWarning();
    showFeedback("Mot de passe mis à jour avec succès.");
  } catch (error) {
    showFeedback(error.message, "error");
  }
}

async function savePrefix() {
  try {
    const response = await fetchJson(buildModuleApiUrl("/api/settings"), {
      method: "PUT",
      body: JSON.stringify({ prefix: sanitizePrefix(elements.prefixInput.value) }),
    });
    state.settings.prefix = response.prefix;
    elements.prefixInput.value = response.prefix;
    closeDialog(elements.dialogs.settings);
    await refreshAfterChange();
    showFeedback(`Le préfixe ${getModuleConfig().code} a été mis à jour.`);
  } catch (error) {
    showFeedback(error.message, "error");
  }
}

async function deleteRecord(recordId) {
  const record = state.records.find((item) => item.id === recordId);
  if (!record) return;
  if (!window.confirm(`Supprimer la fiche ${record.number} ?`)) return;

  try {
    await fetchJson(buildModuleApiUrl(`/api/records/${recordId}`), { method: "DELETE" });
    if (state.editingId === recordId) resetForm();
    await refreshAfterChange();
    showFeedback("La fiche a été supprimée.");
  } catch (error) {
    showFeedback(error.message, "error");
  }
}

async function deleteSelectedRecords() {
  if (!isAdmin()) return;
  const selected = state.records.filter((record) => state.selectedIds.has(record.id));
  if (selected.length === 0) return;

  const count = selected.length;
  const code = getModuleConfig().code;
  const preview = selected.slice(0, 5).map((record) => `• ${record.number}`).join("\n");
  const more = count > 5 ? `\n… et ${count - 5} autre(s)` : "";
  const sensitive = selected.filter((record) => !["reserved", "unused"].includes(record.status)).length;
  const warning = sensitive > 0
    ? `\n\nAttention : ${sensitive} fiche(s) ne sont ni « Réservée » ni « Non utilisé ».`
    : "";
  const message = `Supprimer définitivement ${count} fiche${count > 1 ? "s" : ""} ${code} ?\n\n${preview}${more}${warning}\n\nCette action est irréversible.`;
  if (!window.confirm(message)) return;

  elements.deleteSelectedButton.disabled = true;
  try {
    const response = await fetchJson(buildModuleApiUrl("/api/records/bulk-delete"), {
      method: "POST",
      body: JSON.stringify({ ids: selected.map((record) => record.id) }),
    });
    if (state.editingId !== null && state.selectedIds.has(state.editingId)) resetForm();
    clearSelection();
    await refreshAfterChange();
    const deleted = Number(response.deleted) || 0;
    showFeedback(deleted > 1 ? `${deleted} fiches ont été supprimées.` : `${deleted} fiche a été supprimée.`);
  } catch (error) {
    showFeedback(error.message, "error");
  } finally {
    elements.deleteSelectedButton.disabled = false;
  }
}

function hasActiveFilters() {
  const { query, status, owner, year } = state.filters;
  return Boolean(query) || status !== "all" || owner !== "all" || year !== "all";
}

function clearFilters() {
  state.filters = createDefaultFilters();
  state.filtersByModule[state.currentModule] = state.filters;
  applyFiltersToInputs();
  elements.ownerFilter.value = "all";
  elements.yearFilter.value = "all";
  renderStatusChips();
  loadRecords({ silent: true }).catch(() => {});
}

function setStatusFilter(status) {
  state.filters.status = status;
  elements.statusFilter.value = status;
  renderStatusChips();
  loadRecords({ silent: true }).catch(() => {});
}

/* ---------- Affichage ---------- */

function showApplication() {
  elements.authScreen.hidden = true;
  elements.appShell.hidden = false;
  hideFeedback(elements.authFeedback);
  applyFiltersToInputs();
}

function showLogin() {
  closeAllDialogs();
  elements.appShell.hidden = true;
  elements.authScreen.hidden = false;
  elements.loginForm.reset();
  elements.loginUsername.focus();
  hideFeedback(elements.feedback);
}

function renderCurrentUser() {
  if (!state.currentUser) return;

  const { displayName, username, role } = state.currentUser;
  elements.currentUserName.textContent = displayName || username;
  elements.currentUserName.title = username;
  elements.currentUserRole.textContent = roleLabels[role] || role;
  elements.userAvatar.textContent = getInitials(displayName || username);
  elements.userMenuPanel.querySelectorAll("[data-admin-only]").forEach((item) => {
    item.hidden = !isAdmin();
  });
  elements.savePrefixButton.disabled = !isAdmin();
  elements.prefixInput.disabled = !isAdmin();
  setRecordFormAccess();
}

function getInitials(name) {
  const parts = String(name || "?").replace(/[._-]+/g, " ").trim().split(/\s+/);
  const initials = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2);
  return initials.toUpperCase();
}

function setDefaultFormValues() {
  const today = new Date().toISOString().slice(0, 10);
  elements.fields.createdAt.value = today;
  elements.fields.year.value = String(CURRENT_YEAR);
  elements.fields.status.value = "draft";
  elements.reusableNumberSelect.value = "";
  clearQuickReserveSelections();
  updateLiveNumber();
  updateQuickReservePreview();
}

function resetForm() {
  state.editingId = null;
  elements.form.reset();
  setDefaultFormValues();
  renderReusableNumberOptions();
  updateLiveNumber();
  elements.formTitle.textContent = `Ajouter une ${getModuleConfig().recordLabel}`;
  elements.submitButton.textContent = "Enregistrer la fiche";
  setRecordFormAccess();
}

function render() {
  renderModuleChrome();
  renderStats();
  renderStatusChips();
  renderOwnerFilter();
  renderYearFilter();
  renderReusableNumberOptions();
  renderQuickReservePreferredOptions();
  renderTable();
  renderCurrentUser();
  updateSyncStatus();
  updateLiveNumber();
  updateQuickReservePreview();
}

function renderModuleTabs() {
  elements.moduleTabs.forEach((tab) => {
    const moduleSummary = state.summary?.[tab.dataset.module];
    const count = tab.querySelector("[data-count]");
    const badge = tab.querySelector("[data-badge]");
    const total = moduleSummary ? moduleSummary.total : "";
    const inReview = moduleSummary?.byStatus?.in_review || 0;

    count.textContent = String(total);
    badge.textContent = String(inReview);
    badge.hidden = inReview === 0;
    tab.title = moduleSummary
      ? `${MODULES[tab.dataset.module].code} : ${total} fiche(s), ${inReview} en validation`
      : "";
  });
}

function renderStats() {
  const moduleSummary = state.summary?.[state.currentModule];
  const total = moduleSummary ? moduleSummary.total : state.records.length;
  const currentYear = moduleSummary
    ? moduleSummary.currentYear
    : state.records.filter((item) => Number(item.year) === CURRENT_YEAR).length;
  const inReview = moduleSummary
    ? moduleSummary.byStatus?.in_review || 0
    : state.records.filter((item) => item.status === "in_review").length;
  const nextNumber = state.settings.nextNumber || getNextSuggestedNumber(state.settings.prefix);

  elements.totalCount.textContent = String(total);
  elements.yearCount.textContent = String(currentYear);
  elements.reviewCount.textContent = String(inReview);
  elements.unusedCount.textContent = String(getReusableReservedRecords(state.settings.prefix).length);
  elements.nextNumber.textContent = nextNumber;
  elements.numberPreview.textContent = nextNumber;
  renderNumberUsageLabels();
}

function renderStatusChips() {
  const moduleSummary = state.summary?.[state.currentModule];
  const byStatus = moduleSummary?.byStatus || {};
  const container = elements.statusChips;
  container.innerHTML = "";

  const chips = [["all", "Tous", moduleSummary?.total]];
  STATUS_ORDER.forEach((status) => {
    if (byStatus[status] || state.filters.status === status) {
      chips.push([status, statusLabels[status], byStatus[status] || 0]);
    }
  });

  chips.forEach(([status, label, count]) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "status-chip";
    chip.dataset.status = status;
    chip.dataset.active = state.filters.status === status ? "true" : "false";
    chip.textContent = count === undefined ? label : `${label} · ${count}`;
    chip.addEventListener("click", () => setStatusFilter(status));
    container.append(chip);
  });
}

function renderYearFilter() {
  const years = [...new Set(state.records.map((item) => String(item.year)))].sort((a, b) => Number(b) - Number(a));
  const currentValue = state.filters.year;
  if (currentValue !== "all" && !years.includes(currentValue)) {
    years.push(currentValue);
  }

  elements.yearFilter.innerHTML = '<option value="all">Toutes</option>';
  years.forEach((year) => {
    const option = document.createElement("option");
    option.value = year;
    option.textContent = year;
    elements.yearFilter.append(option);
  });

  elements.yearFilter.value = currentValue;
}

function renderOwnerFilter() {
  const owners = state.ownerOptions;
  const currentValue = state.filters.owner;

  elements.ownerFilter.innerHTML = '<option value="all">Tous</option>';
  owners.forEach((owner) => {
    const option = document.createElement("option");
    option.value = owner;
    option.textContent = owner;
    elements.ownerFilter.append(option);
  });

  if (owners.includes(currentValue)) {
    elements.ownerFilter.value = currentValue;
  } else {
    state.filters.owner = "all";
    elements.ownerFilter.value = "all";
  }
}

function renderTable() {
  elements.recordsWrapper.dataset.selectable = isAdmin() ? "true" : "false";
  elements.recordsBody.innerHTML = "";
  appendRows(0);
  renderLoadMore();
  renderSelection();

  const hasFilters = hasActiveFilters();
  renderResultsCount();
  elements.emptyState.hidden = state.records.length > 0;
  elements.emptyState.textContent = hasFilters
    ? "Aucune fiche ne correspond à la recherche ou aux filtres."
    : getModuleConfig().emptyLabel;
}

function renderLoadMore() {
  const total = state.records.length;
  const shown = Math.min(state.visibleRows, total);
  elements.loadMore.hidden = shown >= total;
  elements.loadMoreText.textContent = `${shown} fiches affichées sur ${total}`;
}

function appendRows(start) {
  const admin = isAdmin();
  state.records.slice(start, state.visibleRows).forEach((record, offset) => {
    const index = start + offset;
    const fragment = elements.rowTemplate.content.cloneNode(true);
    const row = fragment.querySelector("tr");
    row.dataset.recordId = String(record.id);
    row.dataset.selected = state.selectedIds.has(record.id) ? "true" : "false";

    const checkbox = fragment.querySelector('[data-action="select"]');
    checkbox.checked = state.selectedIds.has(record.id);
    checkbox.disabled = !admin;
    checkbox.setAttribute("aria-label", `Sélectionner ${record.number}`);
    checkbox.addEventListener("click", (event) => {
      toggleRecordSelection(index, checkbox.checked, event.shiftKey);
    });

    const cells = fragment.querySelectorAll("td:not(.select-cell)");
    cells[0].textContent = record.number;

    cells[1].textContent = record.title;
    const titleMeta = document.createElement("span");
    titleMeta.className = "record-meta";
    titleMeta.textContent = `Créé par ${record.createdBy || "N/A"}`;
    cells[1].append(titleMeta);

    cells[2].textContent = record.department;
    cells[3].textContent = record.owner;
    cells[4].append(createStatusPill(record.status));

    cells[5].textContent = formatDate(record.updatedAt || record.createdAt);
    const updateMeta = document.createElement("span");
    updateMeta.className = "record-meta";
    updateMeta.textContent = `Par ${record.updatedBy || record.createdBy || "N/A"}`;
    cells[5].append(updateMeta);

    const editButton = fragment.querySelector('[data-action="edit"]');
    const deleteButton = fragment.querySelector('[data-action="delete"]');
    editButton.addEventListener("click", () => startEditing(record.id));
    deleteButton.addEventListener("click", () => deleteRecord(record.id));
    editButton.disabled = !canEdit() || Boolean(state.currentUser?.mustChangePassword);
    deleteButton.disabled = !isAdmin();
    deleteButton.hidden = !isAdmin();

    elements.recordsBody.append(fragment);
  });
}

function renderResultsCount() {
  const shown = state.records.length;
  const total = state.summary?.[state.currentModule]?.total;
  const filtered = hasActiveFilters();
  const plural = shown > 1 ? "s" : "";

  let text = `${shown} fiche${plural} trouvée${plural}`;
  if (filtered && typeof total === "number") {
    text += ` sur ${total}`;
  }

  elements.resultsCount.textContent = text;
  elements.resultsCount.dataset.filtered = filtered ? "true" : "false";
  elements.clearFiltersButton.hidden = !filtered;
}

/* ---------- Selection multiple (administrateur) ---------- */

function toggleRecordSelection(index, checked, extendRange) {
  if (!isAdmin()) return;
  const anchor = state.lastSelectedIndex;
  // Maj + clic : coche ou decoche toutes les fiches entre les deux clics.
  const [from, to] = extendRange && anchor !== null
    ? [Math.min(anchor, index), Math.max(anchor, index)]
    : [index, index];

  state.records.slice(from, to + 1).forEach((record) => {
    if (checked) state.selectedIds.add(record.id);
    else state.selectedIds.delete(record.id);
  });
  state.lastSelectedIndex = index;
  renderSelection();
}

function getDisplayedRecords() {
  return state.records.slice(0, Math.min(state.visibleRows, state.records.length));
}

function selectDisplayedRecords(checked) {
  if (!isAdmin()) return;
  getDisplayedRecords().forEach((record) => {
    if (checked) state.selectedIds.add(record.id);
    else state.selectedIds.delete(record.id);
  });
  state.lastSelectedIndex = null;
  renderSelection();
}

function selectAllRecords() {
  if (!isAdmin()) return;
  state.records.forEach((record) => state.selectedIds.add(record.id));
  renderSelection();
}

function clearSelection() {
  state.selectedIds.clear();
  state.lastSelectedIndex = null;
  renderSelection();
}

function renderSelection() {
  const admin = isAdmin();
  if (!admin) state.selectedIds.clear();

  elements.recordsBody.querySelectorAll("tr[data-record-id]").forEach((row) => {
    const selected = state.selectedIds.has(Number(row.dataset.recordId));
    row.dataset.selected = selected ? "true" : "false";
    const checkbox = row.querySelector('[data-action="select"]');
    if (checkbox) checkbox.checked = selected;
  });

  const displayed = getDisplayedRecords();
  const selectedDisplayed = displayed.filter((record) => state.selectedIds.has(record.id)).length;
  elements.selectPage.disabled = !admin || displayed.length === 0;
  elements.selectPage.checked = displayed.length > 0 && selectedDisplayed === displayed.length;
  elements.selectPage.indeterminate = selectedDisplayed > 0 && selectedDisplayed < displayed.length;

  const count = state.selectedIds.size;
  elements.selectionBar.hidden = !admin || count === 0;
  if (elements.selectionBar.hidden) return;

  const plural = count > 1 ? "s" : "";
  elements.selectionCount.textContent = `${count} fiche${plural} sélectionnée${plural}`;
  elements.deleteSelectedButton.textContent = count > 1
    ? `Supprimer les ${count} fiches`
    : "Supprimer la fiche";

  const total = state.records.length;
  elements.selectAllRecordsButton.hidden = count >= total;
  elements.selectAllRecordsButton.textContent = `Sélectionner les ${total} fiches trouvées`;
}

function renderUsers() {
  elements.usersBody.innerHTML = "";
  if (!isAdmin()) return;

  state.users.forEach((user) => {
    const fragment = elements.userRowTemplate.content.cloneNode(true);
    const cells = fragment.querySelectorAll("td");
    cells[0].textContent = user.displayName;
    cells[1].textContent = user.username;
    cells[2].append(createRolePill(user.role));
    const access = document.createElement("span");
    access.className = "access-pill";
    if (!user.isActive) {
      access.dataset.access = "disabled";
      access.textContent = "Désactivé";
    } else if (user.mustChangePassword) {
      access.dataset.access = "temporary";
      access.textContent = "Mot de passe temporaire";
    } else {
      access.dataset.access = "normal";
      access.textContent = "Accès normal";
    }
    cells[3].append(access);
    cells[4].textContent = formatDate(user.createdAt);
    fragment.querySelector('[data-action="edit-user"]').addEventListener("click", () => startEditingUser(user));
    fragment.querySelector('[data-action="reset-password"]').addEventListener("click", () => resetUserPassword(user));
    const row = fragment.querySelector("tr");
    if (state.editingUserId === user.id) row.dataset.editing = "true";
    if (!user.isActive) row.dataset.inactive = "true";
    elements.usersBody.append(fragment);
  });
}

async function resetUserPassword(user) {
  const confirmed = window.confirm(`Réinitialiser le mot de passe de ${user.displayName} ?`);
  if (!confirmed) return;

  try {
    const response = await fetchJson(`/api/users/${user.id}/reset-password`, {
      method: "POST",
      body: JSON.stringify({}),
    });

    await loadUsersIfAllowed();
    showFeedback(
      `Mot de passe temporaire pour ${user.username} : ${response.temporaryPassword}`,
      "success",
      undefined,
      { persistent: true, copyText: response.temporaryPassword },
    );
  } catch (error) {
    showFeedback(error.message, "error");
  }
}

function startEditing(recordId) {
  if (!canEdit()) return;

  const record = state.records.find((item) => item.id === recordId);
  if (!record) return;

  state.editingId = record.id;
  elements.formTitle.textContent = `Modifier ${record.number}`;
  elements.submitButton.textContent = "Mettre à jour la fiche";
  elements.resetButton.textContent = "Annuler";
  elements.fields.title.value = record.title;
  elements.fields.year.value = String(record.year);
  elements.fields.createdAt.value = record.createdAt;
  elements.fields.department.value = record.department;
  elements.fields.owner.value = record.owner;
  elements.fields.status.value = record.status;
  elements.fields.notes.value = record.notes || "";
  elements.reusableNumberField.hidden = true;
  elements.reusableNumberSelect.value = "";
  updateLiveNumber();
  openDialog(elements.dialogs.record);
  elements.fields.title.focus();
}

function updateLiveNumber() {
  if (state.editingId) {
    const record = state.records.find((item) => item.id === state.editingId);
    if (record) {
      const prefix = record.prefix || state.settings.prefix;
      elements.liveNumberLabel.textContent = "Numéro de la fiche";
      elements.liveNumber.textContent = buildNumber(prefix, record.serial);
      return;
    }
  }

  elements.resetButton.textContent = "Réinitialiser";
  elements.liveNumber.textContent = getNextSuggestedNumber(state.settings.prefix, getSelectedReusableRecordId());
  renderNumberUsageLabels();
}

function updateQuickReservePreview() {
  const quantity = Math.max(1, Number(elements.quickReserveCount.value) || 1);
  const selectedRecords = getSelectedQuickReserveRecords();
  const selectedCount = selectedRecords.length;

  if (selectedCount > quantity) {
    elements.quickReservePreview.textContent = `Sélection actuelle : ${selectedCount} numéro(s) non utilisé(s). Augmentez la quantité ou décochez des numéros.`;
    return;
  }

  if (selectedCount === quantity && selectedCount > 0) {
    const numbers = selectedRecords.map((record) => record.number);
    elements.quickReservePreview.textContent = `Numéros choisis : ${numbers.join(" | ")}`;
    return;
  }

  const firstSerial = getNextFreshSerial(state.settings.prefix);
  const lastSerial = firstSerial + (quantity - selectedCount) - 1;
  const firstNumber = buildNumber(state.settings.prefix, firstSerial);
  const lastNumber = buildNumber(state.settings.prefix, lastSerial);
  if (selectedCount > 0) {
    const selectedNumbers = selectedRecords.map((record) => record.number).join(" | ");
    elements.quickReservePreview.textContent = quantity - selectedCount === 1
      ? `Choisis : ${selectedNumbers} + nouveau : ${firstNumber}`
      : `Choisis : ${selectedNumbers} + nouveaux : ${firstNumber} → ${lastNumber}`;
    return;
  }

  elements.quickReservePreview.textContent = quantity === 1
    ? `Numéro réservé : ${firstNumber}`
    : `Plage réservée : ${firstNumber} → ${lastNumber}`;
}

function getReusableReservedRecords(prefix, excludedId = null) {
  return state.reusableRecords
    .filter((item) => (
      item.prefix === prefix
      && item.status === "unused"
      && item.id !== excludedId
    ))
    .sort((left, right) => Number(left.serial) - Number(right.serial));
}

function getReusableReservedRecord(prefix, excludedId = null) {
  return getReusableReservedRecords(prefix, excludedId)[0] || null;
}

function getNextFreshSerial(prefix, excludedId = null) {
  // Le serveur connait le vrai prochain numero, meme quand la liste est filtree.
  if (state.settings.nextFreshSerial && prefix === state.settings.prefix) {
    return state.settings.nextFreshSerial;
  }

  const serials = state.records
    .filter((item) => item.prefix === prefix && item.id !== excludedId)
    .map((item) => Number(item.serial))
    .filter((value) => Number.isFinite(value));

  return serials.length === 0 ? 1 : Math.max(...serials) + 1;
}

function getNextSuggestedNumber(prefix, excludedId = null) {
  const selectedReusableRecord = getSelectedReusableRecord(prefix, excludedId);
  if (selectedReusableRecord) {
    return selectedReusableRecord.number;
  }

  const reusable = getReusableReservedRecord(prefix, excludedId);
  if (reusable) {
    return reusable.number;
  }

  return buildNumber(prefix, getNextFreshSerial(prefix, excludedId));
}

function getSelectedReusableRecordId() {
  const value = Number(elements.reusableNumberSelect.value);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function getSelectedReusableRecord(prefix, excludedId = null) {
  const selectedId = getSelectedReusableRecordId();
  if (!selectedId) return null;
  return getReusableReservedRecords(prefix, excludedId).find((item) => item.id === selectedId) || null;
}

function getSelectedQuickReserveIds() {
  return [...elements.quickReservePreferredList.querySelectorAll('input[type="checkbox"]:checked')]
    .map((input) => Number(input.value))
    .filter((value) => Number.isFinite(value) && value > 0);
}

function getSelectedQuickReserveRecords() {
  const selectedIds = new Set(getSelectedQuickReserveIds());
  return getReusableReservedRecords(state.settings.prefix).filter((record) => selectedIds.has(record.id));
}

function renderReusableNumberOptions() {
  const reusableRecords = getReusableReservedRecords(state.settings.prefix);
  const selectedValue = elements.reusableNumberSelect.value;

  elements.reusableNumberSelect.innerHTML = '<option value="">Sélectionner un numéro non utilisé</option>';

  reusableRecords.forEach((record) => {
    const option = document.createElement("option");
    option.value = String(record.id);
    option.textContent = record.number;
    elements.reusableNumberSelect.append(option);
  });

  if (reusableRecords.some((record) => String(record.id) === selectedValue)) {
    elements.reusableNumberSelect.value = selectedValue;
  } else if (reusableRecords.length > 0) {
    elements.reusableNumberSelect.value = String(reusableRecords[0].id);
  } else {
    elements.reusableNumberSelect.value = "";
  }

  elements.reusableNumberField.hidden = state.editingId !== null || reusableRecords.length === 0;
}

function renderQuickReservePreferredOptions() {
  const reusableRecords = getReusableReservedRecords(state.settings.prefix);
  const selectedIds = new Set(getSelectedQuickReserveIds());

  elements.quickReservePreferredList.innerHTML = "";

  reusableRecords.forEach((record) => {
    const label = document.createElement("label");
    label.className = "checkbox-list__item";

    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = String(record.id);
    input.checked = selectedIds.has(record.id);

    const text = document.createElement("span");
    text.textContent = record.number;

    label.append(input, text);
    elements.quickReservePreferredList.append(label);
  });

  elements.quickReservePreferredField.hidden = reusableRecords.length === 0;
}

function clearQuickReserveSelections() {
  elements.quickReservePreferredList
    .querySelectorAll('input[type="checkbox"]')
    .forEach((input) => {
      input.checked = false;
    });
}

function renderNumberUsageLabels() {
  const hasReusableReserved = Boolean(getReusableReservedRecord(state.settings.prefix));
  const usingReserved = hasReusableReserved || state.settings.usingReservedNumber;

  elements.numberPreviewLabel.textContent = usingReserved ? "Numéro non utilisé disponible :" : "Prochain numéro :";
  elements.nextNumberLabel.textContent = usingReserved ? "Numéro non utilisé" : "Prochain numéro";
  if (!state.editingId) {
    elements.liveNumberLabel.textContent = usingReserved ? "Numéro non utilisé" : "Numéro prévu";
  }
}

function createStatusPill(status) {
  const pill = document.createElement("span");
  pill.className = "status-pill";
  pill.dataset.status = status;
  pill.textContent = statusLabels[status] || status;
  return pill;
}

function createRolePill(role) {
  const pill = document.createElement("span");
  pill.className = "role-pill";
  pill.dataset.role = role;
  pill.textContent = roleLabels[role] || role;
  return pill;
}

function sanitizePrefix(value) {
  const fallback = getModuleConfig().placeholderPrefix;
  const normalized = String(value || fallback).toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 32);
  return normalized || fallback;
}

function buildNumber(prefix, serial) {
  const normalizedPrefix = String(prefix || "");
  const head = normalizedPrefix.replace(/\d+$/, "");
  const tail = normalizedPrefix.slice(head.length);

  if (!tail) {
    return `${normalizedPrefix}${serial}`;
  }

  const width = tail.length + 1;
  const value = Number(tail) * 10 + Number(serial);
  return `${head}${String(value).padStart(width, "0")}`;
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("fr-FR").format(date);
}

function updateSyncStatus() {
  elements.syncStatus.textContent = state.lastSyncLabel
    ? `Synchronisé à ${state.lastSyncLabel}`
    : "Connexion à la base en cours...";
}

function renderPasswordWarning() {
  elements.passwordWarning.hidden = !state.currentUser?.mustChangePassword;
}

/**
 * Affiche un message. Si une fenetre est ouverte, le message s'affiche dans la fenetre.
 * Les messages de succes dans la page disparaissent seuls apres quelques secondes,
 * sauf avec options.persistent : ils restent jusqu'a ce que l'utilisateur les ferme.
 * options.copyText ajoute un bouton pour copier ce texte (ex. numeros reserves).
 */
function showFeedback(message, variant = "success", target = undefined, options = {}) {
  const activeDialog = getOpenDialog();
  const resolvedTarget = target
    || activeDialog?.querySelector("[data-dialog-feedback]")
    || elements.feedback;

  resolvedTarget.hidden = false;
  resolvedTarget.dataset.variant = variant;
  resolvedTarget.textContent = "";

  const text = document.createElement("span");
  text.className = "feedback__text";
  text.textContent = message;
  resolvedTarget.append(text);

  if (options.persistent || options.copyText) {
    resolvedTarget.dataset.persistent = "true";
    const actions = document.createElement("span");
    actions.className = "feedback__actions";

    if (options.copyText) {
      const copyButton = document.createElement("button");
      copyButton.type = "button";
      copyButton.className = "button button--tiny button--ghost";
      copyButton.textContent = "Copier";
      copyButton.addEventListener("click", () => copyToClipboard(options.copyText, copyButton));
      actions.append(copyButton);
    }

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "feedback__close";
    closeButton.setAttribute("aria-label", "Fermer le message");
    closeButton.textContent = "×";
    closeButton.addEventListener("click", () => hideFeedback(resolvedTarget));
    actions.append(closeButton);

    resolvedTarget.append(actions);
  } else {
    delete resolvedTarget.dataset.persistent;
  }

  if (resolvedTarget === elements.feedback) {
    window.clearTimeout(feedbackTimer);
    if (variant === "success" && !options.persistent) {
      feedbackTimer = window.setTimeout(() => hideFeedback(elements.feedback), 6000);
    }
  }
}

function hideFeedback(target) {
  target.hidden = true;
  target.textContent = "";
  delete target.dataset.variant;
  delete target.dataset.persistent;
}

async function copyToClipboard(text, button) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    button.textContent = "Copié !";
  } catch {
    button.textContent = "Copie impossible";
  }
  window.setTimeout(() => {
    button.textContent = "Copier";
  }, 2000);
}

function exportCsv() {
  if (state.records.length === 0) {
    showFeedback("Aucune fiche à exporter.", "error");
    return;
  }

  const header = ["Numéro", "Intitulé", "Année", "Date de création", "Service", "Responsable", "Statut", "Créé par", "Mis à jour par", "Notes"];
  const rows = state.records.map((record) => [
    record.number,
    record.title,
    record.year,
    record.createdAt,
    record.department,
    record.owner,
    statusLabels[record.status] || record.status,
    record.createdBy || "",
    record.updatedBy || "",
    record.notes || "",
  ]);

  const csv = [header, ...rows].map((columns) => columns.map(escapeCsvCell).join(";")).join("\n");
  // Le BOM permet a Excel d'afficher correctement les accents.
  const blob = new Blob(["﻿", csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `fiches-${getModuleConfig().exportSlug}-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function setRecordFormAccess() {
  const enabled = canEdit() && !state.currentUser?.mustChangePassword;
  Object.values(elements.fields).forEach((field) => {
    field.disabled = !enabled;
  });
  elements.reusableNumberSelect.disabled = !enabled;
  elements.quickReservePreferredList
    .querySelectorAll('input[type="checkbox"]')
    .forEach((input) => {
      input.disabled = !enabled;
    });
  elements.submitButton.disabled = !enabled;
  elements.resetButton.disabled = !enabled;
  elements.quickReserveCount.disabled = !enabled;
  elements.quickReserveButton.disabled = !enabled;
  elements.newRecordButton.disabled = !enabled;
  elements.openReserveButton.disabled = !enabled;
  elements.newRecordButton.hidden = !canEdit();
  elements.openReserveButton.hidden = !canEdit();
}

function escapeCsvCell(value) {
  const safeValue = String(value ?? "");
  return `"${safeValue.replace(/"/g, '""')}"`;
}

function canEdit() {
  return Boolean(state.currentUser && ["admin", "editor"].includes(state.currentUser.role));
}

function isAdmin() {
  return Boolean(state.currentUser && state.currentUser.role === "admin");
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    ...options,
  });

  const contentType = response.headers.get("Content-Type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : { error: await response.text() };

  if (!response.ok) {
    const fallbackMessage = `La requête a échoué (${response.status}).`;
    const error = new Error(data.error || data.message || fallbackMessage);
    error.status = response.status;
    throw error;
  }
  return data;
}
