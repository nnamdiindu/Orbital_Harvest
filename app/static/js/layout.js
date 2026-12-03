// Injects the workspace shell (sidebar + topbar) around <main id="page-content">.
// Pages declare: <body data-role="farmer" data-page="overview">
const ROLES = {
  farmer: {
    label: "Farmer Workspace",
    user: { name: "Billy Kimber", sub: "Billy Kimber Farms" },
    rich: true, // fuller topbar from the farmer Figma frames: language dropdown, bell badge, user chevron
    nav: [
      ["overview", "Overview", "bi-grid"],
      ["my-farm", "My Farm", "bi-flower1"],
      ["my-products", "My Products", "bi-box-seam", 3],
      ["marketplace", "Marketplace", "bi-shop"],
      ["orders", "Orders", "bi-clipboard-check", 2],
      ["deliveries", "Deliveries", "bi-truck", 1],
      // Pages not built yet: a sixth item overrides the link.
      ["notifications", "Notifications", "bi-bell", null, "#"],
      ["settings", "Settings", "bi-gear", null, "#"],
    ],
  },
  buyer: {
    label: "Buyer Workspace",
    user: { name: "Billy Kimber", sub: "NIR FOODS LTD" },
    rich: true, // same fuller topbar as the farmer frames
    search: "Search marketplace, orders, suppliers...",
    nav: [
      ["overview", "Overview", "bi-grid"],
      ["marketplace", "Marketplace", "bi-shop"],
      ["my-orders", "My Orders", "bi-clipboard-check", 5],
      ["farmers", "Farmers", "bi-people"],
      ["deliveries", "Deliveries", "bi-truck", 3],
      // Pages not built yet: a sixth item overrides the link.
      ["notifications", "Notifications", "bi-bell", null, "#"],
      ["settings", "Settings", "bi-gear", null, "#"],
    ],
  },
  transporter: {
    label: "Transporter Workspace",
    user: { name: "Kunle Balogu", sub: "KUNLE FOODS LTD" },
    rich: true, // same fuller topbar as the farmer / buyer frames
    search: "Search marketplace, orders, suppliers...",
    nav: [
      ["overview", "Overview", "bi-grid"],
      ["delivery-requests", "Delivery Requests", "bi-pencil-square", 3],
      ["active-deliveries", "Active Deliveries", "bi-truck", 3],
      ["vehicles", "Vehicles", "bi-truck-front"],
      ["earnings", "Earnings / Payments", "bi-credit-card-2-front"],
      // Pages not built yet: a sixth item overrides the link.
      ["notifications", "Notifications", "bi-bell", 3, "#"],
      ["settings", "Settings", "bi-gear", null, "#"],
    ],
  },
  admin: {
    label: "Administrator Control Centre",
    user: { name: "Anna B", sub: "Admin" },
    rich: true, // same fuller topbar as the other workspaces
    search: "Search users, orders, listings, transactions..",
    // Farmer / Buyer / Transporter Management are tabs inside User Management (their pages set data-nav).
    nav: [
      ["overview", "Overview", "bi-grid"],
      ["user-management", "User Management", "bi-people", 3],
      ["product-listings", "Product Listings", "bi-boxes"],
      ["payments", "Payments & Transactions", "bi-clipboard-check"],
      ["deliveries", "Deliveries & Logistics", "bi-truck"],
      // Pages not built yet: a sixth item overrides the link.
      ["notifications", "Notifications", "bi-bell", null, "#"],
      ["settings", "Settings", "bi-gear", null, "#"],
    ],
  },
};

function renderShell() {
  const { role, page } = document.body.dataset;
  const current = document.body.dataset.nav || page; // a page can highlight a different nav item via data-nav
  const cfg = ROLES[role];
  const content = document.getElementById("page-content");
  if (!cfg || !content) return;

  const initial = cfg.user.name.charAt(0);
  const links = cfg.nav
    .map(([slug, label, icon, count, href]) => `
      <a href="${href || `/${role}/${slug}.html`}" class="${slug === current ? "active" : ""}">
        <i class="bi ${icon}"></i><span>${label}</span>${count ? `<span class="oh-count">${count}</span>` : ""}
      </a>`)
    .join("");

  const sidebar = `
    <aside class="oh-sidebar" id="oh-sidebar">
      <a class="oh-brand" href="/"><i class="bi bi-flower2"></i>ORBITAL HARVEST</a>
      <div class="oh-role-label">${cfg.label}</div>
      <nav class="oh-nav">${links}</nav>
      <div class="oh-sidebar-footer">
        <div class="d-flex align-items-center gap-2 mb-3 px-2">
          <span class="oh-avatar">${initial}</span>
          <div class="small lh-sm"><div class="text-white fw-medium">${cfg.user.name}</div><div class="opacity-75" style="font-size:.65rem">${cfg.user.sub}</div></div>
        </div>
        <a class="d-flex align-items-center gap-2 px-2 text-white text-decoration-none" href="/"><i class="bi bi-box-arrow-left"></i>Sign Out</a>
      </div>
    </aside>`;

  const topbar = `
    <header class="oh-topbar">
      <button class="btn btn-light oh-menu-toggle" id="oh-menu-toggle" aria-label="Menu"><i class="bi bi-list"></i></button>
      <div class="oh-search"><i class="bi bi-search"></i><input type="search" placeholder="${cfg.search || "Search products, orders, buyers..."}" /></div>
      <div class="ms-auto d-flex align-items-center gap-2">
        <button class="btn btn-light btn-sm d-none d-md-inline-flex align-items-center gap-1 oh-lang-btn"><i class="bi bi-translate"></i> EN${cfg.rich ? ' <i class="bi bi-chevron-down"></i>' : ""}</button>
        <button class="btn btn-oh-light btn-sm d-flex align-items-center gap-1"><i class="bi bi-stars"></i> Ask AI</button>
        <button class="btn btn-light btn-sm position-relative" aria-label="Notifications"><i class="bi bi-bell"></i>${cfg.rich ? '<span class="oh-bell-badge">3</span>' : ""}</button>
        ${cfg.rich
          ? `<span class="d-none d-md-flex align-items-center gap-2 ms-2"><span class="oh-avatar oh-avatar-soft">${initial}</span><span class="lh-sm"><span class="d-block small fw-semibold">${cfg.user.name}</span><span class="d-block oh-user-sub">${cfg.user.sub}</span></span><i class="bi bi-chevron-down small"></i></span>`
          : `<span class="d-none d-md-flex align-items-center gap-2 ms-2"><span class="oh-avatar">${initial}</span><span class="small">${cfg.user.name}</span></span>`}
      </div>
    </header>`;

  const main = document.createElement("div");
  main.className = "oh-main";
  main.innerHTML = topbar;
  content.classList.add("oh-content");
  content.parentNode.insertBefore(main, content);
  main.appendChild(content);
  document.body.insertAdjacentHTML("afterbegin", sidebar);

  document.getElementById("oh-menu-toggle").addEventListener("click", () =>
    document.getElementById("oh-sidebar").classList.toggle("open"));
}

document.addEventListener("DOMContentLoaded", renderShell);
