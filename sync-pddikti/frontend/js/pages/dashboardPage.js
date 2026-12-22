import { compareDosen } from "../api.js";
import { el } from "../utils/dom.js";
import { formatNumber, formatTime } from "../utils/format.js";
import { icon } from "../utils/icons.js";
import { BTN } from "../styles.js";
import { createMissingList } from "../components/missingList.js";
import { createSyncPanel } from "../components/syncPanel.js";
import { createSyncResult } from "../components/syncResult.js";
import { statCard } from "../components/statCard.js";
import { panelsSkeleton, statsSkeleton } from "../components/skeleton.js";

export const dashboardPage = {
  title: "Ringkasan",

  mount(container) {
    let compare = null;
    let loading = true;
    let error = "";
    let lastLoadedAt = null;
    let syncResult = null;
    let syncCompletedAt = null;
    let syncPanelCleanup = null;
    let destroyed = false;

    const root = el("div", { class: "animate-rise" });
    container.append(root);

    function refreshButton() {
      const button = el(
        "button",
        {
          type: "button",
          class: BTN.secondary,
          disabled: loading
        },
        [
          icon("refresh", `h-4 w-4 ${loading ? "animate-spin" : ""}`),
          el("span", { text: loading ? "Memuat…" : "Muat ulang" })
        ]
      );

      button.addEventListener("click", () => load());
      return button;
    }

    function header() {
      return el(
        "div",
        {
          class:
            "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        },
        [
          el("div", {}, [
            el("p", {
              class:
                "text-[10px] font-bold uppercase tracking-[0.22em] text-pine",
              text: "SIAKAD ↔ PDDIKTI"
            }),
            el("h1", {
              class:
                "mt-1 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl",
              text: "Ringkasan sinkronisasi"
            }),
            el("p", {
              class: "mt-2 max-w-xl text-sm leading-relaxed text-muted",
              text:
                "Pantau selisih data dosen antara SIAKAD dan PDDIKTI, lalu jalankan sinkronisasi dari satu tempat."
            })
          ]),
          refreshButton()
        ]
      );
    }

    function coveragePercent() {
      const total = Number(compare?.total_siakad) || 0;
      const missing = Number(compare?.total_missing) || 0;

      if (!total) {
        return 100;
      }

      return Math.min(100, Math.max(0, Math.round(((total - missing) / total) * 100)));
    }

    function hero() {
      const total = Number(compare.total_siakad) || 0;
      const missing = Number(compare.total_missing) || 0;
      const recorded = Math.max(0, total - missing);
      const percent = coveragePercent();

      return el(
        "article",
        {
          class:
            "relative flex h-full flex-col justify-between overflow-hidden rounded-panel bg-ink p-6 text-paper shadow-panel sm:p-8"
        },
        [
          el(
            "div",
            { class: "flex items-start justify-between gap-4" },
            [
              el("div", { class: "min-w-0" }, [
                el("p", {
                  class:
                    "text-[10px] font-bold uppercase tracking-[0.22em] text-marigold",
                  text: "Belum tersinkron"
                }),
                el("p", {
                  class:
                    "mt-3 font-mono text-6xl font-medium leading-none tracking-tight",
                  text: formatNumber(missing)
                }),
                el("p", {
                  class:
                    "mt-4 max-w-xs text-sm leading-relaxed text-paper/60",
                  text: missing
                    ? `${formatNumber(missing)} nama dosen aktif SIAKAD belum ditemukan pada data PDDIKTI.`
                    : "Seluruh dosen aktif SIAKAD sudah tercatat di PDDIKTI."
                })
              ]),
              el(
                "span",
                {
                  class:
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-marigold/15 text-marigold"
                },
                icon("warning", "h-5 w-5")
              )
            ]
          ),
          el("div", { class: "mt-8" }, [
            el(
              "div",
              {
                class:
                  "flex items-center justify-between gap-3 text-[10px] font-bold uppercase tracking-[0.16em] text-paper/40"
              },
              [
                el("span", { text: "Kecocokan data" }),
                el("span", {
                  class: "font-mono text-xs tracking-normal text-paper/70",
                  text: `${percent}%`
                })
              ]
            ),
            el(
              "div",
              {
                class:
                  "mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10"
              },
              [
                el("div", {
                  class: "h-full rounded-full bg-[#7cc3a6]",
                  style: `width: ${percent}%`
                })
              ]
            ),
            el(
              "div",
              {
                class:
                  "mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-paper/40"
              },
              [
                el("span", {
                  text: `${formatNumber(recorded)} dari ${formatNumber(total)} dosen sudah ada di PDDIKTI`
                }),
                el("span", {
                  text: lastLoadedAt
                    ? `Diperbarui ${formatTime(lastLoadedAt)}`
                    : "—"
                })
              ]
            )
          ])
        ]
      );
    }

    function statsSection() {
      return el(
        "section",
        {
          class:
            "mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"
        },
        [
          hero(),
          el(
            "div",
            { class: "grid gap-5 sm:grid-cols-2 lg:grid-cols-1" },
            [
              statCard({
                label: "Dosen SIAKAD",
                value: formatNumber(compare.total_siakad),
                hint: "Aktif mengajar atau membimbing mahasiswa.",
                iconName: "users"
              }),
              statCard({
                label: "Dosen PDDIKTI",
                value: formatNumber(compare.total_pddikti),
                hint: "Tersimpan pada database PDDIKTI lokal.",
                iconName: "database"
              })
            ]
          )
        ]
      );
    }

    async function handleSynced(result) {
      syncResult = Array.isArray(result) ? result : [];
      syncCompletedAt = new Date();
      paint();
      await load({ silent: true });
    }

    function mainGrid() {
      const syncPanel = createSyncPanel({
        compare,
        onSynced: handleSynced
      });

      syncPanelCleanup = syncPanel.destroy;

      return el(
        "section",
        {
          class:
            "mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]"
        },
        [
          createMissingList({
            names: compare.missing ?? [],
            onSynced: () => load({ silent: true })
          }),
          syncPanel.element
        ]
      );
    }

    function resultSection() {
      return el("div", { class: "mt-6" }, [
        createSyncResult({
          result: syncResult,
          completedAt: syncCompletedAt
        })
      ]);
    }

    function errorPanel() {
      const retry = el(
        "button",
        { type: "button", class: `${BTN.secondary} mt-4` },
        "Coba lagi"
      );
      retry.addEventListener("click", () => load());

      return el(
        "section",
        {
          class:
            "mt-8 rounded-panel border border-rust/30 bg-rust/5 p-6 sm:p-8"
        },
        [
          el("div", { class: "flex flex-col gap-4 sm:flex-row sm:items-start" }, [
            el(
              "span",
              {
                class:
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-rust/10 text-rust"
              },
              icon("warning", "h-5 w-5")
            ),
            el("div", { class: "min-w-0" }, [
              el("h2", {
                class: "text-base font-extrabold text-ink",
                text: "Gagal memuat data perbandingan"
              }),
              el("p", {
                class: "mt-1 text-sm leading-relaxed text-muted",
                text: error
              }),
              el("p", {
                class: "mt-1 text-xs leading-relaxed text-muted",
                text:
                  "Pastikan koneksi database SIAKAD dan PDDIKTI aktif, lalu coba lagi."
              }),
              retry
            ])
          ])
        ]
      );
    }

    function staleBanner() {
      if (!compare || !error) {
        return null;
      }

      const retry = el(
        "button",
        {
          type: "button",
          class:
            "inline-flex shrink-0 items-center justify-center rounded-lg border border-marigold/40 bg-surface px-3 py-1.5 text-xs font-bold text-[#8a5a12] transition hover:bg-white"
        },
        "Coba lagi"
      );
      retry.addEventListener("click", () => load());

      return el(
        "div",
        {
          class:
            "mt-6 flex flex-col gap-3 rounded-lg border border-marigold/40 bg-marigold-soft px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
        },
        [
          el("div", { class: "flex items-start gap-2" }, [
            icon("warning", "mt-0.5 h-4 w-4 shrink-0 text-[#8a5a12]"),
            el("p", {
              class: "text-xs font-semibold leading-relaxed text-[#8a5a12]",
              text: `Gagal memperbarui data: ${error}`
            })
          ]),
          retry
        ]
      );
    }

    function paint() {
      if (destroyed) {
        return;
      }

      if (typeof syncPanelCleanup === "function") {
        syncPanelCleanup();
        syncPanelCleanup = null;
      }

      const nodes = [header()];

      if (!compare && loading) {
        nodes.push(statsSkeleton(), panelsSkeleton());
      } else if (!compare && error) {
        nodes.push(errorPanel());
      } else if (compare) {
        const banner = staleBanner();

        if (banner) {
          nodes.push(banner);
        }

        nodes.push(statsSection(), mainGrid());

        if (syncResult) {
          nodes.push(resultSection());
        }
      }

      root.replaceChildren(...nodes);
    }

    async function load({ silent = false } = {}) {
      if (!silent) {
        loading = true;
        error = "";
        paint();
      }

      try {
        compare = await compareDosen();
        lastLoadedAt = new Date();
        error = "";
      } catch (requestError) {
        error =
          requestError.message || "Tidak dapat memuat data perbandingan.";
      } finally {
        loading = false;
        paint();
      }
    }

    load();

    return () => {
      destroyed = true;

      if (typeof syncPanelCleanup === "function") {
        syncPanelCleanup();
        syncPanelCleanup = null;
      }
    };
  }
};
