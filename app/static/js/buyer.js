// Buyer workspace interactions: marketplace filters, order tabs, delivery selection, overview AI box.
document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;
  if (page === "marketplace") initMarketplace();
  if (page === "my-orders") initOrderTabs();
  if (page === "deliveries") initDeliverySelect();
  if (page === "overview") initAskBox();
});

function initMarketplace() {
  const cards = [...document.querySelectorAll("[data-product]")];
  const search = document.getElementById("by-search");
  const sort = document.getElementById("by-sort");
  const grid = document.getElementById("by-grid");
  const count = document.getElementById("by-count");
  const chips = [...document.querySelectorAll(".by-chip[data-category]")];
  const filters = {
    category: document.getElementById("f-category"),
    state: document.getElementById("f-state"),
    price: document.getElementById("f-price"),
    qty: document.getElementById("f-qty"),
    grade: document.getElementById("f-grade"),
    supplier: document.getElementById("f-supplier"),
  };
  let category = "all";

  function apply() {
    const q = (search.value || "").trim().toLowerCase();
    let shown = 0;
    cards.forEach((c) => {
      const d = c.dataset;
      const ok =
        (category === "all" || d.category === category) &&
        (!filters.state.value || d.state === filters.state.value) &&
        (!filters.grade.value || d.grade === filters.grade.value) &&
        (!filters.supplier.value || d.supplier === filters.supplier.value) &&
        (!filters.price.value || +d.price <= +filters.price.value) &&
        (!filters.qty.value || +d.qty >= +filters.qty.value) &&
        (!q || c.textContent.toLowerCase().includes(q));
      c.classList.toggle("d-none", !ok);
      if (ok) shown++;
    });
    count.textContent = `${shown} product${shown === 1 ? "" : "s"} found`;
    const visible = cards.filter((c) => !c.classList.contains("d-none"));
    const by = sort.value;
    visible.sort((a, b) =>
      by === "price-asc" ? a.dataset.price - b.dataset.price :
      by === "price-desc" ? b.dataset.price - a.dataset.price :
      b.dataset.order - a.dataset.order);
    visible.forEach((c) => grid.appendChild(c));
  }

  chips.forEach((chip) => chip.addEventListener("click", () => {
    category = chip.dataset.category;
    chips.forEach((c) => c.classList.toggle("active", c === chip));
    filters.category.value = category === "all" ? "" : category;
    apply();
  }));
  filters.category.addEventListener("change", () => {
    category = filters.category.value || "all";
    chips.forEach((c) => c.classList.toggle("active", c.dataset.category === category));
    apply();
  });
  [search, sort, filters.state, filters.price, filters.qty, filters.grade, filters.supplier]
    .forEach((el) => el.addEventListener("input", apply));
  document.getElementById("by-search-btn").addEventListener("click", apply);
  document.getElementById("by-clear").addEventListener("click", () => {
    Object.values(filters).forEach((f) => (f.value = ""));
    search.value = "";
    category = "all";
    chips.forEach((c) => c.classList.toggle("active", c.dataset.category === "all"));
    apply();
  });

  // "View Details" fills the shared modal
  document.querySelectorAll("[data-details]").forEach((btn) => btn.addEventListener("click", () => {
    const c = btn.closest("[data-product]");
    document.getElementById("detail-name").textContent = c.dataset.name;
    document.getElementById("detail-body").innerHTML =
      `<p class="mb-1"><b>Supplier:</b> ${c.dataset.supplier}</p>
       <p class="mb-1"><b>Price:</b> ₦${(+c.dataset.price).toLocaleString()} / 50 kg bag</p>
       <p class="mb-1"><b>Available:</b> ${c.dataset.qty} bags</p>
       <p class="mb-0"><b>Grade:</b> ${c.dataset.grade}</p>`;
    new bootstrap.Modal(document.getElementById("detail-modal")).show();
  }));
  apply();
}

function initOrderTabs() {
  const tabs = [...document.querySelectorAll(".by-tab")];
  const rows = [...document.querySelectorAll("[data-status]")];
  tabs.forEach((tab) => tab.addEventListener("click", () => {
    tabs.forEach((t) => t.classList.toggle("active", t === tab));
    const s = tab.dataset.filter;
    rows.forEach((r) => r.classList.toggle("d-none", s !== "all" && r.dataset.status !== s));
  }));
}

function initDeliverySelect() {
  const rows = [...document.querySelectorAll("tr.selectable")];
  const set = (id, v) => (document.getElementById(id).textContent = v);
  rows.forEach((row) => row.addEventListener("click", () => {
    rows.forEach((r) => r.classList.toggle("selected", r === row));
    const d = row.dataset;
    set("hist-ref", `${d.id} · Order ${d.order}`);
    const pill = document.getElementById("hist-pill");
    pill.textContent = d.label;
    pill.className = `by-pill by-pill-${d.status}`;
    // Timeline: `done` steps are checked, the next one is current while moving, the rest pending
    const done = { pending: 1, processing: 3, transit: 3, completed: 5 }[d.status];
    const moving = d.status === "processing" || d.status === "transit";
    document.querySelectorAll(".by-timeline li").forEach((li, i) => {
      li.classList.remove("current", "pending");
      li.querySelector(".by-dot").innerHTML = i < done ? '<i class="bi bi-check2-all"></i>' : "";
      if (i === done && moving) li.classList.add("current");
      else if (i >= done) li.classList.add("pending");
    });
  }));
}

function initAskBox() {
  const form = document.getElementById("ask-form");
  const out = document.getElementById("ask-out");
  const ask = (text) => {
    if (!text.trim()) return;
    out.textContent = `Sample guidance for "${text.trim()}": compare supplier prices, grade and delivery lead time in the Marketplace before placing an order.`;
    out.classList.remove("d-none");
  };
  form.addEventListener("submit", (e) => { e.preventDefault(); ask(form.elements.q.value); });
  document.querySelectorAll("[data-ask]").forEach((b) => b.addEventListener("click", () => {
    form.elements.q.value = b.dataset.ask;
    ask(b.dataset.ask);
  }));
}
