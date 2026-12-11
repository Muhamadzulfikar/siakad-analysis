import { qs, qsa } from "../utils/dom.js";

const ACTIVE_LINK = ["bg-white/10", "text-paper"];
const INACTIVE_LINK = ["text-paper/60"];

export function initLayout() {
  const sidebar = qs("#sidebar");
  const backdrop = qs("#sidebar-backdrop");
  const menuButton = qs("#menu-button");

  const closeDrawer = () => {
    sidebar?.classList.add("-translate-x-full");
    backdrop?.classList.add("hidden");
    document.body.classList.remove("overflow-hidden");
    menuButton?.setAttribute("aria-expanded", "false");
  };

  const openDrawer = () => {
    sidebar?.classList.remove("-translate-x-full");
    backdrop?.classList.remove("hidden");
    document.body.classList.add("overflow-hidden");
    menuButton?.setAttribute("aria-expanded", "true");
  };

  menuButton?.addEventListener("click", openDrawer);
  backdrop?.addEventListener("click", closeDrawer);

  qsa("[data-route-link]").forEach((link) => {
    link.addEventListener("click", closeDrawer);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeDrawer();
    }
  });

  document.addEventListener("route:change", (event) => {
    const hash = event.detail?.hash;

    qsa("[data-route-link]").forEach((link) => {
      const active = link.dataset.routeLink === hash;
      const dot = link.querySelector("[data-nav-dot]");

      ACTIVE_LINK.forEach((className) => link.classList.toggle(className, active));
      INACTIVE_LINK.forEach((className) => link.classList.toggle(className, !active));

      if (dot) {
        dot.classList.toggle("opacity-100", active);
        dot.classList.toggle("opacity-0", !active);
      }

      if (active) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  });
}
