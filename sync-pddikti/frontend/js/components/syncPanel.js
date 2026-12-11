import { syncDosen } from "../api.js";
import { el } from "../utils/dom.js";
import { estimateSync, formatClock, formatNumber } from "../utils/format.js";
import { icon } from "../utils/icons.js";
import { notify } from "../utils/toast.js";
import { BTN, CARD, EYEBROW } from "../styles.js";
import { confirmDialog } from "./modal.js";

export function createSyncPanel({ compare, onSynced }) {
  let syncing = false;
  let destroyed = false;
  let timerId = null;
  let startedAt = 0;
  let errorMessage = "";

  const total = Number(compare?.total_siakad) || 0;
  const estimate = estimateSync(total);

  const root = el("section", {
    class: `${CARD} flex h-full flex-col p-6`
  });
  const errorHost = el("div", { class: "mt-4 hidden" });
  const statusHost = el("div", {
    class: "mt-3 min-h-[20px]",
    "aria-live": "polite"
  });
  const button = el("button", {
    type: "button",
    class: `${BTN.primary} mt-4 w-full`
  });

  const renderButton = () => {
    const label = syncing
      ? "Menyinkronkan…"
      : total
        ? "Mulai sinkronisasi"
        : "Tidak ada dosen untuk disinkronkan";

    button.disabled = syncing || !total;
    button.replaceChildren(
      icon(syncing ? "refresh" : "sync", `h-4 w-4 ${syncing ? "animate-spin" : ""}`),
      el("span", { text: label })
    );
  };

  const renderError = () => {
    if (!errorMessage) {
      errorHost.classList.add("hidden");
      errorHost.replaceChildren();
      return;
    }

    errorHost.classList.remove("hidden");
    errorHost.replaceChildren(
      el(
        "div",
        {
          class:
            "flex items-start gap-2 rounded-lg border border-rust/25 bg-rust/5 p-3 text-xs leading-relaxed text-rust"
        },
        [icon("warning", "mt-0.5 h-4 w-4 shrink-0"), el("p", { text: errorMessage })]
      )
    );
  };

  const updateStatus = () => {
    if (!syncing) {
      statusHost.replaceChildren();
      return;
    }

    statusHost.replaceChildren(
      el(
        "p",
        {
          class:
            "flex items-center gap-2 text-[11px] font-semibold text-pine-dark"
        },
        [
          icon("refresh", "h-3.5 w-3.5 animate-spin"),
          el("span", {
            text: `Berjalan ${formatClock((Date.now() - startedAt) / 1000)} · tetap di halaman ini`
          })
        ]
      )
    );
  };

  root.append(
    el("p", { class: EYEBROW, text: "Tindakan" }),
    el("h2", {
      class: "mt-1 text-base font-extrabold tracking-tight text-ink",
      text: "Sinkronisasi ke PDDIKTI"
    }),
    el("p", {
      class: "mt-2 text-xs leading-relaxed text-muted",
      text:
        "Cari setiap dosen SIAKAD di PDDIKTI, lalu simpan hasilnya ke database lokal. Proses berjalan di server dengan jeda 1–2 detik per pencarian."
    }),
    el(
      "div",
      {
        class:
          "mt-4 flex items-start gap-2.5 rounded-lg border border-line bg-paper/60 p-3"
      },
      [
        icon("clock", "mt-0.5 h-4 w-4 shrink-0 text-muted"),
        el("div", { class: "min-w-0" }, [
          el("p", {
            class: "text-xs font-bold text-ink",
            text: `Perkiraan jeda ± ${estimate}`
          }),
          el("p", {
            class: "mt-0.5 text-[11px] leading-relaxed text-muted",
            text: `Untuk ${formatNumber(total)} dosen aktif dari SIAKAD.`
          })
        ])
      ]
    ),
    errorHost,
    button,
    statusHost,
    el("p", {
      class: "mt-3 text-[11px] leading-relaxed text-muted/80",
      text:
        "Jangan tutup tab selama proses berjalan. Setelah selesai, data perbandingan akan dimuat ulang otomatis."
    })
  );

  button.addEventListener("click", async () => {
    if (syncing || !total) {
      return;
    }

    const confirmed = await confirmDialog({
      title: "Mulai sinkronisasi?",
      message: `${formatNumber(total)} dosen aktif SIAKAD akan dicari satu per satu di PDDIKTI dengan jeda 1–2 detik. Perkiraan waktu ${estimate}. Proses ini tidak dapat dibatalkan dari browser.`,
      confirmLabel: "Mulai sekarang",
      cancelLabel: "Batal",
      tone: "primary"
    });

    if (!confirmed || destroyed) {
      return;
    }

    syncing = true;
    errorMessage = "";
    startedAt = Date.now();
    renderError();
    renderButton();
    updateStatus();
    timerId = window.setInterval(updateStatus, 1000);

    try {
      const result = await syncDosen();
      const list = Array.isArray(result) ? result : [];

      if (list.length) {
        notify.success(
          "Sinkronisasi selesai",
          `${formatNumber(list.length)} dosen berhasil disimpan.`
        );
      } else {
        notify.warning(
          "Sinkronisasi selesai",
          "Tidak ada dosen yang cocok. Periksa konfigurasi PT_NAME dan PT_NICKNAME."
        );
      }

      await onSynced?.(list);
    } catch (error) {
      errorMessage = error.message || "Sinkronisasi gagal.";
      notify.error("Sinkronisasi gagal", errorMessage);

      if (!destroyed) {
        renderError();
      }
    } finally {
      syncing = false;
      window.clearInterval(timerId);
      timerId = null;

      if (!destroyed && root.isConnected) {
        renderButton();
        updateStatus();
      }
    }
  });

  renderButton();

  return {
    element: root,
    destroy: () => {
      destroyed = true;
      window.clearInterval(timerId);
      timerId = null;
    }
  };
}
