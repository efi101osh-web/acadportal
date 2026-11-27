// =============================================
// ACADPORTAL — SHARED UTILITIES
// Toast, Spinner, Helpers, Date Formatters
// =============================================

// ---- SAFE OUTPUT ----
// Always run user-provided text through escapeHtml() before putting it in innerHTML.
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
// Only allow normal web links (blocks "javascript:" and other tricks). Returns an escaped string.
function safeUrl(url) {
  try {
    const parsed = new URL(String(url || ""), window.location.href);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return escapeHtml(parsed.href);
  } catch (e) { /* invalid URL */ }
  return "#";
}

// ---- TOAST NOTIFICATIONS ----
function showToast(message, type = "default", duration = 4000) {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    document.body.appendChild(container);
  }
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.setAttribute("role", type === "error" ? "alert" : "status");
  const text = document.createElement("span");
  text.className = "toast-text";
  text.textContent = message;
  const close = document.createElement("button");
  close.className = "toast-close";
  close.type = "button";
  close.setAttribute("aria-label", "Dismiss");
  close.innerHTML = `<span class="i i-x"></span>`;
  close.onclick = () => toast.remove();
  toast.append(text, close);
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("fade-out");
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ---- INLINE ALERTS ----
function alertHtml(type, message) {
  return `<div class="alert alert-${type}">${escapeHtml(message)}</div>`;
}

// ---- SPINNER ----
function showSpinner() {
  let overlay = document.getElementById("spinner-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "spinner-overlay";
    overlay.className = "spinner-overlay";
    overlay.innerHTML = `<div class="spinner"></div>`;
    document.body.appendChild(overlay);
  }
  overlay.style.display = "flex";
}
function hideSpinner() {
  const overlay = document.getElementById("spinner-overlay");
  if (overlay) overlay.style.display = "none";
}

// ---- LOAD ERRORS ----
// requireAuth() rejects with a plain string while it redirects; that is not an error to show.
function handleLoadError(err, containerId = null) {
  if (typeof err === "string") return;
  console.error(err);
  const msg = err?.code === "permission-denied"
    ? "You do not have permission to view this data."
    : "Could not load data. Check your internet connection and refresh the page.";
  const el = containerId && document.getElementById(containerId);
  if (el) el.innerHTML = alertHtml("danger", msg);
  else showToast(msg, "error", 6000);
}

// ---- MODAL HELPERS ----
function openModal(id) {
  const el = document.getElementById(id);
  if (el) { el.classList.add("show"); document.body.style.overflow = "hidden"; }
}
function closeModal(id) {
  const el = document.getElementById(id);
  if (el) { el.classList.remove("show"); document.body.style.overflow = ""; }
}
// Close modal when clicking the backdrop or pressing Escape
document.addEventListener("click", (e) => {
  if (e.target.classList && e.target.classList.contains("modal-backdrop")) {
    e.target.classList.remove("show");
    document.body.style.overflow = "";
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  document.querySelectorAll(".modal-backdrop.show").forEach(m => m.classList.remove("show"));
  document.body.style.overflow = "";
});

// ---- DATE / TIME HELPERS ----
function toDate(timestamp) {
  return timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
}
function formatDate(timestamp) {
  if (!timestamp) return "—";
  return toDate(timestamp).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
function formatDateTime(timestamp) {
  if (!timestamp) return "—";
  return toDate(timestamp).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
}
// Value for <input type="datetime-local"> in the user's own time zone
function toDateTimeLocalValue(timestamp) {
  if (!timestamp) return "";
  const d = toDate(timestamp);
  if (isNaN(d)) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function formatRelativeTime(timestamp) {
  if (!timestamp) return "";
  const date = toDate(timestamp);
  const diffMins = Math.floor((new Date() - date) / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(timestamp);
}
function getDeadlineStatus(deadlineTimestamp) {
  if (!deadlineTimestamp) return { label: "No deadline", cls: "ok" };
  const diffMs = toDate(deadlineTimestamp) - new Date();
  const diffHours = diffMs / 3600000;
  const diffDays = diffMs / 86400000;
  if (diffMs < 0) return { label: "Deadline passed", cls: "passed" };
  if (diffHours < 24) return { label: `Due in ${Math.floor(diffHours)}h`, cls: "urgent" };
  if (diffDays < 3) return { label: `Due in ${Math.ceil(diffDays)}d`, cls: "soon" };
  return { label: `Due ${formatDate(deadlineTimestamp)}`, cls: "ok" };
}
function isLateSubmission(submissionTimestamp, deadlineTimestamp) {
  if (!deadlineTimestamp || !submissionTimestamp) return false;
  return toDate(submissionTimestamp) > toDate(deadlineTimestamp);
}

// ---- FILE HELPERS ----
// Returns a small file-type label, e.g. PDF or DOCX (safe HTML)
function getFileIcon(fileName) {
  const ext = fileName && fileName.includes(".") ? fileName.split(".").pop().toUpperCase().slice(0, 4) : "FILE";
  return `<span class="file-type">${escapeHtml(ext)}</span>`;
}
function formatFileSize(bytes) {
  if (!bytes) return "—";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1048576).toFixed(1) + " MB";
}
function validateFile(file, maxBytes, allowedExtensions = null) {
  if (file.size > maxBytes) return { ok: false, msg: `File too large. Maximum allowed: ${maxBytes / 1048576}MB` };
  if (allowedExtensions) {
    const ext = "." + (file.name.split(".").pop() || "").toLowerCase();
    const allowed = allowedExtensions.split(",").map(e => e.trim().toLowerCase());
    if (!file.name.includes(".") || !allowed.includes(ext)) {
      return { ok: false, msg: `This file type is not allowed. Allowed: ${allowed.join(", ")}` };
    }
  }
  return { ok: true };
}

// ---- STRING HELPERS ----
function getInitials(name) {
  if (!name) return "?";
  return name.split(" ").filter(Boolean).map(n => n[0]).join("").toUpperCase().slice(0, 2) || "?";
}
function truncate(str, len = 60) {
  if (!str) return "";
  return str.length > len ? str.slice(0, len) + "…" : str;
}

// ---- SCORE HELPERS ----
function getScoreClass(score, maxScore = 100) {
  if (score === null || score === undefined) return "";
  const pct = (score / maxScore) * 100;
  if (pct >= 70) return "high";
  if (pct >= 50) return "mid";
  return "low";
}

// ---- LEVEL DISPLAY ----
function formatLevel(level) {
  if (!level) return "—";
  const map = { "100": "100 Level", "200": "200 Level", "300": "300 Level", "400": "400 Level", "500": "500 Level", "Postgraduate": "Postgraduate", "PhD": "PhD" };
  return map[level] || String(level);
}

// ---- LOCAL STORAGE HELPERS ----
function saveLocal(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch(e) {} }
function loadLocal(key, fallback = null) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch(e) { return fallback; } }
function removeLocal(key) { try { localStorage.removeItem(key); } catch(e) {} }

// ---- DEBOUNCE ----
function debounce(fn, delay = 300) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
}

// ---- CONFIRM DIALOG ----
function confirmAction(message, onConfirm, confirmLabel = "Delete") {
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop show";
  backdrop.innerHTML = `
    <div class="modal modal-sm" role="dialog" aria-modal="true">
      <div class="modal-header"><h3>Please confirm</h3></div>
      <div class="modal-body"><p class="confirm-text"></p></div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" data-act="cancel">Cancel</button>
        <button type="button" class="btn btn-danger" data-act="ok"></button>
      </div>
    </div>`;
  backdrop.querySelector(".confirm-text").textContent = message;
  backdrop.querySelector('[data-act="ok"]').textContent = confirmLabel;
  document.body.appendChild(backdrop);
  document.body.style.overflow = "hidden";
  const cleanup = () => { backdrop.remove(); document.body.style.overflow = ""; };
  backdrop.querySelector('[data-act="cancel"]').onclick = cleanup;
  backdrop.querySelector('[data-act="ok"]').onclick = () => { cleanup(); onConfirm(); };
}

// ---- SEARCH FILTER ----
function filterBySearch(items, query, fields) {
  if (!query) return items;
  const q = query.toLowerCase();
  return items.filter(item => fields.some(field => (item[field] || "").toLowerCase().includes(q)));
}

// ---- EXPORT TO CSV ----
function exportToCSV(data, filename) {
  if (!data.length) { showToast("No data to export", "warning"); return false; }
  const headers = Object.keys(data[0]);
  const cell = (value) => {
    let s = (value ?? "").toString();
    // Stop spreadsheet apps from running text that starts with = + - @ as a formula
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = data.map(row => headers.map(h => cell(row[h])).join(","));
  const csv = "﻿" + [headers.map(cell).join(","), ...rows].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename + ".csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

// ---- NOTIFICATION BADGE UPDATE ----
function updateNotifBadge(count) {
  const badge = document.getElementById("notif-count");
  if (badge) { badge.textContent = count > 9 ? "9+" : count; badge.style.display = count > 0 ? "flex" : "none"; }
  const navBadge = document.querySelector(".nav-badge");
  if (navBadge) { navBadge.textContent = count; navBadge.style.display = count > 0 ? "inline-flex" : "none"; }
}

export {
  escapeHtml, safeUrl, alertHtml,
  showToast, showSpinner, hideSpinner, handleLoadError,
  openModal, closeModal,
  formatDate, formatDateTime, toDateTimeLocalValue, formatRelativeTime, getDeadlineStatus, isLateSubmission,
  getFileIcon, formatFileSize, validateFile,
  getInitials, truncate,
  getScoreClass, formatLevel,
  saveLocal, loadLocal, removeLocal,
  debounce, confirmAction, filterBySearch, exportToCSV, updateNotifBadge
};
