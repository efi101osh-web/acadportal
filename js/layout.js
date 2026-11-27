// =============================================
// ACADPORTAL — LAYOUT.JS
// Shared page "shell" code for the student sidebar and the professor top bar
// =============================================

import { logoutUser, getUserProfile } from "./auth.js?v=2";
import { getUnreadCount } from "./notifications.js?v=2";
import { getInitials, formatLevel, updateNotifBadge } from "./utils.js?v=2";

// ---- STUDENT SIDEBAR ----
function setupStudentShell() {
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebar-overlay");
  window.toggleSidebar = () => sidebar.classList.toggle("collapsed");
  window.openMobileSidebar = () => { sidebar.classList.add("mobile-open"); overlay.classList.add("show"); };
  window.closeMobileSidebar = () => { sidebar.classList.remove("mobile-open"); overlay.classList.remove("show"); };
  window.handleLogout = async () => { await logoutUser(); window.location.href = "/student/login.html"; };
}

// Loads the signed-in student's profile and fills in the sidebar.
// If the account has no profile (an interrupted sign-up), send them to finish registering
// instead of bouncing between the login page and the dashboard.
async function loadStudentProfile(user) {
  const profile = await getUserProfile(user.uid);
  if (!profile) {
    await logoutUser();
    window.location.href = "/student/register.html?incomplete=1";
    throw "No profile";
  }
  renderStudentIdentity(profile);
  return profile;
}

function renderStudentIdentity(profile) {
  const initials = getInitials(profile.fullName);
  const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
  set("sidebar-name", profile.fullName || "Student");
  set("sidebar-level", formatLevel(profile.level));
  set("sidebar-avatar", initials);
  set("topbar-avatar", initials);
}

async function refreshUnreadBadge(uid, level) {
  try { updateNotifBadge(await getUnreadCount(uid, level)); }
  catch (e) { console.error(e); }
}

// ---- PROFESSOR TOP BAR ----
function setupProfessorShell() {
  window.toggleMobileNav = () => {
    const menu = document.getElementById("mobile-nav");
    const open = menu.classList.toggle("open");
    const btn = document.querySelector(".navbar-mobile-toggle");
    if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
  };
  window.handleLogout = async () => { await logoutUser(); window.location.href = "/professor/login.html"; };
}

export { setupStudentShell, loadStudentProfile, renderStudentIdentity, refreshUnreadBadge, setupProfessorShell };
