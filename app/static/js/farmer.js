// Farmer workspace interactions. Each page's init runs only when its key matches <body data-page>.
document.addEventListener("DOMContentLoaded", () => {
  const inits = {
    overview: initAskAI,
    "my-farm": initMyFarm,
    "my-products": initMyProducts,
    marketplace: initMarketplace,
    orders: initOrders,
    deliveries: initDeliveries,
  };
  (inits[document.body.dataset.page] || (() => {}))();
});

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const naira = (n) => "₦" + Number(n).toLocaleString("en-NG");
const modalFor = (el) => bootstrap.Modal.getOrCreateInstance(el);

// Same markup as the macro in templates/farmer/_macros.html (used where rows are rendered in JS).
const PILL_LABELS = { pending: "Pending", processing: "Processing", confirmed: "Confirmed", completed: "Completed", cancelled: "Canceled", active: "Active", draft: "Draft", inactive: "Inactive" };
function pillHtml(status, small = false) {
  const icon = status === "active" ? '<i class="bi bi-check2"></i>' : status === "draft" ? '<i class="bi bi-clock"></i>' : "";
  return `<span class="fm-pill fm-pill-${status}${small ? " sm" : ""}" data-pill>${icon}${PILL_LABELS[status]}</span>`;
}

// Underline tabs filter table rows inside [data-filter-list] by data-status ("all" shows everything).
function initTabFilter() {
  const root = document.querySelector("[data-filter-list]");
  if (!root) return () => {};
  const empty = root.querySelector("[data-filter-empty]");
  let current = "all";
  const apply = () => {
    let shown = 0;
    root.querySelectorAll("tbody tr").forEach((tr) => {
      const ok = current === "all" || tr.dataset.status === current;
      tr.hidden = !ok;
      if (ok) shown++;
    });
    if (empty) empty.hidden = shown > 0;
  };
  root.querySelectorAll(".fm-utab").forEach((tab) => tab.addEventListener("click", () => {
    current = tab.dataset.filter;
    root.querySelectorAll(".fm-utab").forEach((t) => t.classList.toggle("active", t === tab));
    apply();
  }));
  return apply;
}

// Overview: Ask AI box
function initAskAI() {
  const form = document.getElementById("fm-ai-form");
  if (!form) return;
  const input = form.querySelector("input");
  const reply = document.getElementById("fm-ai-reply");
  const ask = (question) => {
    if (!question.trim()) return;
    reply.hidden = false;
    reply.textContent = `Thanks for your question: "${question}". Orbital AI responses will appear here once the assistant is connected.`;
    input.value = "";
  };
  form.addEventListener("submit", (e) => { e.preventDefault(); ask(input.value); });
  document.querySelectorAll("[data-ai-prompt]").forEach((btn) =>
    btn.addEventListener("click", () => ask(btn.dataset.aiPrompt)));
}

// ---------------------------------------------------------------- My Farm
function initMyFarm() {
  // Edit Profile / Edit Contact: modal fields mirror the [data-bind] text on the page.
  document.querySelectorAll("[data-edit-modal]").forEach((btn) => btn.addEventListener("click", () => {
    const el = document.getElementById(btn.dataset.editModal);
    [...el.querySelector("form").elements].forEach((f) => {
      const src = f.name && document.querySelector(`[data-bind="${f.name}"]`);
      if (src) f.value = src.textContent.trim();
    });
    modalFor(el).show();
  }));
  document.querySelectorAll("[data-bind-form]").forEach((form) => form.addEventListener("submit", (e) => {
    e.preventDefault();
    [...form.elements].forEach((f) => {
      if (f.name) document.querySelectorAll(`[data-bind="${f.name}"]`).forEach((n) => (n.textContent = f.value.trim()));
    });
    modalFor(form.closest(".modal")).hide();
  }));

  // Farm images: previews are local to this page view.
  const input = document.getElementById("fm-image-input");
  document.getElementById("fm-add-images").addEventListener("click", () => input.click());
  input.addEventListener("change", () => {
    const grid = document.getElementById("fm-photos");
    [...input.files].forEach((file) => {
      const img = document.createElement("img");
      img.className = "fm-photo";
      img.alt = file.name;
      img.src = URL.createObjectURL(file);
      grid.appendChild(img);
    });
    input.value = "";
  });

  // Crops: rendered from JSON embedded in the page; add / edit / delete are in-memory only.
  let crops = JSON.parse(document.getElementById("fm-crops-data").textContent);
  const list = document.getElementById("fm-crops");
  const form = document.getElementById("fm-crop-form");
  const modalEl = document.getElementById("fm-crop-modal");
  const del = document.getElementById("fm-crop-delete");

  const render = () => {
    list.innerHTML = crops.map((c, i) => `
      <div class="fm-crop">
        <div class="fm-crop-main">
          <span class="fm-crop-icon"><i class="bi bi-flower1"></i></span>
          <div>
            <div class="fm-crop-name">${esc(c.name)} ${pillHtml(c.status, true)}</div>
            <div class="fm-crop-stage">${esc(c.stage)}</div>
            <div class="fm-crop-note">${esc(c.note)}</div>
          </div>
        </div>
        <div><div class="fm-kv-label">Harvest period</div><div class="fm-kv-value">${esc(c.harvest)}</div></div>
        <div><div class="fm-kv-label">Available quantity</div><div class="fm-kv-value">${esc(c.qty)}</div></div>
        <button type="button" class="fm-icon-btn" data-edit-crop="${i}" aria-label="Edit ${esc(c.name)}"><i class="bi bi-gear"></i></button>
      </div>`).join("");
  };

  const open = (index) => {
    form.reset();
    const c = crops[index];
    document.getElementById("fm-crop-title").textContent = c ? "Edit Crop" : "Add Crop";
    form.elements.index.value = c ? index : "";
    if (c) ["name", "status", "stage", "harvest", "qty", "note"].forEach((k) => (form.elements[k].value = c[k]));
    del.hidden = !c;
    modalFor(modalEl).show();
  };
  document.querySelector("[data-add-crop]").addEventListener("click", () => open(null));
  list.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-edit-crop]");
    if (btn) open(+btn.dataset.editCrop);
  });
  del.addEventListener("click", () => {
    if (!confirm("Delete this crop record?")) return;
    crops.splice(+form.elements.index.value, 1);
    modalFor(modalEl).hide();
    render();
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = form.elements;
    const data = { name: f.name.value.trim(), status: f.status.value, stage: f.stage.value, harvest: f.harvest.value.trim(), qty: f.qty.value.trim(), note: f.note.value.trim() };
    if (f.index.value === "") crops.push(data); else crops[+f.index.value] = data;
    modalFor(modalEl).hide();
    render();
  });
  render();
}

// ---------------------------------------------------------------- My Products
function initMyProducts() {
  let products = JSON.parse(document.getElementById("fm-products-data").textContent);
  const list = document.getElementById("fm-product-list");
  const empty = document.getElementById("fm-product-empty");
  const search = document.getElementById("fm-product-search");
  const form = document.getElementById("fm-product-form");
  const modalEl = document.getElementById("fm-product-modal");
  const FIELDS = ["name", "category", "status", "location", "qty", "unit", "price"];

  const counts = () => {
    const n = (s) => products.filter((p) => p.status === s).length;
    document.getElementById("fm-count-total").textContent = products.length;
    document.getElementById("fm-count-active").textContent = n("active");
    document.getElementById("fm-count-draft").textContent = n("draft");
    document.getElementById("fm-count-inactive").textContent = n("inactive");
  };

  const menu = (p, i) => {
    const moves = ["active", "draft", "inactive"].filter((s) => s !== p.status)
      .map((s) => `<li><button type="button" class="dropdown-item" data-action="status" data-status="${s}" data-index="${i}">Mark ${s}</button></li>`).join("");
    return `<div class="dropdown">
      <button type="button" class="fm-kebab" data-bs-toggle="dropdown" data-bs-popper-config='{"strategy":"fixed"}' aria-label="Actions for ${esc(p.name)}"><i class="bi bi-three-dots-vertical"></i></button>
      <ul class="dropdown-menu dropdown-menu-end">
        <li><button type="button" class="dropdown-item" data-action="edit" data-index="${i}">Edit product</button></li>${moves}
        <li><hr class="dropdown-divider"></li>
        <li><button type="button" class="dropdown-item text-danger" data-action="delete" data-index="${i}">Delete</button></li>
      </ul></div>`;
  };

  const row = (p, i) => `
    <div class="fm-prow">
      <div class="fm-prow-main">
        ${p.img ? `<img class="fm-thumb" src="${esc(p.img)}" alt="${esc(p.name)}">` : `<span class="fm-thumb"><i class="bi bi-image"></i></span>`}
        <div>
          <div class="fm-code">${esc(p.id)} · ${esc(p.category)} ${pillHtml(p.status, true)}</div>
          <div class="fm-prow-name">${esc(p.name)}</div>
          <div class="fm-prow-loc">${esc(p.location)}</div>
        </div>
      </div>
      <div><div class="fm-kv-label">Available</div><div class="fm-kv-value">${esc(p.qty)} ${esc(p.unit)}</div></div>
      <div><div class="fm-kv-label">Price / unit</div><div class="fm-kv-value">${naira(p.price)}</div></div>
      ${menu(p, i)}
    </div>`;

  const render = () => {
    const q = search.value.trim().toLowerCase();
    const rows = products.map((p, i) => [p, i]).filter(([p]) => !q || `${p.name} ${p.category} ${p.location} ${p.id}`.toLowerCase().includes(q));
    list.innerHTML = rows.map(([p, i]) => row(p, i)).join("");
    empty.hidden = rows.length > 0;
    counts();
  };

  const open = (index) => {
    form.reset();
    const p = products[index];
    document.getElementById("fm-product-modal-title").textContent = p ? "Edit Product" : "Add Product";
    form.elements.index.value = p ? index : "";
    if (p) FIELDS.forEach((k) => (form.elements[k].value = p[k]));
    modalFor(modalEl).show();
  };
  document.querySelectorAll("[data-add-product]").forEach((b) => b.addEventListener("click", () => open(null)));
  search.addEventListener("input", render);

  list.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const i = +btn.dataset.index;
    if (btn.dataset.action === "edit") open(i);
    if (btn.dataset.action === "status") { products[i].status = btn.dataset.status; render(); }
    if (btn.dataset.action === "delete" && confirm("Delete this product listing?")) { products.splice(i, 1); render(); }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = form.elements;
    const data = { name: f.name.value.trim(), category: f.category.value, status: f.status.value, location: f.location.value.trim(), qty: +f.qty.value, unit: f.unit.value, price: +f.price.value };
    if (!data.name || !data.qty || !data.price) return;
    if (f.index.value === "") {
      const n = Math.max(0, ...products.map((p) => +p.id.replace(/\D/g, ""))) + 1;
      products.unshift({ id: "PRD-" + String(n).padStart(3, "0"), img: "", ...data });
    } else {
      Object.assign(products[+f.index.value], data);
    }
    modalFor(modalEl).hide();
    render();
  });
  render();
}

// ---------------------------------------------------------------- Marketplace
function initMarketplace() {
  const cards = [...document.querySelectorAll("#fm-mkt-grid .fm-mkt")];
  const search = document.getElementById("fm-mkt-search");
  const category = document.getElementById("fm-mkt-category");
  const location = document.getElementById("fm-mkt-location");
  const chips = [...document.querySelectorAll("#fm-mkt-chips .fm-chip-pill")];
  const empty = document.getElementById("fm-mkt-empty");
  const sub = document.getElementById("fm-mkt-grid").closest("section").querySelector(".fm-card-sub");

  const apply = () => {
    const q = search.value.trim().toLowerCase();
    let shown = 0;
    cards.forEach((c) => {
      const ok = (category.value === "all" || c.dataset.category === category.value)
        && (location.value === "all" || c.dataset.state === location.value)
        && (!q || c.textContent.toLowerCase().includes(q));
      c.hidden = !ok;
      if (ok) shown++;
    });
    sub.textContent = `${shown} listing${shown === 1 ? "" : "s"} match${shown === 1 ? "es" : ""} your filter`;
    empty.hidden = shown > 0;
    chips.forEach((c) => c.classList.toggle("active", c.dataset.category === category.value));
  };
  chips.forEach((c) => c.addEventListener("click", () => { category.value = c.dataset.category; apply(); }));
  [search, category, location].forEach((el) => el.addEventListener("input", apply));

  const modalBody = document.getElementById("fm-mkt-modal-body");
  const modal = modalFor(document.getElementById("fm-mkt-modal"));
  document.querySelectorAll("[data-details]").forEach((btn) => btn.addEventListener("click", () => {
    const d = btn.closest(".fm-mkt").dataset;
    document.getElementById("fm-mkt-modal-title").textContent = d.name;
    modalBody.innerHTML = `<dl class="row mb-0 small">
      <dt class="col-5 fw-normal fm-muted">Listing</dt><dd class="col-7 fw-semibold">${esc(d.code)}</dd>
      <dt class="col-5 fw-normal fm-muted">Price</dt><dd class="col-7 fw-semibold">${naira(d.price)} / ${esc(d.unit)}</dd>
      <dt class="col-5 fw-normal fm-muted">Location</dt><dd class="col-7 fw-semibold">${esc(d.location)}</dd></dl>`;
    modal.show();
  }));
  apply();
}

// ---------------------------------------------------------------- Orders
function initOrders() {
  const apply = initTabFilter();
  const tbody = document.querySelector("#fm-orders-table tbody");
  // action -> [status it applies to, status it moves the order to]
  const RULES = { accept: ["pending", "confirmed"], decline: ["pending", "cancelled"], process: ["confirmed", "processing"], complete: ["processing", "completed"] };

  // Only offer the actions that make sense for the order's current status.
  tbody.addEventListener("show.bs.dropdown", (e) => {
    const row = e.target.closest("tr");
    const menu = row.querySelector(".dropdown-menu");
    let any = false;
    menu.querySelectorAll("[data-action]").forEach((b) => {
      const ok = RULES[b.dataset.action][0] === row.dataset.status;
      b.closest("li").hidden = !ok;
      any = any || ok;
    });
    let none = menu.querySelector("[data-none]");
    if (!none) {
      menu.insertAdjacentHTML("beforeend", '<li data-none><span class="dropdown-item-text fm-muted small">No actions available</span></li>');
      none = menu.querySelector("[data-none]");
    }
    none.hidden = any;
  });

  tbody.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const row = btn.closest("tr");
    const next = RULES[btn.dataset.action][1];
    row.dataset.status = next;
    row.querySelector("[data-status-cell]").innerHTML = pillHtml(next);
    apply();
  });

  document.getElementById("fm-export").addEventListener("click", () => {
    const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
    const lines = [["Order", "Date", "Buyer", "Location", "Product", "Quantity", "Total", "Payment", "Status"].map(q).join(",")];
    tbody.querySelectorAll("tr:not([hidden])").forEach((tr) => {
      const c = tr.children;
      const two = (td) => [td.querySelector(".strong").textContent, td.querySelector(".sub").textContent];
      lines.push([...two(c[0]), ...two(c[1]), c[2].textContent, c[3].textContent, c[4].textContent, c[5].textContent, c[6].textContent].map((s) => q(s.trim())).join(","));
    });
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "orders.csv" });
    a.click();
    URL.revokeObjectURL(url);
  });
}

// ---------------------------------------------------------------- Deliveries
const DELIVERY_STEPS = [
  ["Delivery created", "20 Nov- Record"],
  ["Transporter assigned", "Balogun Haulage"],
  ["Product picked up", "22 Nov 09:10"],
  ["In transit", "Current workflow status"],
  ["Delivered", "Awaiting transporter update"],
];

function initDeliveries() {
  const rows = [...document.querySelectorAll(".fm-row-select")];
  const steps = document.getElementById("fm-dl-steps");
  const sub = document.getElementById("fm-dl-steps").closest("section").querySelector(".fm-card-sub");

  const select = (row) => {
    rows.forEach((r) => r.classList.toggle("selected", r === row));
    const d = row.dataset;
    const stage = +d.stage;
    sub.textContent = `${d.id} · Order ${d.order}`;
    document.getElementById("fm-dl-pill").innerHTML = pillHtml(d.status);
    document.querySelector('[data-dl="transporter"]').textContent = d.transporter;
    document.querySelector('[data-dl="pickup"]').textContent = d.pickup;
    document.querySelector('[data-dl="pickup-point"]').textContent = d.pickupPoint;
    document.querySelector('[data-dl="destination"]').textContent = d.destination;
    steps.innerHTML = DELIVERY_STEPS.map(([name, note], i) => {
      const state = i < stage ? "done" : i === stage ? "current" : "todo";
      const text = state === "done" && name === "In transit" ? "Completed en route" : state === "done" && name === "Delivered" ? "Delivered to destination" : note;
      return `<li class="${state}"><span class="fm-tl-dot">${state === "done" ? '<i class="bi bi-check2-all"></i>' : ""}</span><div><div class="fm-tl-name">${esc(name)}</div><div class="fm-tl-note">${esc(text)}</div></div></li>`;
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
