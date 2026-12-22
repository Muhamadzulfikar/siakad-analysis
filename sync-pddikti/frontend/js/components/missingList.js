import { searchDosen } from "../api.js";
import { el } from "../utils/dom.js";
import { display, formatNumber, initials } from "../utils/format.js";
import { icon } from "../utils/icons.js";
import { notify } from "../utils/toast.js";
import { BADGE, CARD, ICON_BTN, INPUT } from "../styles.js";

export function createMissingList({ names = [], onSynced }) {
  let query = "";
  const activeNames = new Set();

  const card = el("section", {
    class: `${CARD} flex h-full flex-col overflow-hidden`
  });

  const countBadge = el("span", {
    class: BADGE.warning,
    text: formatNumber(names.length)
  });

  const header = el(
    "div",
    {
      class:
        "flex items-start justify-between gap-3 border-b border-line px-5 py-4"
    },
    [
      el("div", { class: "min-w-0" }, [
        el("h2", {
          class: "text-sm font-extrabold tracking-tight text-ink",
          text: "Belum tersinkron"
        }),
        el("p", {
          class: "mt-1 text-xs leading-relaxed text-muted",
          text: "Nama dosen SIAKAD yang tidak cocok dengan data PDDIKTI."
        })
      ]),
      countBadge
    ]
  );

  card.append(header);

  if (!names.length) {
    card.append(
      el(
        "div",
        {
          class:
            "flex flex-1 flex-col items-center justify-center px-6 py-14 text-center"
        },
        [
          el(
            "span",
            {
              class:
                "flex h-12 w-12 items-center justify-center rounded-lg bg-pine-light text-pine-dark"
            },
            icon("check-circle", "h-6 w-6")
          ),
          el("h3", {
            class: "mt-4 text-sm font-extrabold text-ink",
            text: "Tidak ada selisih"
          }),
          el("p", {
            class: "mt-1 max-w-xs text-xs leading-relaxed text-muted",
            text:
              "Semua dosen aktif SIAKAD sudah tercatat di PDDIKTI. Tidak ada nama yang perlu disinkronkan."
          })
        ]
      )
    );

    return card;
  }

  const listHost = el("div", {
    class: "scrollbar-thin max-h-[440px] flex-1 overflow-y-auto"
  });

  const resultInfo = el("p", {
    class: "px-5 pb-2 pt-3 text-[11px] font-semibold text-muted",
    "aria-live": "polite"
  });

  const emptyFilter = el(
    "div",
    {
      class: "hidden flex-col items-center px-6 py-12 text-center"
    },
    [
      el(
        "span",
        {
          class:
            "flex h-10 w-10 items-center justify-center rounded-lg bg-paper text-muted"
        },
        icon("search", "h-5 w-5")
      ),
      el("p", {
        class: "mt-3 text-sm font-semibold text-ink",
        text: "Nama tidak ditemukan"
      }),
      el("p", {
        class: "mt-1 text-xs text-muted",
        text: "Coba kata kunci lain atau hapus pencarian."
      }),
      el(
        "button",
        {
          type: "button",
          class:
            "mt-4 text-xs font-bold text-pine underline decoration-pine/30 underline-offset-4 hover:decoration-pine"
        },
        "Hapus pencarian"
      )
    ]
  );

  const emptyFilterButton = emptyFilter.querySelector("button");

  const searchInput = el("input", {
    type: "search",
    placeholder: "Cari nama dosen…",
    class: `${INPUT} py-2 pl-9 text-xs`,
    "aria-label": "Cari nama dosen yang belum tersinkron"
  });

  const searchWrapper = el("div", { class: "pt-4" }, [
    el("div", { class: "relative px-5" }, [
      el(
        "span",
        {
          class:
            "pointer-events-none absolute left-8 top-1/2 -translate-y-1/2 text-muted/60"
        },
        icon("search", "h-4 w-4")
      ),
      searchInput
    ])
  ]);

  const syncName = async (name) => {
    if (activeNames.has(name)) {
      return;
    }

    activeNames.add(name);
    renderList();

    try {
      const result = await searchDosen(name);
      const count = Array.isArray(result) ? result.length : 0;

      if (count > 0) {
        notify.success(
          "Dosen tersinkron",
          `${formatNumber(count)} dosen ${display(name, "")} berhasil disimpan.`
        );
        await onSynced?.(result, name);
      } else {
        notify.warning(
          "Dosen tidak ditemukan",
          `Tidak ada data dosen ${display(name, "")} yang cocok di PDDIKTI.`
        );
      }
    } catch (error) {
      notify.error(
        "Sinkronisasi gagal",
        error.message || "Terjadi kesalahan saat menghubungi server."
      );
    } finally {
      activeNames.delete(name);
      renderList();
    }
  };

  const renderList = () => {
    const filtered = query
      ? names.filter((name) => display(name, "").toLowerCase().includes(query))
      : names;

    countBadge.textContent = query
      ? `${formatNumber(filtered.length)} / ${formatNumber(names.length)}`
      : formatNumber(names.length);

    resultInfo.textContent = query
      ? `${formatNumber(filtered.length)} nama cocok dengan “${searchInput.value.trim()}”`
      : `${formatNumber(names.length)} nama menunggu sinkronisasi`;

    if (!filtered.length) {
      listHost.classList.add("hidden");
      emptyFilter.classList.remove("hidden");
      emptyFilter.classList.add("flex");
      return;
    }

    listHost.classList.remove("hidden");
    emptyFilter.classList.add("hidden");
    emptyFilter.classList.remove("flex");

    listHost.replaceChildren(
      el(
        "ul",
        { class: "divide-y divide-line/70" },
        filtered.map((name) => {
          const isSyncing = activeNames.has(name);
          const label = display(name, "");
          const syncButton = el("button", {
            type: "button",
            class: isSyncing
              ? "inline-flex h-8 w-8 shrink-0 cursor-wait items-center justify-center rounded-lg border border-pine/30 bg-pine-light text-pine-dark"
              : ICON_BTN,
            disabled: isSyncing,
            title: isSyncing ? "Menyinkronkan…" : `Sinkronkan ${label}`,
            "aria-label": isSyncing
              ? `Menyinkronkan ${label}`
              : `Sinkronkan ${label}`
          });

          syncButton.append(
            icon(
              isSyncing ? "refresh" : "sync",
              `h-4 w-4 ${isSyncing ? "animate-spin" : ""}`
            )
          );
          syncButton.addEventListener("click", () => syncName(name));

          return el("li", { class: "flex items-center gap-3 px-5 py-3" }, [
            el("span", {
              class:
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-marigold-soft text-[10px] font-extrabold text-[#8a5a12]",
              text: initials(name)
            }),
            el("p", {
              class:
                "min-w-0 flex-1 truncate text-sm font-semibold text-ink",
              text: display(name),
              title: display(name, "")
            }),
            syncButton
          ]);
        })
      )
    );
  };

  searchInput.addEventListener("input", () => {
    query = searchInput.value.trim().toLowerCase();
    renderList();
  });

  emptyFilterButton.addEventListener("click", () => {
    searchInput.value = "";
    query = "";
    renderList();
    searchInput.focus();
  });

  card.append(searchWrapper, resultInfo, listHost, emptyFilter);

  renderList();

  return card;
}
