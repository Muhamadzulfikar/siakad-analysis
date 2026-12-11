import { el } from "./dom.js";
import { icon } from "./icons.js";

const TYPES = {
  success: {
    icon: "check-circle",
    iconClass: "bg-pine-light text-pine-dark"
  },
  error: {
    icon: "warning",
    iconClass: "bg-rust/10 text-rust"
  },
  warning: {
    icon: "warning",
    iconClass: "bg-marigold-soft text-[#8a5a12]"
  },
  info: {
    icon: "info",
    iconClass: "bg-paper text-muted"
  }
};

function getRoot() {
  let root = document.getElementById("toast-root");

  if (!root) {
    root = el("div", {
      id: "toast-root",
      class:
        "pointer-events-none fixed inset-x-4 bottom-4 z-[70] flex flex-col items-stretch gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:items-end",
      "aria-live": "polite"
    });
    document.body.append(root);
  }

  return root;
}

export function toast({ type = "info", title = "", message = "", duration = 5000 }) {
  const root = getRoot();
  const config = TYPES[type] ?? TYPES.info;
  const node = el("div", {
    class:
      "toast-enter pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-panel border border-line bg-surface p-4 shadow-panel sm:w-[380px]",
    role: type === "error" ? "alert" : "status"
  });
  const body = el("div", { class: "min-w-0 flex-1" });

  if (title) {
    body.append(
      el("p", {
        class: "text-sm font-bold leading-snug text-ink",
        text: title
      })
    );
  }

  if (message) {
    body.append(
      el("p", {
        class: `break-words text-xs leading-relaxed text-muted ${title ? "mt-1" : ""}`,
        text: message
      })
    );
  }

  const closeButton = el(
    "button",
    {
      type: "button",
      class:
        "mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted/60 transition hover:bg-paper hover:text-ink",
      "aria-label": "Tutup notifikasi"
    },
    icon("close", "h-3.5 w-3.5")
  );

  node.append(
    el(
      "span",
      {
        class: `flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${config.iconClass}`
      },
      icon(config.icon, "h-4 w-4")
    ),
    body,
    closeButton
  );

  let timer = null;

  const dismiss = () => {
    if (!node.isConnected) {
      return;
    }

    clearTimeout(timer);
    node.classList.add("toast-exit");
    window.setTimeout(() => node.remove(), 200);
  };

  closeButton.addEventListener("click", dismiss);
  root.append(node);

  timer = window.setTimeout(dismiss, duration);

  return { dismiss, element: node };
}

export const notify = {
  success: (title, message = "") => toast({ type: "success", title, message }),
  error: (title, message = "") => toast({ type: "error", title, message, duration: 9000 }),
  warning: (title, message = "") => toast({ type: "warning", title, message, duration: 7000 }),
  info: (title, message = "") => toast({ type: "info", title, message })
};
