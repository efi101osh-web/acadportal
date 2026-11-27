// =============================================
// ACADPORTAL — CLOUDINARY UPLOAD HELPER
// js/cloudinary.js
// =============================================
// Uploads use an UNSIGNED preset, so anyone who reads this file could upload to it.
// The real limits must be set on the preset in the Cloudinary console:
// allowed formats, max file size, and "Unique filename" on / "Overwrite" off.
// =============================================

import { CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET, MAX_FILE_SIZE_BYTES, ALLOWED_FILE_EXTENSIONS } from "./firebase-config.js?v=2";
import { validateFile } from "./utils.js?v=2";

// Keep folder names to safe characters (course codes and IDs come from the database)
function safeFolder(folder) {
  return String(folder).split("/").map(part => part.replace(/[^A-Za-z0-9_-]/g, "_")).join("/");
}

async function uploadFileToCloudinary(file, folder = "acadportal", onProgress = null) {
  if (!file) throw new Error("No file provided.");

  const valid = validateFile(file, MAX_FILE_SIZE_BYTES, ALLOWED_FILE_EXTENSIONS);
  if (!valid.ok) throw new Error(valid.msg);

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  formData.append("folder", safeFolder(folder));

  // "auto" lets Cloudinary handle PDFs, DOCX and images (the "raw" type caused 401 errors)
  const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.timeout = 5 * 60 * 1000;

    if (onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
      };
    }

    xhr.onload = function () {
      if (xhr.status === 200) {
        let data;
        try { data = JSON.parse(xhr.responseText); } catch (e) { reject(new Error("Upload failed: unexpected response.")); return; }
        resolve({
          url: data.secure_url,
          publicId: data.public_id,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
          resourceType: data.resource_type
        });
      } else {
        let errMsg = "Upload failed.";
        try { errMsg = JSON.parse(xhr.responseText).error?.message || errMsg; } catch (e) {}
        reject(new Error(errMsg));
      }
    };

    xhr.onerror = () => reject(new Error("Network error. Check your internet connection."));
    xhr.ontimeout = () => reject(new Error("Upload timed out. Try again on a better connection."));
    xhr.send(formData);
  });
}

// Deleting needs a secret API key, which must never be in browser code.
// Files are removed by hand in the Cloudinary Media Library.
async function deleteFileFromCloudinary(publicId) {
  return false;
}

export { uploadFileToCloudinary, deleteFileFromCloudinary };
