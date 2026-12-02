// Admin workspace behaviour: trend bars and filterable user table.
function renderBars(el) {
  const values = el.dataset.values.split(",").map(Number);
  const max = Math.max(...values);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
  el.innerHTML = `<div class="adm-bars">${values
    .map((v, i) => `<div class="bar" style="height:${(v / max) * 100}%" title="${months[i]}: ${v}"></div>`)
    .join("")}</div><div class="adm-bar-labels">${months.map((m) => `<span>${m}</span>`).join("")}</div>`;
}

function initUserTable(table) {
  const search = document.getElementById("adm-search");
  const filters = [...document.querySelectorAll("[data-filter]")];
  const rows = [...table.querySelectorAll("tbody tr")];
  const empty = document.getElementById("adm-empty");

  const apply = () => {
    const q = search.value.trim().toLowerCase();
    let visible = 0;
    rows.forEach((row) => {
      const matchesText = !q || row.textContent.toLowerCase().includes(q);
      const matchesFilters = filters.every((f) => !f.value || row.dataset[f.dataset.filter] === f.value);
      const show = matchesText && matchesFilters;
      row.hidden = !show;
      if (show) visible++;
    });
    if (empty) empty.hidden = visible > 0;
  };

  search.addEventListener("input", apply);
  filters.forEach((f) => f.addEventListener("change", apply));

  // Row actions: approve verification / suspend account
  table.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const row = btn.closest("tr");
    const pill = row.querySelector(".adm-pill");
    if (btn.dataset.action === "approve") {
      pill.className = "adm-pill verified";
      pill.textContent = "Verified record";
      row.dataset.verification = "verified";
    } else if (btn.dataset.action === "suspend") {
      pill.className = "adm-pill suspended";
      pill.textContent = "Suspended";
      row.dataset.verification = "suspended";
    }
    apply();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-values]").forEach(renderBars);
  const table = document.getElementById("adm-users");
  if (table) initUserTable(table);
});
