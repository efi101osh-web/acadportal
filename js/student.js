// =============================================
// ACADPORTAL — STUDENT.JS
// All student data operations
// =============================================

import { db, LEVELS } from "./firebase-config.js?v=2";
import { uploadFileToCloudinary, deleteFileFromCloudinary } from "./cloudinary.js?v=2";
import {
  collection, addDoc, updateDoc, getDocs,
  doc, query, where, orderBy, serverTimestamp, increment
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// =============================================
// GET NOTES FOR STUDENT'S LEVEL
// =============================================
async function getNotesForStudent(level) {
  const q = query(
    collection(db, "notes"),
    where("level", "==", level),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// =============================================
// INCREMENT DOWNLOAD COUNT (by exactly 1 — the rules allow nothing else)
// =============================================
async function recordNoteDownload(noteId) {
  await updateDoc(doc(db, "notes", noteId), { downloadCount: increment(1) });
}

// =============================================
// GET ASSIGNMENTS FOR STUDENT'S LEVEL
// =============================================
async function getAssignmentsForStudent(level) {
  const q = query(
    collection(db, "assignments"),
    where("level", "==", level),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// =============================================
// GET STUDENT'S SUBMISSION FOR ONE ASSIGNMENT
// =============================================
async function getMySubmission(studentUid, assignmentId) {
  const q = query(
    collection(db, "submissions"),
    where("studentUid", "==", studentUid),
    where("assignmentId", "==", assignmentId)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return { id: snap.docs[0].id, ...snap.docs[0].data() };
}

// =============================================
// GET ALL SUBMISSIONS BY A STUDENT
// =============================================
async function getMySubmissions(studentUid) {
  const q = query(
    collection(db, "submissions"),
    where("studentUid", "==", studentUid),
    orderBy("submittedAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// =============================================
// SUBMIT ASSIGNMENT (File, Text, or Both)
// =============================================
async function submitAssignment(studentProfile, assignmentData, submissionData) {
  const { file, textContent } = submissionData;
  const { uid, fullName, matricNumber, department, level } = studentProfile;
  const { id: assignmentId, courseCode, courseTitle, title: assignmentTitle, deadline, status } = assignmentData;

  if (status === "closed") throw new Error("This assignment is closed for submissions.");
  if (!file && !textContent?.trim()) {
    throw new Error("Upload a file or write your submission text.");
  }

  let fileUrl = null, fileName = null, fileSize = null, publicId = null;

  if (file) {
    // uploadFileToCloudinary checks the file size and type
    const result = await uploadFileToCloudinary(
      file,
      `acadportal/submissions/${level}/${courseCode}/${assignmentId}`
    );
    fileUrl = result.url;
    fileName = result.fileName;
    fileSize = result.fileSize;
    publicId = result.publicId;
  }

  const deadlineDate = deadline?.toDate ? deadline.toDate() : new Date(deadline);
  const late = new Date() > deadlineDate;

  const submissionDoc = {
    studentUid: uid,
    studentName: fullName,
    matricNumber,
    department,
    studentLevel: level,
    assignmentId,
    assignmentTitle,
    courseCode,
    courseTitle: courseTitle || "",
    fileUrl: fileUrl || null,
    fileName: fileName || null,
    fileSize: fileSize || null,
    publicId: publicId || null,
    textContent: textContent?.trim() || null,
    isLate: late,
    submittedAt: serverTimestamp(),
    graded: false,
    score: null,
    remark: null
  };

  // Re-upload replaces the earlier submission
  const existing = await getMySubmission(uid, assignmentId);
  if (existing) {
    if (existing.publicId) await deleteFileFromCloudinary(existing.publicId);
    await updateDoc(doc(db, "submissions", existing.id), {
      ...submissionDoc,
      updatedAt: serverTimestamp()
    });
    return existing.id;
  }
  // (Submission counts are worked out on the professor's side from the submissions themselves.)
  const docRef = await addDoc(collection(db, "submissions"), submissionDoc);
  return docRef.id;
}

// =============================================
// GET STUDENT SCORES
// =============================================
async function getMyScores(studentUid) {
  const q = query(
    collection(db, "scores_archive"),
    where("studentUid", "==", studentUid),
    orderBy("gradedAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// =============================================
// UPDATE STUDENT PROFILE
// =============================================
async function updateStudentProfile(uid, updates) {
  const allowed = ["fullName", "department", "level"];
  const clean = {};
  allowed.forEach(k => { if (updates[k] !== undefined) clean[k] = typeof updates[k] === "string" ? updates[k].trim() : updates[k]; });
  if (clean.level !== undefined && !LEVELS.includes(clean.level)) throw new Error("Select a valid level.");
  await updateDoc(doc(db, "users", uid), clean);
}

export {
  getNotesForStudent, recordNoteDownload,
  getAssignmentsForStudent,
  getMySubmission, getMySubmissions,
  submitAssignment,
  getMyScores,
  updateStudentProfile
};
