import { API_BASE, TEACHING_HISTORY_API_BASE } from "./config.js";

export class ApiError extends Error {
  constructor(message, status = 0, detail = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

export function formatDetail(payload) {
  if (payload === null || payload === undefined) {
    return "";
  }

  const detail = payload.detail ?? payload;

  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (item && typeof item === "object" && item.msg) {
          const location = Array.isArray(item.loc) ? item.loc.slice(1).join(".") : "";
          return location ? `${location}: ${item.msg}` : item.msg;
        }

        return typeof item === "string" ? item : JSON.stringify(item);
      })
      .join("; ");
  }

  if (typeof detail === "object") {
    try {
      return JSON.stringify(detail);
    } catch {
      return String(detail);
    }
  }

  return String(detail);
}

async function request(base, path, options = {}) {
  const headers = {
    Accept: "application/json",
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...options.headers
  };

  let response;

  try {
    response = await fetch(`${base}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(
      "Tidak dapat menghubungi server. Pastikan backend FastAPI sedang berjalan."
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  let payload = null;

  if (contentType.includes("application/json")) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  } else {
    const text = await response.text().catch(() => "");
    payload = text || null;
  }

  if (!response.ok) {
    throw new ApiError(
      formatDetail(payload) || `Permintaan gagal (HTTP ${response.status}).`,
      response.status,
      payload
    );
  }

  return payload;
}

export function listDosen() {
  return request(API_BASE, "/", { method: "GET" });
}

export function createDosen(payload) {
  return request(API_BASE, "/", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function compareDosen() {
  return request(API_BASE, "/compare", { method: "GET" });
}

export function syncDosen() {
  return request(API_BASE, "/sync", { method: "POST" });
}

export function searchDosen(name) {
  return request(
    API_BASE,
    `/search?name=${encodeURIComponent(name)}`,
    { method: "POST" }
  );
}

export function syncDosenTeachingHistory(diktiId) {
  return request(
    TEACHING_HISTORY_API_BASE,
    `/${encodeURIComponent(diktiId)}/sync`,
    { method: "POST" }
  );
}
