// Landing page: mobile menu, active nav link while scrolling, access-channel tabs and marketplace filtering.

// Mobile menu
(() => {
  const burger = document.getElementById("lp-burger");
  const links = document.getElementById("lp-links");
  if (!burger || !links) return;
  const setOpen = (open) => {
    links.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  burger.addEventListener("click", () => setOpen(!links.classList.contains("open")));
  links.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
})();

// Highlight the nav link for the section in view
(() => {
  const navLinks = Array.from(document.querySelectorAll("[data-spy]"));
  const sections = navLinks.map((a) => ({ id: a.dataset.spy, el: document.getElementById(a.dataset.spy) })).filter((s) => s.el);
  if (!sections.length) return;
  let ticking = false;
  const update = () => {
    ticking = false;
    let current = "top";
    if (window.scrollY > 120) {
      // The section whose top edge is nearest above the header wins (page order differs from nav order).
      let nearest = -Infinity;
      sections.forEach((s) => {
        const top = s.el.getBoundingClientRect().top;
        if (s.id !== "top" && top <= 140 && top > nearest) { nearest = top; current = s.id; }
      });
    }
    navLinks.forEach((a) => a.classList.toggle("active", a.dataset.spy === current));
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
})();

// Access channel tabs (arrow keys move between tabs)
(() => {
  const tabs = Array.from(document.querySelectorAll("[data-tab]"));
  if (!tabs.length) return;
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); select(tabs[(i + step + tabs.length) % tabs.length], true); }
    });
  });
  select(tabs[0]);
})();

// AI assistant demo: suggested questions get a canned answer; typed questions point to the real assistant.
(() => {
  const body = document.getElementById("lp-chat-body");
  const form = document.getElementById("lp-chat-form");
  const input = document.getElementById("lp-chat-text");
  if (!body || !form) return;

  const ANSWERS = {
    improve: "Yield usually improves with the basics done well: test your soil and manage fertility, use certified seed suited to your area, keep correct spacing, weed on time and keep water supply steady. Tell me your crop and location and I can narrow this down.",
    prices: "Tomato prices tend to move with seasonality and supply volume, transport and storage costs, how quickly the crop spoils, and demand from nearby cities. Prices often rise in the off-season when supply is low.",
    buyers: "List your produce on the Orbital Harvest marketplace with quantity, price and location so buyers can discover and order it. Join the network to get started.",
  };

  const scroll = () => { body.scrollTop = body.scrollHeight; };
  const addUser = (text) => {
    const el = document.createElement("div");
    el.className = "lp-msg lp-msg-user";
    el.textContent = text;
    body.appendChild(el);
    scroll();
  };
  const addAI = (fill) => {
    const row = document.createElement("div");
    row.className = "lp-msg-row";
    const avatar = document.querySelector(".lp-chat-avatar").cloneNode(true);
    const bubble = document.createElement("div");
    bubble.className = "lp-msg lp-msg-ai lp-msg-typing";
    bubble.textContent = "...";
    row.append(avatar, bubble);
    body.appendChild(row);
    scroll();
    setTimeout(() => { bubble.classList.remove("lp-msg-typing"); bubble.textContent = ""; fill(bubble); scroll(); }, 600);
  };

  document.querySelectorAll("[data-ask]").forEach((btn) => btn.addEventListener("click", () => {
    addUser(btn.textContent);
    addAI((el) => { el.textContent = ANSWERS[btn.dataset.ask]; });
  }));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    addUser(text);
    addAI((el) => {
      el.append("This is a preview. The full Orbital AI Assistant is available inside your workspace, so ");
      const link = document.createElement("a");
      link.href = "/onboarding/step-1.html";
      link.textContent = "join Orbital";
      el.append(link, " to ask your own questions.");
    });
  });
})();

// Marketplace search + category filter
(() => {
  const cards = Array.from(document.querySelectorAll(".lp-product"));
  const input = document.getElementById("lp-search");
  const filters = Array.from(document.querySelectorAll(".lp-filter"));
  const empty = document.getElementById("lp-empty");
  if (!cards.length || !input) return;
  let category = "all";

  const apply = () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    cards.forEach((c) => {
      const ok = (category === "all" || c.dataset.category === category) && (!q || c.dataset.search.includes(q));
      c.hidden = !ok;
      if (ok) shown++;
    });
    empty.hidden = shown > 0;
  };

  input.addEventListener("input", apply);
  filters.forEach((f) => f.addEventListener("click", () => {
    category = f.dataset.category;
    filters.forEach((x) => x.classList.toggle("active", x === f));
    apply();
  }));
})();
