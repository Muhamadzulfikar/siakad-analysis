import { listDosen } from "../api.js";
import { el } from "../utils/dom.js";
import { display, formatNumber } from "../utils/format.js";
import { icon } from "../utils/icons.js";
import { notify } from "../utils/toast.js";
import { BADGE, BTN, CARD, EYEBROW, INPUT } from "../styles.js";
import { DOSEN_SYNC_ACTIONS } from "../dosenSyncActions.js";
import { closeOpenRowActionMenu } from "../components/rowActionMenu.js";
import { openDosenForm } from "../components/dosenForm.js";
import { renderDosenTable } from "../components/dosenTable.js";
import { tableSkeleton } from "../components/skeleton.js";
import { PAGE_SIZE } from "../config.js";

const collator = new Intl.Collator("id", { sensitivity: "base", numeric: true });

const SORT_OPTIONS = [
  { value: "name-asc", label: "Nama A–Z" },
  { value: "name-desc", label: "Nama Z–A" },
  { value: "prodi-asc", label: "Program studi A–Z" }
];

export const dosenPage = {
  title: "Data Dosen",

  mount(container) {
    let rows = [];
    let loading = true;
    let error = "";
    let query = "";
    let sort = "name-asc";
    let page = 1;
    let destroyed = false;
    let searchTimer = null;
    let searchInput = null;
    let countLabel = null;
    let resultsHost = null;
    const activeSyncs = new Set();

    const root = el("div", { class: "animate-rise" });
    const headerHost = el("div");
    const bodyHost = el("div", { class: "mt-6" });
    root.append(headerHost, bodyHost);
    container.append(root);

    function addButton() {
      const button = el(
        "button",
        { type: "button", class: BTN.primary },
        [icon("plus", "h-4 w-4"), el("span", { text: "Tambah dosen" })]
      );

      button.addEventListener("click", () =>
        openDosenForm({
          onCreated: () => {
            page = 1;
            load();
          }
        })
      );

      return button;
    }

    function refreshButton() {
      const button = el(
        "button",
        {
          type: "button",
          class: BTN.secondary,
          disabled: loading,
          "aria-label": "Muat ulang data dosen"
        },
        [
          icon("refresh", `h-4 w-4 ${loading ? "animate-spin" : ""}`),
          el("span", { class: "hidden sm:inline", text: "Muat ulang" })
        ]
      );

      button.addEventListener("click", () => load());
      return button;
    }

    function paintHeader() {
      if (destroyed) {
        return;
      }

      const countBadge = el("span", {
        class: BADGE.neutral,
        text: loading ? "Memuat…" : `${formatNumber(rows.length)} dosen`
      });

      headerHost.replaceChildren(
        el(
          "div",
          {
            class:
              "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
          },
          [
            el("div", {}, [
              el("p", { class: EYEBROW, text: "Database lokal" }),
              el(
                "div",
                {
                  class: "mt-1 flex flex-wrap items-center gap-2.5"
                },
                [
                  el("h1", {
                    class:
                      "text-3xl font-extrabold tracking-tight text-ink sm:text-4xl",
                    text: "Data dosen"
                  }),
                  countBadge
                ]
              ),
              el("p", {
                class: "mt-2 max-w-xl text-sm leading-relaxed text-muted",
                text:
                  "Daftar dosen yang tersimpan di database PDDIKTI lokal. Gunakan pencarian untuk menemukan NIDN atau program studi tertentu."
              })
            ]),
            el("div", { class: "flex items-center gap-2" }, [
              refreshButton(),
              addButton()
            ])
          ]
        )
      );
    }

    function toolbar() {
      const input = el("input", {
        type: "search",
        value: query,
        placeholder: "Cari nama, NIDN, NUPTK, prodi…",
        class: `${INPUT} pl-10`,
        "aria-label": "Cari dosen"
      });
      searchInput = input;

      input.addEventListener("input", () => {
        window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(() => {
          query = input.value.trim();
          page = 1;
          renderResults();
        }, 200);
      });

      const select = el(
        "select",
        {
          class: `${INPUT} w-auto min-w-[168px] cursor-pointer py-2 text-xs font-semibold`,
          "aria-label": "Urutkan data dosen"
        },
        SORT_OPTIONS.map((option) =>
          el("option", { value: option.value }, option.label)
        )
      );
      select.value = sort;
      select.addEventListener("change", () => {
        sort = select.value;
        page = 1;
        renderResults();
      });

      countLabel = el("span", {
        class: "text-xs font-semibold text-muted"
      });

      return el(
        "div",
        {
          class:
            "flex flex-col gap-3 rounded-panel border border-line bg-surface p-3 sm:flex-row sm:items-center sm:justify-between"
        },
        [
          el("div", { class: "relative w-full sm:max-w-sm" }, [
            el(
              "span",
              {
                class:
                  "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted/60"
              },
              icon("search", "h-4 w-4")
            ),
            input
          ]),
          el("div", { class: "flex items-center gap-3" }, [
            countLabel,
            select
          ])
        ]
      );
    }

    function filteredRows() {
      const needle = query.toLowerCase();
      const filtered = needle
        ? rows.filter((item) =>
            [
              item.name,
              item.dikti_id,
              item.nidn,
              item.nuptk,
              item.program_study,
              item.pt_name,
              item.pt_nickname
            ]
              .map((value) => display(value, ""))
              .join(" ")
              .toLowerCase()
              .includes(needle)
          )
        : rows;

      const sorted = [...filtered];

      if (sort === "name-desc") {
        sorted.sort((a, b) =>
          collator.compare(display(b.name, ""), display(a.name, ""))
        );
      } else if (sort === "prodi-asc") {
        sorted.sort((a, b) =>
          collator.compare(
            display(a.program_study, "\uffff"),
            display(b.program_study, "\uffff")
          )
        );
      } else {
        sorted.sort((a, b) =>
          collator.compare(display(a.name, ""), display(b.name, ""))
        );
      }

      return sorted;
    }

    const syncKey = (dosen, action) => `${dosen.dikti_id}::${action.id}`;

    const isDosenSyncing = (dosen) =>
      DOSEN_SYNC_ACTIONS.some((action) =>
        activeSyncs.has(syncKey(dosen, action))
      );

    async function runSyncAction(dosen, action) {
      const key = syncKey(dosen, action);

      if (activeSyncs.has(key)) {
        return;
      }

      activeSyncs.add(key);
      renderResults();

      try {
        const result = await action.run(dosen);
        const count = action.summarize?.(result) ?? 0;

        if (count > 0) {
          notify.success(
            action.successTitle ?? "Sinkronisasi selesai",
            action.successMessage?.(count, dosen) ??
              `${count} data berhasil disimpan.`
          );
        } else {
          notify.warning(
            action.emptyTitle ?? "Tidak ada data yang cocok",
            action.emptyMessage?.(dosen) ??
              `Tidak ada data yang ditemukan untuk ${dosen.name}.`
          );
        }
      } catch (syncError) {
        notify.error(
          `Gagal sinkronisasi ${action.label.toLowerCase()}`,
          syncError.message || "Terjadi kesalahan saat menghubungi server."
        );
      } finally {
        activeSyncs.delete(key);

        if (!destroyed) {
          renderResults();
        }
      }
    }

    function emptyFilterCard() {
      const reset = el(
        "button",
        { type: "button", class: `${BTN.secondary} mt-4` },
        "Hapus pencarian"
      );

      reset.addEventListener("click", () => {
        query = "";
        page = 1;

        if (searchInput) {
          searchInput.value = "";
          searchInput.focus();
        }

        renderResults();
      });

      return el(
        "div",
        { class: `${CARD} flex flex-col items-center px-6 py-14 text-center` },
        [
          el(
            "span",
            {
              class:
                "flex h-11 w-11 items-center justify-center rounded-lg bg-paper text-muted"
            },
            icon("search", "h-5 w-5")
          ),
          el("h2", {
            class: "mt-4 text-sm font-extrabold text-ink",
            text: "Tidak ada hasil"
          }),
          el("p", {
            class: "mt-1 max-w-xs text-xs leading-relaxed text-muted",
            text: `Tidak ada dosen yang cocok dengan “${query}”. Coba kata kunci lain.`
          }),
          reset
        ]
      );
    }

    function emptyDataCard() {
      return el(
        "div",
        { class: `${CARD} flex flex-col items-center px-6 py-14 text-center` },
        [
          el(
            "span",
            {
              class:
                "flex h-12 w-12 items-center justify-center rounded-lg bg-paper text-muted"
            },
            icon("inbox", "h-6 w-6")
          ),
          el("h2", {
            class: "mt-4 text-sm font-extrabold text-ink",
            text: "Belum ada data dosen"
          }),
          el("p", {
            class: "mt-1 max-w-sm text-xs leading-relaxed text-muted",
            text:
              "Jalankan sinkronisasi dari halaman Ringkasan, atau tambahkan satu dosen secara manual untuk memulai."
          }),
          el("div", { class: "mt-5 flex flex-wrap justify-center gap-2" }, [
            addButton(),
            el(
              "a",
              { href: "#/dashboard", class: BTN.secondary },
              "Buka Ringkasan"
            )
          ])
        ]
      );
    }

    function errorCard() {
      const retry = el(
        "button",
        { type: "button", class: `${BTN.secondary} mt-4` },
        "Coba lagi"
      );
      retry.addEventListener("click", () => load());

      return el(
        "div",
        {
          class:
            "rounded-panel border border-rust/30 bg-rust/5 p-6 sm:p-8"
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
                text: "Gagal memuat data dosen"
              }),
              el("p", {
                class: "mt-1 text-sm leading-relaxed text-muted",
                text: error
              }),
              el("p", {
                class: "mt-1 text-xs leading-relaxed text-muted",
                text:
                  "Periksa koneksi database PDDIKTI dan pastikan backend FastAPI berjalan."
              }),
              retry
            ])
          ])
        ]
      );
    }

    function renderResults() {
      if (destroyed || !resultsHost) {
        return;
      }

      closeOpenRowActionMenu();

      const filtered = filteredRows();
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

      if (page > totalPages) {
        page = totalPages;
      }

      if (countLabel) {
        countLabel.textContent = query
          ? `${formatNumber(total)} dari ${formatNumber(rows.length)}`
          : `${formatNumber(rows.length)} dosen`;
      }

      if (!total) {
        resultsHost.replaceChildren(emptyFilterCard());
        return;
      }

      const start = (page - 1) * PAGE_SIZE;

      resultsHost.replaceChildren(
        renderDosenTable({
          rows: filtered.slice(start, start + PAGE_SIZE),
          total,
          page,
          pageSize: PAGE_SIZE,
          syncActions: DOSEN_SYNC_ACTIONS,
          isRowSyncing: isDosenSyncing,
          onSyncAction: runSyncAction,
          onPageChange: (nextPage) => {
            if (nextPage < 1 || nextPage > totalPages || nextPage === page) {
              return;
            }

            page = nextPage;
            renderResults();
          }
        })
      );
    }

    function paintBody() {
      if (destroyed) {
        return;
      }

      resultsHost = null;
      searchInput = null;
      countLabel = null;

      if (loading) {
        bodyHost.replaceChildren(tableSkeleton(8));
        return;
      }

      if (error) {
        bodyHost.replaceChildren(errorCard());
        return;
      }

      if (!rows.length) {
        bodyHost.replaceChildren(emptyDataCard());
        return;
      }

      const host = el("div", { class: "mt-4" });
      resultsHost = host;
      bodyHost.replaceChildren(toolbar(), host);
      renderResults();
    }

    async function load() {
      loading = true;
      error = "";
      paintHeader();
      paintBody();

      try {
        const data = await listDosen();
        rows = Array.isArray(data) ? data : [];
      } catch (requestError) {
        error = requestError.message || "Tidak dapat memuat data dosen.";
      } finally {
        loading = false;

        if (!destroyed) {
          paintHeader();
          paintBody();
        }
      }
    }

    load();

    return () => {
      destroyed = true;
      window.clearTimeout(searchTimer);
      closeOpenRowActionMenu();
    };
  }
};
