// Admin workspace behaviour (sample data, no backend yet).
// Tables opt in with [data-adm-table]; data-kind="users" tables manage verification / account state,
// data-kind="records" tables move a record between statuses. Rows carry their data in data-* attributes.
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-adm-table]").forEach(initTable);
});

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const modalFor = (el) => bootstrap.Modal.getOrCreateInstance(el);

// Same markup as the pill macro in templates/admin/_macros.html (used where a cell is re-rendered).
const LABELS = { verified: "Verified record", pending: "Pending review", none: "Not submitted", suspended: "Suspended", invited: "Invited", active: "Active", draft: "Draft", review: "Under review", awaiting: "Awaiting confirmation", processing: "Processing", completed: "Completed", disputed: "Disputed" };
const pillHtml = (status) => `<span class="adm-pill adm-pill-${status}" data-pill>${LABELS[status]}</span>`;

// Status moves available on "records" tables: action -> statuses it applies to, status it leads to.
const RULES = {
  approve: { from: ["draft", "review", "suspended"], to: "active" },
  suspend: { from: ["active"], to: "suspended" },
  dispute: { from: ["awaiting", "processing"], to: "disputed" },
};
// Statuses that share one stat tile (data-stat="review" counts drafts and listings under review).
const statGroup = (status) => (status === "draft" ? "review" : status);

function adjustStat(name, delta) {
  const el = document.querySelector(`[data-stat="${name}"]`);
  if (!el) return;
  el.textContent = Math.max(0, parseInt(el.textContent.replace(/,/g, ""), 10) + delta).toLocaleString("en-NG");
}

// Details modal: static [label, value] pairs from the row, plus its live status.
function showDetails(row) {
  const rows = JSON.parse(row.dataset.detail || "[]");
  const d = row.dataset;
  if (d.verification) rows.push(["Verification", LABELS[d.verification]], ["Account", LABELS[d.account] || d.account]);
  else if (d.status) rows.push(["Status", row.querySelector("[data-pill]").textContent]);
  document.getElementById("adm-detail-title").textContent = d.title;
  document.getElementById("adm-detail-body").innerHTML =
    `<dl class="row mb-0 small">${rows.map(([k, v]) => `<dt class="col-5">${esc(k)}</dt><dd class="col-7">${esc(v)}</dd>`).join("")}</dl>`;
  modalFor(document.getElementById("adm-detail-modal")).show();
}

function initTable(root) {
  const tbody = root.querySelector("tbody");
  const rows = [...tbody.querySelectorAll("tr")];
  const kind = root.dataset.kind;
  const search = document.getElementById("adm-search");
  const filters = [...document.querySelectorAll("[data-filter]")];
  const empty = document.getElementById("adm-empty");

  // ---- Search + filters (only on pages that have a filter bar)
  const matches = (row, key, value) => {
    if (key === "status") return value === row.dataset.verification || (value === "suspended" && row.dataset.account === "suspended");
    return row.dataset[key] === value;
  };
  const apply = () => {
    const q = search ? search.value.trim().toLowerCase() : "";
    let shown = 0;
    rows.forEach((row) => {
      const ok = (!q || row.textContent.toLowerCase().includes(q))
        && filters.every((f) => !f.value || matches(row, f.dataset.filter, f.value));
      row.hidden = !ok;
      if (ok) shown++;
    });
    if (empty) empty.hidden = shown > 0;
  };
  if (search) search.addEventListener("input", apply);
  filters.forEach((f) => f.addEventListener("change", apply));

  // ---- Stat tiles on the user-style pages follow the rows
  const refreshStats = () => {
    const count = (fn) => rows.filter(fn).length;
    const counts = {
      total: rows.length,
      pending: count((r) => r.dataset.verification === "pending"),
      suspended: count((r) => r.dataset.account === "suspended"),
      active: count((r) => r.dataset.account === "active"),
      attention: count((r) => r.dataset.verification === "pending" || r.dataset.verification === "none"),
    };
    Object.entries(counts).forEach(([name, n]) => {
      const el = document.querySelector(`[data-stat="${name}"]`);
      if (el) el.textContent = n;
    });
  };

  // ---- Only offer the actions that make sense for the row's current state
  const available = (row, action) => {
    if (action === "view") return true;
    if (kind === "users") {
      return action === "approve" ? row.dataset.verification !== "verified"
        : action === "suspend" ? row.dataset.account === "active"
        : action === "reactivate" ? row.dataset.account === "suspended" : false;
    }
    return RULES[action] ? RULES[action].from.includes(row.dataset.status) : true;
  };
  root.addEventListener("show.bs.dropdown", (e) => {
    const row = e.target.closest("tr");
    const items = [...row.querySelectorAll("[data-action]")];
    items.forEach((b) => (b.closest("li").hidden = !available(row, b.dataset.action)));
  });

  // ---- Row actions
  tbody.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const row = btn.closest("tr");
    const action = btn.dataset.action;
    if (action === "view") return showDetails(row);

    if (kind === "users") {
      if (action === "approve") row.dataset.verification = "verified";
      if (action === "suspend") row.dataset.account = "suspended";
      if (action === "reactivate") row.dataset.account = "active";
      row.querySelector("[data-verify-cell]").innerHTML =
        pillHtml(row.dataset.verification) + (row.dataset.account === "suspended" ? pillHtml("suspended") : "");
      refreshStats();
      apply();
    } else if (RULES[action]) {
      const prev = row.dataset.status;
      const next = RULES[action].to;
      row.dataset.status = next;
      row.querySelector("[data-status-cell]").innerHTML = pillHtml(next);
      if (statGroup(prev) !== statGroup(next)) { adjustStat(statGroup(prev), -1); adjustStat(statGroup(next), 1); }
    }
  });
}
