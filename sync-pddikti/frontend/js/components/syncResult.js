import { el } from "../utils/dom.js";
import { display, formatDateTime, formatNumber, initials } from "../utils/format.js";
import { icon } from "../utils/icons.js";
import { BADGE, CARD, TABLE_HEAD } from "../styles.js";

export function createSyncResult({ result, completedAt }) {
  const rows = Array.isArray(result) ? result : [];
  const card = el("section", { class: `${CARD} overflow-hidden` });

  card.append(
    el(
      "div",
      {
        class:
          "flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
      },
      [
        el("div", { class: "min-w-0" }, [
          el("h2", {
            class: "text-sm font-extrabold tracking-tight text-ink",
            text: "Hasil sinkronisasi"
          }),
          el("p", {
            class: "mt-1 text-xs text-muted",
            text: `Selesai ${formatDateTime(completedAt)}`
          })
        ]),
        el("span", {
          class: rows.length ? BADGE.success : BADGE.warning,
          text: `${formatNumber(rows.length)} dosen`
        })
      ]
    )
  );

  if (!rows.length) {
    card.append(
      el(
        "div",
        {
          class:
            "flex flex-col items-center px-6 py-12 text-center"
        },
        [
          el(
            "span",
            {
              class:
                "flex h-11 w-11 items-center justify-center rounded-lg bg-marigold-soft text-[#8a5a12]"
            },
            icon("warning", "h-5 w-5")
          ),
          el("h3", {
            class: "mt-4 text-sm font-extrabold text-ink",
            text: "Tidak ada dosen yang cocok"
          }),
          el("p", {
            class: "mt-1 max-w-md text-xs leading-relaxed text-muted",
            text:
              "Sinkronisasi tidak menemukan dosen dengan nama perguruan tinggi yang sesuai. Periksa nilai PT_NAME dan PT_NICKNAME pada environment server, lalu jalankan ulang."
          })
        ]
      )
    );

    return card;
  }

  const table = el("table", {
    class: "w-full min-w-[760px] border-collapse text-left",
    "aria-label": "Dosen hasil sinkronisasi"
  });

  table.append(
    el("caption", { class: "sr-only" }, "Dosen yang berhasil disinkronkan"),
    el("thead", {}, [
      el("tr", {}, [
        el("th", { scope: "col", class: TABLE_HEAD, text: "Dosen" }),
        el("th", { scope: "col", class: TABLE_HEAD, text: "NIDN" }),
        el("th", { scope: "col", class: `${TABLE_HEAD} hidden md:table-cell`, text: "Program studi" }),
        el("th", { scope: "col", class: `${TABLE_HEAD} hidden sm:table-cell`, text: "Perguruan tinggi" })
      ])
    ]),
    el(
      "tbody",
      {},
      rows.map((item) =>
        el(
          "tr",
          {
            class:
              "border-b border-line/70 last:border-b-0 hover:bg-paper/60"
          },
          [
            el("td", { class: "px-5 py-3" }, [
              el("div", { class: "flex items-center gap-3" }, [
                el("span", {
                  class:
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-pine-light text-[10px] font-extrabold text-pine-dark",
                  text: initials(item.name)
                }),
                el("div", { class: "min-w-0" }, [
                  el("p", {
                    class: "max-w-[240px] truncate text-sm font-semibold text-ink",
                    text: display(item.name),
                    title: display(item.name, "")
                  }),
                  el("code", {
                    class:
                      "mt-0.5 block max-w-[240px] truncate font-mono text-[10px] text-muted",
                    text: display(item.dikti_id)
                  })
                ])
              ])
            ]),
            el("td", { class: "px-5 py-3" }, [
              el("span", {
                class: "font-mono text-[11px] text-ink",
                text: display(item.nidn)
              })
            ]),
            el("td", { class: "hidden px-5 py-3 md:table-cell" }, [
              el("p", {
                class: "max-w-[200px] truncate text-xs font-semibold text-ink",
                text: display(item.program_study),
                title: display(item.program_study, "")
              })
            ]),
            el("td", { class: "hidden px-5 py-3 sm:table-cell" }, [
              el("p", {
                class: "max-w-[200px] truncate text-xs font-semibold text-ink",
                text: display(item.pt_name),
                title: display(item.pt_name, "")
              })
            ])
          ]
        )
      )
    )
  );

  card.append(
    el("div", { class: "scrollbar-thin max-h-[420px] overflow-auto" }, table)
  );

  return card;
}
