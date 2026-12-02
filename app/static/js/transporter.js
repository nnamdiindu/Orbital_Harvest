// Transporter workspace behaviour (sample data, no backend yet)
const REQUESTS = [1, 2, 3].map(() => ({
  id: "REQ-0909", load: "Fresh Roma Tomatoes", size: "42 crates - approx. 840 kg",
  pickup: "Sabon Gari farm gate, Zaira", destination: "Wuse produce depot, Abuja",
  date: "28 Nov 2026 . 06:30", vehicle: "Covered light truck", note: "Call the sender before entering the farm",
}));

const ACTIVE = [
  { id: "DLV-80418", order: "OH-240618", load: "Premium Red Maize", size: "80 bags -appro. 4 tonnes", when: "25 Nov 2026 - 08:00", status: "In transit", cls: "transit" },
  { id: "DLV-80418", order: "OH-240618", load: "Premium Red Maize", size: "80 bags -appro. 4 tonnes", when: "25 Nov 2026 - 08:00", status: "Awaiting pickup", cls: "pending" },
];

const SCHEDULE = [
  ["25", "WED", "In transit - DLV-80418", "Ikeja delivery"],
  ["26", "THU", "In transit - DLV-80418", "Ikeja delivery"],
  ["27", "FRI", "Pending - REQ-80418", "Awaiting response"],
  ["28", "SAT", "Pending - REQ-80418", "Awaiting response"],
];

const VEHICLES = [
  { plate: "TRK - 204", desc: "Covered medium - duty truck - 8 tonnes", count: 1, status: "Assigned", cls: "transit" },
  { plate: "TRK - 204", desc: "Covered medium - duty truck - 8 tonnes", count: 0, status: "Maintenance", cls: "pending" },
  { plate: "TRK - 204", desc: "Covered medium - duty truck - 8 tonnes", count: 0, status: "Maintenance", cls: "pending" },
];

function requestCard(r, i) {
  return `
    <div class="col-lg-4" data-request="${i}">
      <article class="tr-request">
        <div class="d-flex align-items-center justify-content-between">
          <div><div class="tr-meta-label">Request</div><strong>${r.id}</strong></div>
          <span class="oh-badge oh-badge-info">NEW</span>
        </div>
        <hr>
        <div class="d-flex gap-2 align-items-center">
          <span class="tr-load-icon"><i class="bi bi-box-seam"></i></span>
          <div><strong>${r.load}</strong><div class="text-secondary">${r.size}</div></div>
        </div>
        <div><div class="tr-meta-label">Pickup</div>${r.pickup}</div>
        <div><div class="tr-meta-label">Destination</div>${r.destination}</div>
        <hr>
        <div><div class="tr-meta-label">Preferred date</div>${r.date}</div>
        <div><div class="tr-meta-label">Vehicle</div>${r.vehicle}</div>
        <div><div class="tr-meta-label">Instructions</div>${r.note}</div>
        <div class="d-flex gap-2 mt-auto">
          <button class="btn btn-oh-outline btn-sm flex-fill" data-action="decline">Decline</button>
          <button class="btn btn-oh btn-sm flex-fill" data-action="accept">Accept Request</button>
        </div>
      </article>
    </div>`;
}

function activeCard(d) {
  return `
    <article class="tr-delivery">
      <span class="tr-load-icon"><i class="bi bi-truck"></i></span>
      <div class="d-flex justify-content-between flex-wrap gap-2">
        <div><strong>${d.id}</strong><div class="text-secondary">${d.order}</div></div>
      </div>
      <div class="tr-cols" style="grid-column:1/-1">
        <div><div class="tr-meta-label">Route</div>Sabon Gari &rarr; Ikeja</div>
        <div><div class="tr-meta-label">Sender / Receiver</div>Billy Kimber Farms / Nara Foods</div>
        <div><div class="tr-meta-label">Load</div>${d.load}<div class="text-secondary">${d.size}</div></div>
      </div>
      <div class="tr-footer">
        <div><span class="tr-meta-label">Scheduled</span><div>${d.when}</div></div>
        <span class="oh-badge oh-badge-${d.cls}">${d.status.toUpperCase()}</span>
        <button class="btn btn-oh btn-sm" data-action="update-status">Update Status</button>
      </div>
    </article>`;
}

function renderOverview() {
  const reqs = document.getElementById("request-list");
  if (!reqs) return;
  reqs.innerHTML = REQUESTS.map(requestCard).join("");
  document.getElementById("active-list").innerHTML = ACTIVE.map(activeCard).join("");
  document.getElementById("schedule-list").innerHTML = SCHEDULE.map(([n, day, t, s]) => `
    <div class="tr-schedule-item">
      <div class="tr-schedule-date"><strong>${n}</strong><span>${day}</span></div>
      <div><div class="fw-medium">${t}</div><div class="text-secondary">${s}</div></div>
    </div>`).join("");
  document.getElementById("vehicle-list").innerHTML = VEHICLES.map((v) => `
    <div class="tr-vehicle">
      <span class="tr-load-icon"><i class="bi bi-truck"></i></span>
      <div class="flex-grow-1"><strong>${v.plate}</strong><div class="text-secondary">${v.desc}</div>
        <div class="text-secondary">Assigned deliveries <strong class="text-dark">${v.count}</strong></div></div>
      <span class="oh-badge oh-badge-${v.cls}">${v.status}</span>
    </div>`).join("");

  // Accept / decline remove the card; the pending-requests stat follows.
  reqs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    btn.closest("[data-request]").remove();
    const stat = document.querySelector(".oh-stat-value");
    if (stat) stat.textContent = reqs.children.length;
  });

  // Advance a delivery's status.
  document.getElementById("active-list").addEventListener("click", (e) => {
    const btn = e.target.closest('[data-action="update-status"]');
    if (!btn) return;
    const badge = btn.closest(".tr-footer").querySelector(".oh-badge");
    const done = badge.textContent === "IN TRANSIT";
    badge.textContent = done ? "DELIVERED" : "IN TRANSIT";
    badge.className = `oh-badge oh-badge-${done ? "completed" : "transit"}`;
  });
}

document.addEventListener("DOMContentLoaded", renderOverview);
