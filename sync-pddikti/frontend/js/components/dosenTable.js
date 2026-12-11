import { copyText, el } from "../utils/dom.js";
import { display, formatNumber, initials } from "../utils/format.js";
import { icon } from "../utils/icons.js";
import { TABLE_HEAD } from "../styles.js";
import { createRowActionMenu } from "./rowActionMenu.js";

const CELL = "px-5 py-3.5 align-middle";
const MUTED_CELL = "px-5 py-3.5 align-middle text-xs text-muted";

function copyButton(value) {
  const button = el(
    "button",
    {
      type: "button",
      class:
        "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-transparent text-muted/70 transition hover:border-line hover:bg-surface hover:text-ink",
      title: "Salin ID PDDIKTI",
      "aria-label": `Salin ID PDDIKTI ${value}`
    },
    icon("copy", "h-3.5 w-3.5")
  );

  button.addEventListener("click", async () => {
    const copied = await copyText(value);

    if (!copied) {
      return;
    }

    button.replaceChildren(icon("check", "h-3.5 w-3.5 text-pine"));
    button.setAttribute("aria-label", "ID PDDIKTI tersalin");

    window.setTimeout(() => {
      if (!button.isConnected) {
        return;
      }

      button.replaceChildren(icon("copy", "h-3.5 w-3.5"));
      button.setAttribute("aria-label", `Salin ID PDDIKTI ${value}`);
    }, 1600);
  });

  return button;
}

function rowDosen(item, { syncActions, isRowSyncing, onSyncAction }) {
  const busy = Boolean(isRowSyncing?.(item));
  const actionCell = syncActions.length
    ? el("td", {
        class:
          "sticky right-0 z-10 border-l border-line/70 bg-surface px-3 py-3.5 text-right align-middle transition-colors group-hover:bg-[#f9f7f2]"
      }, [
        createRowActionMenu({
          title: display(item.name),
          subtitle: display(item.program_study, ""),
          actions: syncActions,
          busy,
          busyLabel: `Menyinkronkan data ${display(item.name)}…`,
          onSelect: (action) => onSyncAction?.(item, action)
        })
      ])
    : null;

  return el("tr", {
    class:
      "group border-b border-line/70 transition-colors last:border-b-0 hover:bg-paper/60",
    "aria-busy": busy ? "true" : null
  }, [
    el("td", { class: CELL }, [
      el("div", { class: "flex items-center gap-3" }, [
        el("span", {
          class:
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-pine-light text-[11px] font-extrabold text-pine-dark",
          text: initials(item.name)
        }),
        el("div", { class: "min-w-0" }, [
          el("p", {
            class: "max-w-[260px] truncate text-sm font-semibold text-ink",
            text: display(item.name),
            title: display(item.name, "")
          }),
          el("div", { class: "mt-1 flex items-center gap-1.5" }, [
            el("code", {
              class:
                "max-w-[220px] truncate rounded bg-paper px-1.5 py-0.5 font-mono text-[11px] text-muted",
              text: display(item.dikti_id),
              title: display(item.dikti_id, "")
            }),
            copyButton(display(item.dikti_id, ""))
          ])
        ])
      ])
    ]),
    el("td", { class: MUTED_CELL }, [
      el("span", {
        class: "font-mono text-[11px] text-ink",
        text: display(item.nidn)
      })
    ]),
    el("td", { class: `${MUTED_CELL} hidden md:table-cell` }, [
      el("span", {
        class: "font-mono text-[11px] text-muted",
        text: display(item.nuptk)
      })
    ]),
    el("td", { class: `${CELL} hidden lg:table-cell` }, [
      el("p", {
        class: "max-w-[220px] truncate text-xs font-semibold text-ink",
        text: display(item.program_study),
        title: display(item.program_study, "")
      })
    ]),
    el("td", { class: `${CELL} hidden sm:table-cell` }, [
      el("p", {
        class: "max-w-[220px] truncate text-xs font-semibold text-ink",
        text: display(item.pt_name),
        title: display(item.pt_name, "")
      }),
      item.pt_nickname
        ? el("p", {
            class: "mt-0.5 font-mono text-[10px] uppercase tracking-wide text-muted",
            text: display(item.pt_nickname)
          })
        : null
    ]),
    actionCell
  ]);
}

function paginationButton({ label, direction, disabled }) {
  return el(
    "button",
    {
      type: "button",
      class:
        "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-muted transition hover:border-ink/20 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40",
      "aria-label": label,
      disabled
    },
    icon(direction === "prev" ? "arrow-left" : "arrow-right", "h-4 w-4")
  );
}

export function renderDosenTable({
  rows,
  total,
  page,
  pageSize,
  onPageChange,
  syncActions = [],
  isRowSyncing,
  onSyncAction
}) {
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const table = el("table", {
    class: "w-full min-w-[980px] border-collapse text-left",
    "aria-label": "Daftar dosen PDDIKTI"
  });

  const headerCells = [
    el("th", { scope: "col", class: TABLE_HEAD, text: "Dosen" }),
    el("th", { scope: "col", class: TABLE_HEAD, text: "NIDN" }),
    el("th", { scope: "col", class: `${TABLE_HEAD} hidden md:table-cell`, text: "NUPTK" }),
    el("th", { scope: "col", class: `${TABLE_HEAD} hidden lg:table-cell`, text: "Program studi" }),
    el("th", { scope: "col", class: `${TABLE_HEAD} hidden sm:table-cell`, text: "Perguruan tinggi" })
  ];

  if (syncActions.length) {
    headerCells.push(
      el("th", {
        scope: "col",
        class:
          "sticky right-0 z-10 w-14 whitespace-nowrap border-l border-line bg-paper px-3 py-3 text-right text-[10px] font-bold uppercase tracking-[0.16em] text-muted",
        text: "Aksi"
      })
    );
  }

  const thead = el("thead", {}, [el("tr", {}, headerCells)]);

  const tbody = el(
    "tbody",
    {},
    rows.map((item) => rowDosen(item, { syncActions, isRowSyncing, onSyncAction }))
  );

  const prevButton = paginationButton({
    label: "Halaman sebelumnya",
    direction: "prev",
    disabled: page <= 1
  });

  const nextButton = paginationButton({
    label: "Halaman berikutnya",
    direction: "next",
    disabled: page >= totalPages
  });

  prevButton.addEventListener("click", () => onPageChange?.(page - 1));
  nextButton.addEventListener("click", () => onPageChange?.(page + 1));

  table.append(
    el("caption", { class: "sr-only" }, "Tabel dosen tersimpan di PDDIKTI"),
    thead,
    tbody
  );

  return el(
    "div",
    {
      class:
        "overflow-hidden rounded-panel border border-line bg-surface shadow-panel"
    },
    [
      el("div", { class: "scrollbar-thin overflow-x-auto" }, table),
      el(
        "div",
        {
          class:
            "flex flex-col gap-3 border-t border-line bg-paper/40 px-5 py-3 sm:flex-row sm:items-center sm:justify-between"
        },
        [
          el("p", {
            class: "text-xs text-muted",
            text:
              total > 0
                ? `Menampilkan ${formatNumber(start)}–${formatNumber(end)} dari ${formatNumber(total)} dosen`
                : "Tidak ada data"
          }),
          el("div", { class: "flex items-center gap-2" }, [
            prevButton,
            el("span", {
              class:
                "min-w-[74px] text-center font-mono text-[11px] font-medium text-muted",
              text: `Hal ${page} / ${totalPages}`
            }),
            nextButton
          ])
        ]
      )
    ]
  );
}
