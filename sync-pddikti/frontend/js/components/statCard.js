import { el } from "../utils/dom.js";
import { icon } from "../utils/icons.js";
import { CARD } from "../styles.js";

const TONES = {
  default: {
    iconBox: "bg-paper text-pine-dark",
    value: "text-ink"
  },
  warning: {
    iconBox: "bg-marigold-soft text-[#8a5a12]",
    value: "text-ink"
  }
};

export function statCard({ label, value, hint, iconName = "database", tone = "default" }) {
  const toneConfig = TONES[tone] ?? TONES.default;

  return el(
    "article",
    { class: `${CARD} flex h-full flex-col justify-between p-5` },
    [
      el("div", { class: "flex items-center justify-between gap-3" }, [
        el("p", {
          class:
            "text-[10px] font-bold uppercase tracking-[0.2em] text-muted",
          text: label
        }),
        el(
          "span",
          {
            class: `flex h-8 w-8 items-center justify-center rounded-lg ${toneConfig.iconBox}`
          },
          icon(iconName, "h-4 w-4")
        )
      ]),
      el("p", {
        class: `mt-4 font-mono text-3xl font-medium tracking-tight ${toneConfig.value}`,
        text: value
      }),
      el("p", {
        class: "mt-2 text-xs leading-relaxed text-muted",
        text: hint
      })
    ]
  );
}
