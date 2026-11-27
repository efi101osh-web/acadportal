// =============================================
// ACADPORTAL — NOTIFICATIONS.JS
// In-app notification creation and reading
// =============================================

import { db } from "./firebase-config.js?v=2";
import {
  collection, addDoc, query, where, orderBy, getDocs,
  updateDoc, doc, serverTimestamp, writeBatch, arrayUnion
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// =============================================
// CREATE NOTIFICATION FOR A LEVEL
// Called when professor uploads a note or assignment, or grades a submission.
// targetUid: set it to show the notification to one student only.
// =============================================
async function notifyLevel(level, title, message, type = "info", relatedId = null, targetUid = null) {
  try {
    await addDoc(collection(db, "notifications"), {
      targetLevel: level,       // which level sees this
      targetUid,                // null = everyone in the level
      title,
      message,
      type,                     // "note" | "assignment" | "score" | "info"
      relatedId,                // ID of the note/assignment/submission
      createdAt: serverTimestamp(),
      readBy: []                // UIDs who have read this
    });
  } catch (e) {
    console.error("Notification error:", e);
  }
}

// =============================================
// GET NOTIFICATIONS FOR A STUDENT
// =============================================
async function getStudentNotifications(studentUid, studentLevel) {
  const q = query(
    collection(db, "notifications"),
    where("targetLevel", "==", studentLevel),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() }))
    .filter(n => !n.targetUid || n.targetUid === studentUid)
    .map(n => ({ ...n, isRead: (n.readBy || []).includes(studentUid) }));
}

// =============================================
// MARK NOTIFICATION AS READ
// =============================================
async function markNotificationRead(notifId, studentUid) {
  await updateDoc(doc(db, "notifications", notifId), { readBy: arrayUnion(studentUid) });
}

// =============================================
// MARK ALL AS READ
// =============================================
async function markAllRead(studentUid, studentLevel) {
  const unread = (await getStudentNotifications(studentUid, studentLevel)).filter(n => !n.isRead);
  if (!unread.length) return;
  // A batch can hold at most 500 writes
  for (let i = 0; i < unread.length; i += 450) {
    const batch = writeBatch(db);
    unread.slice(i, i + 450).forEach(n => batch.update(doc(db, "notifications", n.id), { readBy: arrayUnion(studentUid) }));
    await batch.commit();
  }
}

// =============================================
// COUNT UNREAD
// =============================================
async function getUnreadCount(studentUid, studentLevel) {
  const notifs = await getStudentNotifications(studentUid, studentLevel);
  return notifs.filter(n => !n.isRead).length;
}

export {
  notifyLevel, getStudentNotifications, markNotificationRead,
  markAllRead, getUnreadCount
};
