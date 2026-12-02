// Buyer workspace interactions. Each page's init runs only when its key matches <body data-page>.
document.addEventListener("DOMContentLoaded", () => {
  const inits = {
    overview: initOverview,
    marketplace: initMarketplace,
    "my-orders": initOrders,
    farmers: initFarmers,
    deliveries: initDeliveries,
  };
  (inits[document.body.dataset.page] || (() => {}))();
});

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const naira = (n) => "₦" + Number(n).toLocaleString("en-NG");
const modalFor = (el) => bootstrap.Modal.getOrCreateInstance(el);
const MARKETPLACE = "/buyer/marketplace.html";

// Same markup as the pill macro in templates/buyer/_macros.html (used where rows are rendered in JS).
const PILL_LABELS = { pending: "Pending", processing: "Processing", transit: "In Transit", delivered: "Delivered", completed: "Completed", canceled: "Canceled" };
const pillHtml = (status) => `<span class="by-pill by-pill-${status}" data-pill>${PILL_LABELS[status]}</span>`;

// ---------------------------------------------------------------- Overview
function initOverview() {
  // Search card hands off to the marketplace (which reads ?q= and ?category=).
  const search = document.getElementById("by-home-search");
  search.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = search.elements.q.value.trim();
    location.href = MARKETPLACE + (q ? `?q=${encodeURIComponent(q)}` : "");
  });
  document.querySelectorAll("#by-home-chips [data-category]").forEach((chip) =>
    chip.addEventListener("click", () => { location.href = `${MARKETPLACE}?category=${encodeURIComponent(chip.dataset.category)}`; }));

  // Recent orders row menu
  document.querySelector(".by-table tbody").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    location.href = btn.dataset.action === "track" ? "/buyer/deliveries.html" : "/buyer/my-orders.html";
  });

  // Ask AI
  const form = document.getElementById("by-ai-form");
  const input = form.elements.q;
  const reply = document.getElementById("by-ai-reply");
  const ask = (question) => {
    if (!question.trim()) return;
    reply.hidden = false;
    reply.textContent = `Thanks for your question: "${question}". Orbital AI responses will appear here once the assistant is connected.`;
    input.value = "";
  };
  form.addEventListener("submit", (e) => { e.preventDefault(); ask(input.value); });
  document.querySelectorAll("[data-ai-prompt]").forEach((btn) => btn.addEventListener("click", () => ask(btn.dataset.aiPrompt)));
}

// ---------------------------------------------------------------- Marketplace
function initMarketplace() {
  const grid = document.getElementById("by-grid");
  const cards = [...grid.querySelectorAll("[data-product]")];
  const search = document.getElementById("by-search");
  const heroForm = document.getElementById("by-hero-search");
  const heroSearch = document.getElementById("by-hero-q");
  const sort = document.getElementById("by-sort");
  const count = document.getElementById("by-count");
  const empty = document.getElementById("by-empty");
  const chips = [...document.querySelectorAll("#by-chips [data-category], #by-hero-chips [data-category]")];
  const f = {
    category: document.getElementById("f-category"),
    state: document.getElementById("f-state"),
    lga: document.getElementById("f-lga"),
    price: document.getElementById("f-price"),
    qty: document.getElementById("f-qty"),
    grade: document.getElementById("f-grade"),
    avail: document.getElementById("f-availability"),
    supplier: document.getElementById("f-supplier"),
  };
  let category = "all";

  const setCategory = (value) => {
    category = value || "all";
    f.category.value = category === "all" ? "" : category;
  };

  const apply = () => {
    const q = search.value.trim().toLowerCase();
    const lga = f.lga.value.trim().toLowerCase();
    let shown = 0;
    cards.forEach((c) => {
      const d = c.dataset;
      const ok = (category === "all" || d.category === category)
        && (!f.state.value || d.state === f.state.value)
        && (!lga || `${d.lga} ${d.location}`.toLowerCase().includes(lga))
        && (!f.grade.value || d.grade === f.grade.value)
        && (!f.avail.value || d.avail === f.avail.value)
        && (!f.supplier.value || d.supplier === f.supplier.value)
        && (!f.price.value || +d.price <= +f.price.value)
        && (!f.qty.value || +d.qty >= +f.qty.value)
        && (!q || c.textContent.toLowerCase().includes(q));
      c.hidden = !ok;
      if (ok) shown++;
    });
    count.textContent = `${shown} product${shown === 1 ? "" : "s"} found`;
    empty.hidden = shown > 0;

    // Sorting reorders the DOM; "newest" is the original order reversed.
    const by = sort.value;
    [...cards].sort((a, b) =>
      by === "price-asc" ? a.dataset.price - b.dataset.price :
      by === "price-desc" ? b.dataset.price - a.dataset.price :
      b.dataset.order - a.dataset.order).forEach((c) => grid.appendChild(c));

    // Chips: "All categories" is only in the top row; the hero row has none, so nothing is active there for "all".
    chips.forEach((c) => c.classList.toggle("active", c.dataset.category === category));
  };

  chips.forEach((chip) => chip.addEventListener("click", () => {
    // Clicking the active chip again in the hero row clears the category.
    setCategory(chip.dataset.category === category && chip.closest("#by-hero-chips") ? "all" : chip.dataset.category);
    apply();
  }));
  f.category.addEventListener("change", () => { setCategory(f.category.value); apply(); });

  // The two search boxes share one query.
  search.addEventListener("input", () => { heroSearch.value = search.value; apply(); });
  heroSearch.addEventListener("input", () => { search.value = heroSearch.value; apply(); });
  heroForm.addEventListener("submit", (e) => { e.preventDefault(); apply(); });
  [sort, f.state, f.lga, f.price, f.qty, f.grade, f.avail, f.supplier].forEach((el) => el.addEventListener("input", apply));

  document.getElementById("by-clear").addEventListener("click", () => {
    Object.values(f).forEach((el) => (el.value = ""));
    search.value = heroSearch.value = "";
    setCategory("all");
    apply();
  });

  // View Details fills the shared modal.
  const modal = modalFor(document.getElementById("detail-modal"));
  grid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-details]");
    if (!btn) return;
    const d = btn.closest("[data-product]").dataset;
    document.getElementById("detail-name").textContent = d.name;
    document.getElementById("detail-body").innerHTML = `<dl class="row mb-0 small">
      <dt class="col-5">Listing</dt><dd class="col-7">${esc(d.code)}</dd>
      <dt class="col-5">Supplier</dt><dd class="col-7">${esc(d.supplier)}</dd>
      <dt class="col-5">Location</dt><dd class="col-7">${esc(d.location)}</dd>
      <dt class="col-5">Price</dt><dd class="col-7">${naira(d.price)} / 50 kg bag</dd>
      <dt class="col-5">Available</dt><dd class="col-7">${esc(d.qty)} bags</dd>
      <dt class="col-5">Quality / grade</dt><dd class="col-7">${esc(d.grade)}</dd></dl>`;
    modal.show();
  });

  // Deep links from the overview: ?q=maize&category=grains
  const params = new URLSearchParams(location.search);
  if (params.get("q")) search.value = heroSearch.value = params.get("q");
  if (params.get("category")) setCategory(params.get("category").toLowerCase());
  apply();
}

// ---------------------------------------------------------------- Orders
function initOrders() {
  const root = document.querySelector("[data-filter-list]");
  const tbody = document.querySelector("#by-orders-table tbody");
  const emptyMsg = root.querySelector("[data-filter-empty]");
  let current = "all";

  const apply = () => {
    let shown = 0;
    tbody.querySelectorAll("tr").forEach((tr) => {
      const ok = current === "all" || tr.dataset.status === current;
      tr.hidden = !ok;
      if (ok) shown++;
    });
    emptyMsg.hidden = shown > 0;
  };
  root.querySelectorAll(".by-tab").forEach((tab) => tab.addEventListener("click", () => {
    current = tab.dataset.filter;
    root.querySelectorAll(".by-tab").forEach((t) => t.classList.toggle("active", t === tab));
    apply();
  }));

  // Only offer the actions that make sense for the order's status.
  const AVAILABLE = {
    view: () => true,
    track: (s) => ["processing", "transit", "delivered", "completed"].includes(s),
    cancel: (s) => s === "pending",
  };
  tbody.addEventListener("show.bs.dropdown", (e) => {
    const row = e.target.closest("tr");
    row.querySelectorAll("[data-action]").forEach((b) => (b.closest("li").hidden = !AVAILABLE[b.dataset.action](row.dataset.status)));
  });

  const modal = modalFor(document.getElementById("order-modal"));
  tbody.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const row = btn.closest("tr");
    const field = (k) => row.querySelector(`[data-f="${k}"]`).textContent.trim();
    if (btn.dataset.action === "track") location.href = "/buyer/deliveries.html";
    if (btn.dataset.action === "cancel" && confirm("Cancel this order?")) {
      row.dataset.status = "canceled";
      row.querySelector("[data-status-cell]").innerHTML = pillHtml("canceled");
      apply();
    }
    if (btn.dataset.action === "view") {
      document.getElementById("order-modal-title").textContent = field("order");
      document.getElementById("order-modal-body").innerHTML = `<dl class="row mb-0 small">
        <dt class="col-5">Date</dt><dd class="col-7">${esc(field("date"))}</dd>
        <dt class="col-5">Supplier</dt><dd class="col-7">${esc(field("supplier"))}</dd>
        <dt class="col-5">Product</dt><dd class="col-7">${esc(field("product"))}</dd>
        <dt class="col-5">Quantity</dt><dd class="col-7">${esc(field("qty"))}</dd>
        <dt class="col-5">Total</dt><dd class="col-7">${esc(field("total"))}</dd>
        <dt class="col-5">Payment</dt><dd class="col-7">${esc(field("payment"))}</dd>
        <dt class="col-5">Status</dt><dd class="col-7">${pillHtml(row.dataset.status)}</dd></dl>`;
      modal.show();
    }
  });
}

// ---------------------------------------------------------------- Farmers
function initFarmers() {
  const modal = modalFor(document.getElementById("supplier-modal"));
  document.querySelectorAll("[data-view-supplier]").forEach((btn) => btn.addEventListener("click", () => {
    const d = btn.closest(".by-farmer").dataset;
    document.getElementById("supplier-modal-title").textContent = d.name;
    document.getElementById("supplier-modal-body").innerHTML = `<dl class="row mb-0 small">
      <dt class="col-4">Location</dt><dd class="col-8">${esc(d.location)}</dd>
      <dt class="col-4">Products</dt><dd class="col-8">${esc(d.products)}</dd>
      <dt class="col-4">Listings</dt><dd class="col-8">${esc(d.listings)}</dd></dl>`;
    modal.show();
  }));
}

// ---------------------------------------------------------------- Deliveries
// [name, note once done, note while current, note while not reached]
const DELIVERY_STEPS = [
  ["Delivery created", "20 Nov · Record", "Current workflow status", "Awaiting record"],
  ["Transporter assigned", "Balogun Haulage", "Current workflow status", "Awaiting assignment"],
  ["Product picked up", "22 Nov 09:10", "Current workflow status", "Awaiting pickup"],
  ["In transit", "Completed en route", "Current workflow status", "Awaiting pickup"],
  ["Delivered", "Delivered to destination", "Current workflow status", "Awaiting transporter update"],
];

function initDeliveries() {
  const rows = [...document.querySelectorAll(".by-row-select")];
  const steps = document.getElementById("by-dl-steps");
  const sub = steps.closest("section").querySelector(".by-sub");
  const set = (key, value) => (document.querySelector(`[data-dl="${key}"]`).textContent = value);

  const select = (row) => {
    rows.forEach((r) => r.classList.toggle("selected", r === row));
    const d = row.dataset;
    const stage = +d.stage;
    sub.textContent = `${d.id} · Order ${d.order}`;
    document.getElementById("by-dl-pill").innerHTML = pillHtml(d.status);
    set("transporter", d.transporter);
    set("pickup", d.pickup);
    set("pickup-point", d.pickupPoint);
    set("destination", d.destination);
    steps.innerHTML = DELIVERY_STEPS.map(([name, done, current, todo], i) => {
      const state = i < stage ? "done" : i === stage ? "current" : "todo";
      const note = state === "done" ? done : state === "current" ? current : todo;
      return `<li class="${state}"><span class="by-dot">${state === "done" ? '<i class="bi bi-check2-all"></i>' : ""}</span><div><div class="by-step">${esc(name)}</div><div class="by-step-sub">${esc(note)}</div></div></li>`;
    }).join("");
  };

  rows.forEach((r) => {
    r.addEventListener("click", (e) => { if (!e.target.closest(".dropdown")) select(r); });
    r.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && !e.target.closest(".dropdown")) { e.preventDefault(); select(r); }
    });
    r.querySelector('[data-action="view"]').addEventListener("click", () => select(r));
  });
  select(rows[0]);
}
