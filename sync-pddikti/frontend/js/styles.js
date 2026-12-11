const BUTTON_BASE =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

export const BTN = {
  primary: `${BUTTON_BASE} bg-pine text-white hover:bg-pine-dark focus-visible:ring-pine/40`,
  secondary: `${BUTTON_BASE} border border-line bg-surface text-ink hover:border-ink/20 hover:bg-white focus-visible:ring-ink/15`,
  danger: `${BUTTON_BASE} bg-rust text-white hover:bg-rust/90 focus-visible:ring-rust/40`,
  warning: `${BUTTON_BASE} bg-marigold text-ink hover:bg-marigold/90 focus-visible:ring-marigold/40`,
  ghost: `${BUTTON_BASE} text-muted hover:bg-ink/5 hover:text-ink focus-visible:ring-ink/15`
};

export const INPUT =
  "w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink transition placeholder:text-muted/60 focus:border-pine focus:outline-none focus:ring-2 focus:ring-pine/15";

export const ICON_BTN =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-muted transition hover:border-pine/40 hover:bg-pine-light hover:text-pine-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/30 disabled:cursor-not-allowed disabled:opacity-60";

export const LABEL = "mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-muted";

export const CARD = "rounded-panel border border-line bg-surface shadow-panel";

export const BADGE = {
  neutral:
    "inline-flex items-center gap-1 rounded border border-line bg-paper px-2 py-0.5 text-[11px] font-semibold text-muted",
  success:
    "inline-flex items-center gap-1 rounded border border-pine/20 bg-pine-light px-2 py-0.5 text-[11px] font-semibold text-pine-dark",
  warning:
    "inline-flex items-center gap-1 rounded border border-marigold/30 bg-marigold-soft px-2 py-0.5 text-[11px] font-semibold text-[#8a5a12]",
  danger:
    "inline-flex items-center gap-1 rounded border border-rust/25 bg-rust/5 px-2 py-0.5 text-[11px] font-semibold text-rust"
};

export const TABLE_HEAD =
  "whitespace-nowrap bg-paper/70 px-5 py-3 text-[10px] font-bold uppercase tracking-[0.16em] text-muted";

export const EYEBROW =
  "text-[10px] font-bold uppercase tracking-[0.22em] text-muted";
