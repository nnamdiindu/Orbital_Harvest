// Onboarding flow: role selection is kept in sessionStorage so later steps and
// the final hand-off can route to the chosen workspace.
const ROLE_KEY = "oh-role";
const ROLE_LABELS = { farmer: "Farmer", buyer: "Buyer", transporter: "Transporter", admin: "Administrator" };

function getRole() {
  try { return sessionStorage.getItem(ROLE_KEY); } catch { return null; }
}

function setRole(role) {
  try { sessionStorage.setItem(ROLE_KEY, role); } catch { /* storage unavailable */ }
}

// Step 2: role cards
function initRoleSelection() {
  const cards = document.querySelectorAll(".ob-role");
  const label = document.getElementById("ob-selected-label");
  const next = document.getElementById("ob-continue");
  if (!cards.length) return;

  const select = (role) => {
    cards.forEach((c) => {
      const on = c.dataset.role === role;
      c.classList.toggle("selected", on);
      c.setAttribute("aria-pressed", on);
    });
    label.textContent = role ? `${ROLE_LABELS[role]} Selected` : "Select a role to continue";
    next.classList.toggle("disabled", !role);
    next.setAttribute("aria-disabled", !role);
    if (role) setRole(role);
  };

  cards.forEach((c) => c.addEventListener("click", () => select(c.dataset.role)));
  select(getRole() || "farmer");
}

// Profile + preferences are kept in sessionStorage alongside the role.
const PROFILE_KEY = "oh-profile";
const PREFS_KEY = "oh-prefs";

function load(key, fallback) {
  try { return JSON.parse(sessionStorage.getItem(key)) || fallback; } catch { return fallback; }
}

function save(key, value) {
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}

// Role-specific profile field and interest options.
const ROLE_CONFIG = {
  farmer: {
    eyebrow: "Farmer profile",
    field: { name: "orgName", label: "Farm name", required: true },
    second: { name: "farmSize", label: "Farm size (hectares)", type: "number" },
    prefTitle: "Which crops do you grow?",
    interests: ["Maize", "Tomatoes", "Beans", "Rice", "Cassava", "Yam", "Peppers", "Vegetables"],
  },
  buyer: {
    eyebrow: "Buyer profile",
    field: { name: "orgName", label: "Business name", required: true },
    second: { name: "buyerType", label: "Buyer type", options: ["Retailer", "Wholesaler", "Restaurant / Hotel", "Processor", "Individual"] },
    prefTitle: "What do you want to buy?",
    interests: ["Maize", "Tomatoes", "Beans", "Rice", "Cassava", "Yam", "Peppers", "Vegetables"],
  },
  transporter: {
    eyebrow: "Transporter profile",
    field: { name: "orgName", label: "Company or fleet name", required: true },
    second: { name: "vehicleType", label: "Main vehicle type", options: ["Motorbike", "Tricycle", "Pickup / Van", "Truck", "Refrigerated truck"] },
    prefTitle: "What kind of loads do you carry?",
    interests: ["Grains", "Fresh produce", "Perishables (cold chain)", "Livestock feed", "Bulk loads", "Short-distance", "Long-distance"],
  },
  admin: {
    eyebrow: "Administrator profile",
    field: { name: "inviteCode", label: "Invitation / authorization code", required: true, hint: "Provided by the Orbital Harvest team." },
    second: null,
    prefTitle: "What will you oversee?",
    interests: ["Users", "Product listings", "Payments", "Deliveries", "Disputes"],
  },
};

function roleConfig() { return ROLE_CONFIG[getRole() || "farmer"]; }

function fieldHtml(f) {
  const hint = f.hint ? `<span class="ob-hint">${f.hint}</span>` : "";
  const req = f.required ? "required" : "";
  const control = f.options
    ? `<select class="form-select" id="${f.name}" name="${f.name}" ${req}>${f.options.map((o) => `<option>${o}</option>`).join("")}</select>`
    : `<input class="form-control" id="${f.name}" name="${f.name}" type="${f.type || "text"}" ${f.type === "number" ? 'min="0" step="any"' : ""} ${req}>`;
  return `<div class="ob-field"><label for="${f.name}">${f.label}</label>${control}${hint}</div>`;
}

// Step 3: profile form
function initProfile() {
  const form = document.getElementById("ob-profile-form");
  if (!form) return;
  const cfg = roleConfig();
  document.getElementById("ob-role-eyebrow").textContent = cfg.eyebrow;
  document.getElementById("ob-role-fields").innerHTML = fieldHtml(cfg.field) + (cfg.second ? fieldHtml(cfg.second) : "");

  const next = document.getElementById("ob-continue");
  const saved = load(PROFILE_KEY, {});
  Array.from(form.elements).forEach((el) => { if (el.name && saved[el.name]) el.value = saved[el.name]; });

  const sync = () => {
    const data = Object.fromEntries(new FormData(form));
    save(PROFILE_KEY, data);
    const ok = Array.from(form.elements).every((el) => !el.required || el.value.trim());
    next.classList.toggle("disabled", !ok);
    next.setAttribute("aria-disabled", !ok);
  };
  form.addEventListener("input", sync);
  form.addEventListener("submit", (e) => e.preventDefault());
  sync();
}

// Step 4: interests + notification toggles
function initPreferences() {
  const wrap = document.getElementById("ob-interests");
  if (!wrap) return;
  const cfg = roleConfig();
  document.getElementById("ob-pref-title").textContent = cfg.prefTitle;
  const prefs = load(PREFS_KEY, { interests: [], sms: true, prices: true, weather: false });

  wrap.innerHTML = cfg.interests
    .map((i) => `<button type="button" class="ob-chip" aria-pressed="${prefs.interests.includes(i)}">${i}</button>`)
    .join("");
  document.querySelectorAll("[data-pref]").forEach((el) => { el.checked = !!prefs[el.dataset.pref]; });

  const persist = () => {
    prefs.interests = Array.from(wrap.querySelectorAll('[aria-pressed="true"]')).map((b) => b.textContent);
    document.querySelectorAll("[data-pref]").forEach((el) => { prefs[el.dataset.pref] = el.checked; });
    save(PREFS_KEY, prefs);
  };
  wrap.addEventListener("click", (e) => {
    const chip = e.target.closest(".ob-chip");
    if (!chip) return;
    chip.setAttribute("aria-pressed", chip.getAttribute("aria-pressed") !== "true");
    persist();
  });
  document.querySelectorAll("[data-pref]").forEach((el) => el.addEventListener("change", persist));
  persist();
}

// Step 5: summary
function initSummary() {
  const list = document.getElementById("ob-summary");
  if (!list) return;
  const role = getRole() || "farmer";
  const cfg = ROLE_CONFIG[role];
  const p = load(PROFILE_KEY, {});
  const prefs = load(PREFS_KEY, { interests: [] });

  document.getElementById("ob-first-name").textContent = (p.fullName || "").trim().split(/\s+/)[0] || "friend";
  document.getElementById("ob-role-name").textContent = ROLE_LABELS[role];

  const rows = [
    ["Role", ROLE_LABELS[role]],
    ["Name", p.fullName],
    ["Phone", p.phone],
    ["Location", [p.town, p.state].filter(Boolean).join(", ")],
    [cfg.field.name === "inviteCode" ? "Invitation code" : cfg.field.label, p[cfg.field.name]],
    cfg.second ? [cfg.second.label, p[cfg.second.name]] : null,
    ["Interests", (prefs.interests || []).join(", ") || "None selected"],
  ].filter((r) => r && r[1]);

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  list.innerHTML = rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("");
}

// Final step: send the user to their workspace
function initFinish() {
  document.querySelectorAll("[data-finish]").forEach((el) => {
    el.href = `/${getRole() || "farmer"}/overview.html`;
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initRoleSelection();
  initProfile();
  initPreferences();
  initSummary();
  initFinish();
});
