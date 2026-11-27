// =============================================
// ACADPORTAL — FIREBASE + CLOUDINARY CONFIG
// University of Calabar Academic Portal
// =============================================
// Firebase handles: Auth + Firestore database
// Cloudinary handles: file uploads
//
// This web config is public by design. What keeps the data safe is
// firestore.rules — keep the rules in the Firebase Console up to date.
// =============================================

// ---- FIREBASE CONFIG ----
// From: Firebase Console → Project Settings → Your Apps → Web
const firebaseConfig = {
  apiKey: "AIzaSyCiIydeKKCrtr9RbX2J_WB0as_eoGk68ks",
  authDomain: "acadportal-app.firebaseapp.com",
  projectId: "acadportal-app",
  storageBucket: "acadportal-app.firebasestorage.app",
  messagingSenderId: "882314657496",
  appId: "1:882314657496:web:50bcf13db6c1fd24a7e1ad"
};

// ---- PROFESSOR CONFIG ----
// The UID from Firebase Auth → Users. Must match the UID in firestore.rules.
const PROFESSOR_UID = "kDqtQszCQpeu0TfurPKvXdnOcTD2";

// ---- CLOUDINARY CONFIG ----
const CLOUDINARY_CLOUD_NAME = "dbz4ebuqc";
// Unsigned upload preset (Cloudinary → Settings → Upload → Upload presets).
// Restrict its allowed formats and max file size in the Cloudinary console.
const CLOUDINARY_UPLOAD_PRESET = "acadportal_uploads";

// ---- APP CONSTANTS ----
const APP_NAME = "AcadPortal";
const UNIVERSITY = "University of Calabar";
const MAX_FILE_SIZE_MB = 20;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const ALLOWED_FILE_EXTENSIONS = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.txt";
const LEVELS = ["100", "200", "300", "400", "500", "Postgraduate", "PhD"];

// ---- INITIALIZE FIREBASE ----
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export {
  app, auth, db,
  PROFESSOR_UID,
  APP_NAME, UNIVERSITY,
  MAX_FILE_SIZE_BYTES, MAX_FILE_SIZE_MB,
  ALLOWED_FILE_EXTENSIONS, LEVELS,
  CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET
};
