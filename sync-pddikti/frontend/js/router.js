import { el, qs } from "./utils/dom.js";

const routes = new Map();
let cleanup = null;
let started = false;

export function registerRoute(hash, page) {
  routes.set(hash, page);
}

function resolveHash() {
  if (routes.has(window.location.hash)) {
    return window.location.hash;
  }

  return routes.keys().next().value;
}

function render() {
  if (!routes.size) {
    return;
  }

  const hash = resolveHash();

  if (window.location.hash !== hash) {
    window.history.replaceState(null, "", hash);
  }

  if (typeof cleanup === "function") {
    cleanup();
    cleanup = null;
  }

  const page = routes.get(hash);
  const container = qs("#page");

  if (!container || !page) {
    return;
  }

  container.replaceChildren();
  document.title = `${page.title} — PDDIKTI Sync`;
  document.dispatchEvent(new CustomEvent("route:change", { detail: { hash } }));

  try {
    const result = page.mount(container);

    if (typeof result === "function") {
      cleanup = result;
    }
  } catch (error) {
    console.error(error);
    container.replaceChildren(
      el("div", {
        class:
          "rounded-panel border border-rust/30 bg-rust/5 p-6 text-sm text-rust shadow-panel",
        text: "Halaman gagal dimuat. Muat ulang browser untuk mencoba lagi."
      })
    );
  }

  window.scrollTo({ top: 0 });
}

export function startRouter() {
  if (started) {
    return;
  }

  started = true;
  window.addEventListener("hashchange", render);
  render();
}
