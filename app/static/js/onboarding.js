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

// Account, profile and farm details are kept in sessionStorage alongside the role.
// Passwords are never stored.
const PROFILE_KEY = "oh-profile";
const FARMS_KEY = "oh-farms";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function load(key, fallback) {
  try { return JSON.parse(sessionStorage.getItem(key)) || fallback; } catch { return fallback; }
}

function save(key, value) {
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}

function saveProfile(patch) { save(PROFILE_KEY, { ...load(PROFILE_KEY, {}), ...patch }); }

function setNext(ok) {
  const next = $("ob-continue");
  if (!next) return;
  next.classList.toggle("disabled", !ok);
  next.setAttribute("aria-disabled", !ok);
}

// Fills the State select and a dependent LGA select (LGA is disabled until a state is chosen).
function populateLocation(stateEl, lgaEl, state, lga) {
  const fillLga = (s, selected) => {
    const list = s ? NG_LGAS[s] || NG_LGA_FALLBACK : [];
    lgaEl.innerHTML = '<option value="">Select LGA</option>' + list.map((o) => `<option>${esc(o)}</option>`).join("");
    lgaEl.disabled = !s;
    if (selected && list.includes(selected)) lgaEl.value = selected;
  };
  stateEl.innerHTML = '<option value="">Select State</option>' + NG_STATES.map((s) => `<option>${esc(s)}</option>`).join("");
  stateEl.value = NG_STATES.includes(state) ? state : "";
  fillLga(stateEl.value, lga);
  stateEl.addEventListener("change", () => { fillLga(stateEl.value, ""); lgaEl.dispatchEvent(new Event("input", { bubbles: true })); });
}

// Step 3: account details
function initAccount() {
  const form = $("ob-account-form");
  if (!form) return;
  const label = ROLE_LABELS[getRole() || "farmer"];
  $("ob-role-eyebrow").textContent = `${label} registration`;
  $("ob-role-lead").textContent = `Set up the secure sign-in details for your ${label.toLowerCase()} account.`;

  const saved = load(PROFILE_KEY, {});
  populateLocation(form.elements.state, form.elements.lga, saved.state, saved.lga);
  ["fullName", "email", "phone", "language"].forEach((n) => { if (saved[n]) form.elements[n].value = saved[n]; });
  form.elements.terms.checked = !!saved.terms;

  const err = $("ob-form-error");
  const sync = () => {
    const v = (n) => form.elements[n].value.trim();
    saveProfile({
      fullName: v("fullName"), email: v("email"), phone: v("phone"), language: form.elements.language.value,
      state: form.elements.state.value, lga: form.elements.lga.value, terms: form.elements.terms.checked,
    });

    const pw = form.elements.password.value;
    const confirm = form.elements.confirmPassword.value;
    const tooShort = pw.length > 0 && pw.length < 8;
    const mismatch = confirm.length > 0 && confirm !== pw;
    form.elements.password.classList.toggle("is-invalid", tooShort);
    form.elements.confirmPassword.classList.toggle("is-invalid", mismatch);
    err.hidden = !(tooShort || mismatch);
    err.textContent = tooShort ? "Password must be at least 8 characters." : "Passwords do not match.";

    const filled = ["fullName", "email", "phone"].every((n) => v(n)) && form.elements.state.value && form.elements.lga.value;
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"));
    setNext(filled && emailOk && pw.length >= 8 && pw === confirm && form.elements.terms.checked);
  };
  form.addEventListener("input", sync);
  form.addEventListener("change", sync);
  form.addEventListener("submit", (e) => e.preventDefault());
  sync();
}

function initPasswordToggles() {
  document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = $(btn.dataset.togglePassword);
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.querySelector("img").src = `/static/img/onboarding/${show ? "eye-off" : "eye"}.svg`;
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    });
  });
}

// Steps 4-5: fields come from the role's config. The farmer config matches the Figma design;
// other roles use equivalent fields in the same layout.
const CONTACT_FIELD = { name: "contact", label: "Preferred contact details", placeholder: "Phone or email" };

const ROLE_STEPS = {
  farmer: {
    farms: true,
    profile: [
      { name: "farmName", label: "Farm or business name", placeholder: "e.g. Duchess Farm", required: true },
      { name: "farmLocation", label: "Farm location", placeholder: "Town or community", required: true },
      { name: "farmState", label: "State", type: "state", lga: "farmLga", required: true },
      { name: "farmLga", label: "Local government area", type: "lga", required: true },
      { name: "farmAddress", label: "Address or location description", placeholder: "Describe how to locate the farm", wide: true },
      { name: "farmSize", label: "Farm size", placeholder: "e.g. 12 hectares" },
    ],
    operations: [
      { name: "activities", label: "Agricultural activities", placeholder: "e.g. Crop production, storage" },
      { name: "expectedYield", label: "Expected yield", placeholder: "e.g. 80 tonnes per season" },
      CONTACT_FIELD,
      { name: "farmPin", label: "Farm location pin", optional: true, placeholder: "Paste coordinates where GIS is available" },
      { name: "crops", label: "Primary crops or produce", type: "tags", placeholder: "Type a crop and add it", button: "Add crop" },
    ],
  },
  buyer: {
    profile: [
      { name: "orgName", label: "Business name", placeholder: "e.g. Greenfield Foods", required: true },
      { name: "buyerType", label: "Buyer type", options: ["Retailer", "Wholesaler", "Restaurant / Hotel", "Processor", "Individual"] },
      { name: "orgAddress", label: "Business address", placeholder: "Where can suppliers find you?", wide: true },
    ],
    operations: [CONTACT_FIELD, { name: "interests", label: "Products you want to buy", type: "tags", placeholder: "Type a product and add it", button: "Add product" }],
  },
  transporter: {
    profile: [
      { name: "orgName", label: "Company or fleet name", placeholder: "e.g. Swift Haulage", required: true },
      { name: "vehicleType", label: "Main vehicle type", options: ["Motorbike", "Tricycle", "Pickup / Van", "Truck", "Refrigerated truck"] },
      { name: "orgAddress", label: "Base location", placeholder: "Where do your vehicles operate from?", wide: true },
    ],
    operations: [CONTACT_FIELD, { name: "interests", label: "Loads you carry", type: "tags", placeholder: "Type a load type and add it", button: "Add load type" }],
  },
  admin: {
    profile: [
      { name: "inviteCode", label: "Invitation / authorization code", placeholder: "Provided by the Orbital Harvest team", required: true, wide: true },
    ],
    operations: [CONTACT_FIELD, { name: "interests", label: "Areas you will oversee", type: "tags", placeholder: "e.g. Users, payments", button: "Add area" }],
  },
};

function stepFieldHtml(f) {
  const label = `<label for="${f.name}${f.type === "tags" ? "-input" : ""}">${esc(f.label)}${f.optional ? ' <span class="ob-optional">(optional)</span>' : ""}</label>`;
  const wide = f.wide || f.type === "tags" ? " ob-wide" : "";
  let control;
  if (f.type === "tags") {
    control = `<div class="ob-tag-input"><input class="form-control" id="${f.name}-input" placeholder="${esc(f.placeholder)}" autocomplete="off"><button type="button" class="ob-btn ob-btn-outline ob-btn-sm" data-add-tag="${f.name}">${esc(f.button)}</button></div><div class="ob-tags" id="${f.name}-tags"></div>`;
  } else if (f.type === "state" || f.type === "lga" || f.options) {
    const opts = f.options ? f.options.map((o) => `<option>${esc(o)}</option>`).join("") : "";
    control = `<select class="form-select" id="${f.name}" name="${f.name}"${f.required ? " required" : ""}>${opts}</select>`;
  } else {
    control = `<input class="form-control" id="${f.name}" name="${f.name}" placeholder="${esc(f.placeholder || "")}"${f.required ? " required" : ""}>`;
  }
  return `<div class="ob-field${wide}">${label}${control}</div>`;
}

function initStep() {
  const form = $("ob-step-form");
  if (!form) return;
  const step = form.dataset.step;
  const role = getRole() || "farmer";
  const cfg = ROLE_STEPS[role];
  const fields = cfg[step];
  const label = ROLE_LABELS[role];

  $("ob-step-eyebrow").textContent = `${label} profile - ${step === "profile" ? 1 : 2} of 2`;
  $("ob-step-lead").textContent = `Keep it brief for now. You can update your ${label.toLowerCase()} profile later.`;
  $("ob-step-fields").innerHTML = fields.map(stepFieldHtml).join("");

  const profile = load(PROFILE_KEY, {});
  const tags = {};
  const renderTags = (name) => {
    $(`${name}-tags`).innerHTML = tags[name]
      .map((t, i) => `<span class="ob-tag">${esc(t)}<button type="button" data-remove-tag="${name}" data-index="${i}" aria-label="Remove ${esc(t)}"><img src="/static/img/onboarding/close.svg" alt=""></button></span>`)
      .join("");
  };

  fields.forEach((f) => {
    if (f.type === "tags") { tags[f.name] = profile[f.name] || []; renderTags(f.name); }
    else if (f.type === "state") populateLocation($(f.name), $(f.lga), profile[f.name], profile[f.lga]);
    else if (f.type !== "lga" && profile[f.name]) $(f.name).value = profile[f.name];
  });

  const collect = () => {
    const data = {};
    fields.forEach((f) => { data[f.name] = f.type === "tags" ? tags[f.name] : $(f.name).value.trim(); });
    return data;
  };
  const isValid = (data) => fields.every((f) => !f.required || (f.type === "tags" ? data[f.name].length : data[f.name]));
  const sync = () => {
    const data = collect();
    saveProfile(data);
    const ok = isValid(data);
    setNext(ok);
    return ok;
  };

  const addTag = (name) => {
    const input = $(`${name}-input`);
    const value = input.value.trim();
    if (value && !tags[name].some((t) => t.toLowerCase() === value.toLowerCase())) tags[name].push(value);
    input.value = "";
    renderTags(name);
    sync();
  };

  form.addEventListener("input", sync);
  form.addEventListener("change", sync);
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("click", (e) => {
    const add = e.target.closest("[data-add-tag]");
    const remove = e.target.closest("[data-remove-tag]");
    if (add) addTag(add.dataset.addTag);
    if (remove) { tags[remove.dataset.removeTag].splice(Number(remove.dataset.index), 1); renderTags(remove.dataset.removeTag); sync(); }
  });
  form.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.id.endsWith("-input")) { e.preventDefault(); addTag(e.target.id.replace(/-input$/, "")); }
  });

  if (cfg.farms) initFarmCard(step, sync);
  sync();
}

// Farmer only: the count of farms entered. The farm being filled in counts as one, and "Add another farm"
// stores it and starts a blank one (on step 5 it sends the farmer back to step 4 for the new farm).
function initFarmCard(step, sync) {
  const card = $("ob-farm-card");
  const farmKeys = ROLE_STEPS.farmer.profile.map((f) => f.name);
  const farms = load(FARMS_KEY, []);
  const count = farms.length + 1;
  card.hidden = false;
  card.innerHTML = `<img src="/static/img/onboarding/farm.svg" alt="">
    <div class="ob-farm-card-text"><strong>${count} ${count === 1 ? "Farm" : "Farms"} added</strong><span>You can add and edit details individually after registration</span></div>
    <button type="button" class="ob-btn ob-btn-outline" data-add-farm>Add another farm</button>`;

  card.querySelector("[data-add-farm]").addEventListener("click", () => {
    if (step === "profile" && !sync()) {
      const empty = Array.from(document.querySelectorAll("#ob-step-form [required]")).find((el) => !el.value.trim());
      if (empty) { empty.classList.add("is-invalid"); empty.focus(); }
      return;
    }
    const profile = load(PROFILE_KEY, {});
    save(FARMS_KEY, [...farms, Object.fromEntries(farmKeys.map((k) => [k, profile[k] || ""]))]);
    const cleared = { ...profile };
    farmKeys.forEach((k) => delete cleared[k]);
    save(PROFILE_KEY, cleared);
    if (step === "profile") location.reload();
    else location.href = "/onboarding/step-4.html";
  });
}

// Final step: send the user to their workspace
function initFinish() {
  document.querySelectorAll("[data-finish]").forEach((el) => {
    el.href = `/${getRole() || "farmer"}/overview.html`;
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initRoleSelection();
  initAccount();
  initPasswordToggles();
  initStep();
  initFinish();
});
