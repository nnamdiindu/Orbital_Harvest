// Transporter workspace interactions (sample data, no backend yet).
// Each page's init runs only when its key matches <body data-page>.
document.addEventListener("DOMContentLoaded", () => {
  const inits = {
    overview: initOverview,
    "delivery-requests": initRequests,
    "active-deliveries": initActive,
    vehicles: initVehicles,
  };
  (inits[document.body.dataset.page] || (() => {}))();
});

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const modalFor = (el) => bootstrap.Modal.getOrCreateInstance(el);

// Same markup as the pill macro in templates/transporter/_macros.html (used where it is rendered in JS).
const PILL_LABELS = { new: "New", assigned: "Assigned", awaiting: "Awaiting pickup", picked: "Picked up", transit: "In transit", delivered: "Delivered", completed: "Completed", canceled: "Canceled", available: "Available", maintenance: "Maintenance", released: "Released", pending: "Pending", accepted: "Accepted", declined: "Declined" };
const pillHtml = (status, caps = true) => `<span class="tr-pill tr-pill-${status}${caps ? " caps" : ""}" data-pill>${PILL_LABELS[status]}</span>`;

const detailList = (rows) => `<dl class="row mb-0 small">${rows.map(([k, v]) => `<dt class="col-5">${esc(k)}</dt><dd class="col-7">${esc(v)}</dd>`).join("")}</dl>`;
function showDetails(title, rows) {
  document.getElementById("tr-detail-title").textContent = title;
  document.getElementById("tr-detail-body").innerHTML = detailList(rows);
  modalFor(document.getElementById("tr-detail-modal")).show();
}

// ---------------------------------------------------------------- Requests (overview + delivery-requests)
function requestDetails(card) {
  const d = card.dataset;
  showDetails(`${d.id} · ${d.load}`, [
    ["Load", d.size], ["Pickup", d.pickup], ["Destination", d.destination],
    ["Preferred date", d.date], ["Vehicle", d.vehicle], ["Distance", `${Number(d.km).toLocaleString("en-NG")} km`],
    ["Instructions", d.note],
  ]);
}

// Accept / Decline replace the buttons with the outcome; the overview tile also updates its NEW pill and count.
function bindRequestActions(root) {
  root.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    const card = btn && btn.closest("[data-request]");
    if (!card) return;
    const action = btn.dataset.action;
    if (action === "details") return requestDetails(card);
    if (action !== "accept" && action !== "decline") return;

    const outcome = action === "accept" ? "accepted" : "declined";
    card.dataset.outcome = outcome;
    card.classList.toggle("is-declined", outcome === "declined");
    const head = card.querySelector("[data-pill]");
    const actions = card.querySelector("[data-request-actions]");
    if (head) { head.outerHTML = pillHtml(outcome); actions.remove(); }
    else actions.outerHTML = `<div class="tr-req-done">${pillHtml(outcome)}</div>`;

    const count = document.getElementById("tr-new-count");
    if (count) count.textContent = document.querySelectorAll("[data-request]:not([data-outcome])").length;
  });
}

// ---------------------------------------------------------------- Deliveries (overview + active-deliveries)
const FLOW = ["assigned", "awaiting", "picked", "transit", "delivered"];
const NEXT_LABEL = { awaiting: "Awaiting Pickup", picked: "Picked Up", transit: "In Transit", delivered: "Delivered" };

// Refresh a delivery's pill and its primary button for the current status.
function syncDelivery(el) {
  const status = el.dataset.status;
  el.querySelector("[data-pill-slot]").innerHTML = pillHtml(status);
  const btn = el.querySelector('[data-action="advance"]');
  const next = FLOW[FLOW.indexOf(status) + 1]; // undefined once delivered, or for completed / canceled
  btn.hidden = !next;
  if (next && !btn.hasAttribute("data-keep-label")) btn.textContent = `Mark ${NEXT_LABEL[next]}`;
}

function bindDeliveryActions(root, onChange = () => {}) {
  root.querySelectorAll("[data-delivery]").forEach(syncDelivery);
  root.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    const el = btn && btn.closest("[data-delivery]");
    if (!el) return;
    if (btn.dataset.action === "advance") {
      const next = FLOW[FLOW.indexOf(el.dataset.status) + 1];
      if (!next) return;
      el.dataset.status = next;
      syncDelivery(el);
      onChange();
    }
    if (btn.dataset.action === "details") {
      const d = el.dataset;
      showDetails(`${d.id} · Order ${d.order}`, [
        ["Status", PILL_LABELS[d.status]], ["Product", d.product], ["Quantity", d.qty],
        ["Pickup", d.pickup], ["Destination", d.destination], ["Schedule", d.sched],
        ["Vehicle", d.vehicle], ["Sender", d.sender], ["Receiver", d.receiver],
      ]);
    }
  });
}

// ---------------------------------------------------------------- Overview
function initOverview() {
  bindRequestActions(document);
  bindDeliveryActions(document.getElementById("tr-active-list"));
}

// ---------------------------------------------------------------- Delivery Requests
function initRequests() {
  const list = document.getElementById("tr-req-list");
  bindRequestActions(list);
  const cards = [...list.querySelectorAll("[data-request]")];
  const empty = document.getElementById("tr-req-empty");
  const search = document.getElementById("tr-req-search");
  const f = {
    state: document.getElementById("tr-f-state"),
    category: document.getElementById("tr-f-category"),
    km: document.getElementById("tr-f-km"),
    kg: document.getElementById("tr-f-kg"),
    date: document.getElementById("tr-f-date"),
  };
  const inBucket = (value, bucket, low, high) =>
    bucket === "all" || (bucket === `lt${low}` ? value < low : bucket === `gt${high}` ? value > high : value >= low && value <= high);

  const apply = () => {
    const q = search.value.trim().toLowerCase();
    let shown = 0;
    cards.forEach((c) => {
      const d = c.dataset;
      const ok = (f.state.value === "all" || d.state === f.state.value)
        && (f.category.value === "all" || d.category === f.category.value)
        && (f.date.value === "all" || d.iso === f.date.value)
        && inBucket(+d.km, f.km.value, 100, 500)
        && inBucket(+d.kg, f.kg.value, 1000, 5000)
        && (!q || c.textContent.toLowerCase().includes(q));
      c.hidden = !ok;
      if (ok) shown++;
    });
    empty.hidden = shown > 0;
  };
  [search, ...Object.values(f)].forEach((el) => el.addEventListener("input", apply));
}

// ---------------------------------------------------------------- Active Deliveries
function initActive() {
  const list = document.getElementById("tr-dlist");
  const empty = document.getElementById("tr-dempty");
  const tabs = [...document.querySelectorAll(".tr-tab")];
  let current = "all";

  const apply = () => {
    let shown = 0;
    list.querySelectorAll("[data-delivery]").forEach((el) => {
      const ok = current === "all" || el.dataset.status === current;
      el.hidden = !ok;
      if (ok) shown++;
    });
    empty.hidden = shown > 0;
  };
  bindDeliveryActions(list, apply);
  tabs.forEach((tab) => tab.addEventListener("click", () => {
    current = tab.dataset.filter;
    tabs.forEach((t) => t.classList.toggle("active", t === tab));
    apply();
  }));

  // History row menu
  document.querySelector(".tr-table tbody").addEventListener("click", (e) => {
    if (e.target.closest('[data-action="payment"]')) location.href = "/transporter/earnings.html";
  });
  apply();
}

// ---------------------------------------------------------------- Vehicles
function initVehicles() {
  const vehicles = JSON.parse(document.getElementById("tr-vehicles-data").textContent);
  const grid = document.getElementById("tr-vehicle-grid");
  const empty = document.getElementById("tr-vehicle-empty");
  const form = document.getElementById("tr-vehicle-form");
  const modalEl = document.getElementById("tr-vehicle-modal");
  const FIELDS = ["plate", "capacity", "kind", "area", "description", "status"];

  const render = () => {
    grid.innerHTML = vehicles.map((v, i) => `
      <article class="tr-vcard">
        <div class="tr-vtop"><span class="tr-icon-sq soft lg"><i class="bi bi-truck-front"></i></span>${pillHtml(v.status)}</div>
        <div class="tr-vcode">${esc(v.id)}</div>
        <h2 class="tr-vname">${esc(v.plate)}</h2>
        <div class="tr-vkind">${esc(v.kind)}</div>
        <dl class="tr-vrows">
          <div><dt>Capacity</dt><dd>${esc(v.capacity)}</dd></div>
          <div><dt>Operating area</dt><dd>${esc(v.area)}</dd></div>
          <div><dt>Description</dt><dd>${esc(v.description)}</dd></div>
          <div class="sep"><dt>Assigned deliveries</dt><dd>${esc(v.assigned)}</dd></div>
        </dl>
        <button type="button" class="tr-btn-outline block" data-edit="${i}">View Vehicle</button>
      </article>`).join("");
    empty.hidden = vehicles.length > 0;
  };

  const open = (index) => {
    form.reset();
    const v = vehicles[index];
    document.getElementById("tr-vehicle-title").textContent = v ? `Vehicle ${v.id}` : "Add Vehicle";
    form.elements.index.value = v ? index : "";
    if (v) FIELDS.forEach((k) => (form.elements[k].value = v[k]));
    modalFor(modalEl).show();
  };
  document.querySelector("[data-add-vehicle]").addEventListener("click", () => open(null));
  grid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-edit]");
    if (btn) open(+btn.dataset.edit);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(FIELDS.map((k) => [k, form.elements[k].value.trim()]));
    if (form.elements.index.value === "") {
      const n = Math.max(0, ...vehicles.map((v) => +v.id.replace(/\D/g, ""))) + 1;
      vehicles.push({ id: "VEH-" + String(n).padStart(2, "0"), assigned: 0, ...data });
    } else {
      Object.assign(vehicles[+form.elements.index.value], data);
    }
    modalFor(modalEl).hide();
    render();
  });
  render();
}
