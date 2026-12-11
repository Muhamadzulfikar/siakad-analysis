const numberFormatter = new Intl.NumberFormat("id-ID");
const timeFormatter = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit"
});
const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short"
});

export function formatNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? numberFormatter.format(number) : "—";
}

export function display(value, fallback = "—") {
  if (value === null || value === undefined) {
    return fallback;
  }

  const text = String(value).trim();
  return text || fallback;
}

export function initials(name) {
  const parts = display(name, "")
    .split(/\s+/)
    .filter(Boolean);

  if (!parts.length) {
    return "?";
  }

  return `${parts[0][0]}${parts[1]?.[0] ?? ""}`.toUpperCase();
}

export function formatTime(date) {
  return date instanceof Date ? timeFormatter.format(date) : "—";
}

export function formatDateTime(date) {
  return date instanceof Date ? dateTimeFormatter.format(date) : "—";
}

export function formatClock(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function formatDuration(seconds) {
  if (seconds < 60) {
    return `${Math.max(1, Math.round(seconds))} dtk`;
  }

  return `${Math.round(seconds / 60)} mnt`;
}

export function estimateSync(count) {
  if (!count) {
    return "± 0 detik";
  }

  return `${formatDuration(count)} – ${formatDuration(count * 2)}`;
}
