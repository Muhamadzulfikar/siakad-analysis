import { el, qs } from "../utils/dom.js";
import { icon } from "../utils/icons.js";
import { BTN } from "../styles.js";

let activeClose = null;

function focusableElements(panel) {
  return Array.from(
    panel.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((element) => !element.hidden);
}

export function openModal({
  title,
  description = "",
  body,
  actions = [],
  dismissible = true,
  width = "max-w-lg",
  onClose
}) {
  if (typeof activeClose === "function") {
    activeClose();
  }

  const root = qs("#modal-root");
  const previousFocus = document.activeElement;
  const titleId = `modal-title-${Date.now()}`;

  const backdrop = el("div", {
    class:
      "fixed inset-0 z-[60] flex items-end justify-center bg-ink/60 p-4 backdrop-blur-sm sm:items-center"
  });
  const panel = el("div", {
    class: `animate-rise scrollbar-thin max-h-[92vh] w-full overflow-y-auto rounded-panel border border-line bg-surface shadow-panel ${width}`,
    role: "dialog",
    "aria-modal": "true",
    "aria-labelledby": titleId
  });

  const closeButton = dismissible
    ? el(
        "button",
        {
          type: "button",
          class:
            "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-paper hover:text-ink",
          "aria-label": "Tutup dialog"
        },
        icon("close", "h-4 w-4")
      )
    : null;

  const header = el(
    "div",
    {
      class:
        "flex items-start justify-between gap-4 border-b border-line px-6 py-5"
    },
    [
      el("div", { class: "min-w-0" }, [
        el("h2", {
          id: titleId,
          class: "text-lg font-extrabold tracking-tight text-ink",
          text: title
        }),
        description
          ? el("p", {
              class: "mt-1 text-sm leading-relaxed text-muted",
              text: description
            })
          : null
      ]),
      closeButton
    ]
  );

  const bodyWrapper = el("div", { class: "px-6 py-5" }, body);
  panel.append(header, bodyWrapper);

  if (actions.length) {
    panel.append(
      el(
        "div",
        {
          class:
            "flex flex-col-reverse gap-2 border-t border-line bg-paper/40 px-6 py-4 sm:flex-row sm:justify-end"
        },
        actions
      )
    );
  }

  backdrop.append(panel);

  const onKeydown = (event) => {
    if (event.key === "Escape" && dismissible) {
      event.preventDefault();
      close();
      return;
    }

    if (event.key !== "Tab") {
      return;
    }

    const focusable = focusableElements(panel);

    if (!focusable.length) {
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  let closed = false;

  function close() {
    if (closed) {
      return;
    }

    closed = true;

    if (activeClose === close) {
      activeClose = null;
    }

    document.removeEventListener("keydown", onKeydown);
    root.replaceChildren();
    document.body.classList.remove("overflow-hidden");

    if (previousFocus instanceof HTMLElement) {
      previousFocus.focus();
    }

    onClose?.();
  }

  activeClose = close;

  closeButton?.addEventListener("click", close);
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop && dismissible) {
      close();
    }
  });
  document.addEventListener("keydown", onKeydown);

  root.replaceChildren(backdrop);
  document.body.classList.add("overflow-hidden");

  window.requestAnimationFrame(() => {
    const preferred = panel.querySelector("[data-autofocus]");
    const focusable = focusableElements(panel);
    (preferred ?? focusable[0] ?? panel).focus();
  });

  return { close, panel };
}

const CONFIRM_TONES = {
  primary: {
    button: BTN.primary,
    iconBox: "bg-pine-light text-pine-dark"
  },
  danger: {
    button: BTN.danger,
    iconBox: "bg-rust/10 text-rust"
  },
  warning: {
    button: BTN.warning,
    iconBox: "bg-marigold-soft text-[#8a5a12]"
  }
};

export function confirmDialog({
  title,
  message,
  confirmLabel = "Lanjutkan",
  cancelLabel = "Batal",
  tone = "primary"
}) {
  return new Promise((resolve) => {
    const toneConfig = CONFIRM_TONES[tone] ?? CONFIRM_TONES.primary;
    let settled = false;
    let modal = null;

    const finish = (value) => {
      if (settled) {
        return;
      }

      settled = true;
      modal?.close();
      resolve(value);
    };

    const cancelButton = el(
      "button",
      {
        type: "button",
        class: BTN.secondary,
        dataset: { autofocus: "" }
      },
      cancelLabel
    );
    const confirmButton = el(
      "button",
      { type: "button", class: toneConfig.button },
      confirmLabel
    );

    const body = el("div", { class: "flex items-start gap-3" }, [
      el(
        "span",
        {
          class: `flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${toneConfig.iconBox}`
        },
        icon("warning", "h-4 w-4")
      ),
      el("p", {
        class: "text-sm leading-relaxed text-muted",
        text: message
      })
    ]);

    modal = openModal({
      title,
      body,
      actions: [cancelButton, confirmButton],
      width: "max-w-md",
      onClose: () => finish(false)
    });

    cancelButton.addEventListener("click", () => finish(false));
    confirmButton.addEventListener("click", () => finish(true));
  });
}
