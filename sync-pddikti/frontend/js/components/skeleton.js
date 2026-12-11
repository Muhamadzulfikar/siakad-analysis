import { el } from "../utils/dom.js";

export function pulse(className = "") {
  return el("div", {
    class: `animate-pulse rounded bg-line/70 ${className}`
  });
}

export function statsSkeleton() {
  return el(
    "section",
    {
      class:
        "mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"
    },
    [
      el("div", {
        class:
          "h-56 animate-pulse rounded-panel border border-line bg-line/50 shadow-panel"
      }),
      el("div", { class: "grid gap-5 sm:grid-cols-2 lg:grid-cols-1" }, [
        el("div", {
          class:
            "h-[104px] animate-pulse rounded-panel border border-line bg-line/40"
        }),
        el("div", {
          class:
            "h-[104px] animate-pulse rounded-panel border border-line bg-line/40"
        })
      ])
    ]
  );
}

export function panelsSkeleton() {
  return el(
    "section",
    {
      class:
        "mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]"
    },
    [
      el(
        "div",
        {
          class:
            "rounded-panel border border-line bg-surface p-5 shadow-panel"
        },
        [
          pulse("h-4 w-40"),
          pulse("mt-3 h-3 w-64 max-w-full"),
          el("div", { class: "mt-6 space-y-3" }, [
            pulse("h-10 w-full"),
            pulse("h-10 w-full"),
            pulse("h-10 w-full"),
            pulse("h-10 w-5/6")
          ])
        ]
      ),
      el(
        "div",
        {
          class:
            "rounded-panel border border-line bg-surface p-5 shadow-panel"
        },
        [
          pulse("h-4 w-32"),
          pulse("mt-3 h-3 w-52 max-w-full"),
          pulse("mt-6 h-20 w-full"),
          pulse("mt-4 h-11 w-full")
        ]
      )
    ]
  );
}

export function tableSkeleton(rows = 7) {
  return el(
    "div",
    {
      class:
        "overflow-hidden rounded-panel border border-line bg-surface shadow-panel"
    },
    [
      pulse("h-11 rounded-none border-b border-line"),
      el(
        "div",
        { class: "divide-y divide-line/70" },
        Array.from({ length: rows }, () =>
          el("div", { class: "flex items-center gap-4 px-5 py-4" }, [
            pulse("h-9 w-9 rounded-lg"),
            el("div", { class: "flex-1 space-y-2" }, [
              pulse("h-3.5 w-1/3"),
              pulse("h-2.5 w-1/4")
            ]),
            pulse("hidden h-3 w-20 sm:block"),
            pulse("hidden h-3 w-28 lg:block")
          ])
        )
      )
    ]
  );
}
