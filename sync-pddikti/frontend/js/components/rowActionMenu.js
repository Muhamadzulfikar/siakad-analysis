import { el } from "../utils/dom.js";
import { icon } from "../utils/icons.js";
import { ICON_BTN } from "../styles.js";

const BUSY_TRIGGER =
  "inline-flex h-8 w-8 cursor-wait items-center justify-center rounded-lg border border-pine/30 bg-pine-light text-pine-dark";

let activeMenuClose = null;

export function closeOpenRowActionMenu(options = {}) {
  const close = activeMenuClose;
  activeMenuClose = null;
  close?.(options);
}

export function createRowActionMenu({
  title,
  subtitle = "",
  actions = [],
  onSelect,
  busy = false,
  busyLabel = "Menyinkronkan…"
}) {
  let opened = false;

  const trigger = el("button", {
    type: "button",
    class: busy ? BUSY_TRIGGER : ICON_BTN,
    "aria-haspopup": "menu",
    "aria-expanded": "false",
    disabled: busy,
    title: busy ? busyLabel : "Sinkronkan data dosen",
    "aria-label": busy ? busyLabel : `Sinkronkan data ${title}`
  });

  trigger.replaceChildren(
    icon(busy ? "refresh" : "sync", `h-4 w-4 ${busy ? "animate-spin" : ""}`)
  );

  function openMenu() {
    if (busy || opened || !actions.length) {
      return;
    }

    closeOpenRowActionMenu();

    const menuId = `row-actions-${Math.random().toString(36).slice(2)}`;
    const menu = el("div", {
      id: menuId,
      role: "menu",
      class:
        "animate-rise fixed z-[55] w-[268px] overflow-hidden rounded-panel border border-line bg-surface shadow-panel",
      style: "visibility: hidden;",
      "aria-label": `Aksi sinkronisasi ${title}`
    });

    menu.append(
      el("div", { class: "border-b border-line px-4 py-3" }, [
        el("p", {
          class:
            "text-[10px] font-bold uppercase tracking-[0.18em] text-muted",
          text: "Sinkronisasi data"
        }),
        el("p", {
          class: "mt-0.5 truncate text-sm font-extrabold text-ink",
          text: title,
          title
        }),
        subtitle
          ? el("p", {
              class: "mt-0.5 truncate text-[11px] text-muted",
              text: subtitle,
              title: subtitle
            })
          : null
      ])
    );

    const itemButtons = actions.map((action) => {
      const button = el(
        "button",
        {
          type: "button",
          role: "menuitem",
          tabindex: "-1",
          class:
            "flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-paper focus:bg-paper focus:outline-none"
        },
        [
          el(
            "span",
            {
              class:
                "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-pine-light text-pine-dark"
            },
            icon(action.icon ?? "sync", "h-4 w-4")
          ),
          el("span", { class: "min-w-0" }, [
            el("span", {
              class: "block text-sm font-bold text-ink",
              text: action.label
            }),
            action.description
              ? el("span", {
                  class:
                    "mt-0.5 block text-[11px] leading-relaxed text-muted",
                  text: action.description
                })
              : null
          ])
        ]
      );

      button.addEventListener("click", () => {
        closeMenu();
        onSelect?.(action);
      });

      return button;
    });

    menu.append(el("div", { class: "p-1.5" }, itemButtons));
    document.body.append(menu);

    const triggerRect = trigger.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    const margin = 8;

    let left = triggerRect.right - menuRect.width;
    left = Math.max(margin, Math.min(left, window.innerWidth - menuRect.width - margin));

    let top = triggerRect.bottom + 6;

    if (top + menuRect.height > window.innerHeight - margin) {
      top = triggerRect.top - menuRect.height - 6;
    }

    top = Math.max(margin, Math.min(top, window.innerHeight - menuRect.height - margin));

    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
    menu.style.visibility = "";

    trigger.setAttribute("aria-expanded", "true");
    trigger.setAttribute("aria-controls", menuId);
    opened = true;

    const onPointerDown = (event) => {
      if (menu.contains(event.target) || trigger.contains(event.target)) {
        return;
      }

      closeMenu();
    };

    const onScroll = () => closeMenu();

    const onResize = () => closeMenu();

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu({ restoreFocus: true });
        return;
      }

      if (event.key === "Tab") {
        closeMenu();
        return;
      }

      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
        return;
      }

      event.preventDefault();

      const currentIndex = itemButtons.indexOf(document.activeElement);
      let nextIndex = 0;

      if (event.key === "ArrowDown") {
        nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % itemButtons.length;
      } else if (event.key === "ArrowUp") {
        nextIndex = currentIndex <= 0 ? itemButtons.length - 1 : currentIndex - 1;
      } else if (event.key === "End") {
        nextIndex = itemButtons.length - 1;
      }

      itemButtons[nextIndex]?.focus();
    };

    function closeMenu({ restoreFocus = false } = {}) {
      if (!opened) {
        return;
      }

      opened = false;
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("keydown", onKeyDown);
      menu.remove();
      trigger.setAttribute("aria-expanded", "false");
      trigger.removeAttribute("aria-controls");

      if (activeMenuClose === closeMenu) {
        activeMenuClose = null;
      }

      if (restoreFocus && trigger.isConnected) {
        trigger.focus();
      }
    }

    activeMenuClose = closeMenu;

    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    document.addEventListener("keydown", onKeyDown);

    window.requestAnimationFrame(() => itemButtons[0]?.focus());
  }

  trigger.addEventListener("click", (event) => {
    event.stopPropagation();

    if (opened) {
      closeOpenRowActionMenu({ restoreFocus: true });
    } else {
      openMenu();
    }
  });

  return trigger;
}
