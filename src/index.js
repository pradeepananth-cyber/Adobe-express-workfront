import addOnUISdk from "https://new.express.adobe.com/static/add-on-sdk/sdk.js";
import { verifyConnection, uploadToProject } from "./workfront-client.js";
import { exportDocument } from "./export-document.js";

// ---------------------------------------------------------------------------
// DOM references
// ---------------------------------------------------------------------------

const domainInput = document.getElementById("workfront-domain");
const tokenInput = document.getElementById("api-token");
const connectBtn = document.getElementById("connect-btn");
const connectionStatus = document.getElementById("connection-status");

const uploadSection = document.getElementById("upload-section");
const campaignIdInput = document.getElementById("campaign-id");
const fileNameInput = document.getElementById("file-name");
const formatSelect = document.getElementById("export-format");
const uploadBtn = document.getElementById("upload-btn");

const progressContainer = document.getElementById("progress-container");
const progressFill = document.getElementById("progress-fill");
const progressText = document.getElementById("progress-text");
const uploadStatus = document.getElementById("upload-status");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function showStatus(el, message, type) {
  el.textContent = message;
  el.className = `status ${type}`;
  el.hidden = false;
}

function hideStatus(el) {
  el.hidden = true;
}

function setProgress(message, pct) {
  progressContainer.hidden = false;
  progressFill.style.width = `${pct}%`;
  progressText.textContent = message;
}

function resetProgress() {
  progressContainer.hidden = true;
  progressFill.style.width = "0%";
  progressText.textContent = "";
}

function setButtonLoading(btn, loading, originalLabel) {
  btn.disabled = loading;
  btn.textContent = loading ? "Please wait..." : originalLabel;
}

function saveConnectionDetails() {
  try {
    sessionStorage.setItem("wf_domain", domainInput.value.trim());
  } catch {
    // sessionStorage may be unavailable in some sandbox configurations.
  }
}

function restoreConnectionDetails() {
  try {
    const domain = sessionStorage.getItem("wf_domain");
    if (domain) domainInput.value = domain;
  } catch {
    // Ignore.
  }
}

// ---------------------------------------------------------------------------
// Connection flow
// ---------------------------------------------------------------------------

connectBtn.addEventListener("click", async () => {
  const domain = domainInput.value.trim();
  const token = tokenInput.value.trim();

  if (!domain || !token) {
    showStatus(connectionStatus, "Please enter both the domain and token.", "error");
    return;
  }

  hideStatus(connectionStatus);
  setButtonLoading(connectBtn, true, "Verify Connection");

  try {
    const result = await verifyConnection(domain, token);
    const userName = result?.data?.name || result?.data?.firstName || "User";
    showStatus(connectionStatus, `Connected as ${userName}`, "success");
    saveConnectionDetails();
    uploadSection.hidden = false;
  } catch (err) {
    showStatus(connectionStatus, err.message, "error");
    uploadSection.hidden = true;
  } finally {
    setButtonLoading(connectBtn, false, "Verify Connection");
  }
});

// ---------------------------------------------------------------------------
// Upload flow
// ---------------------------------------------------------------------------

uploadBtn.addEventListener("click", async () => {
  const domain = domainInput.value.trim();
  const token = tokenInput.value.trim();
  const campaignId = campaignIdInput.value.trim();
  const baseName = fileNameInput.value.trim() || "express-export";
  const format = formatSelect.value;

  if (!campaignId) {
    showStatus(uploadStatus, "Please enter a Campaign (Project) ID.", "error");
    return;
  }

  hideStatus(uploadStatus);
  resetProgress();
  setButtonLoading(uploadBtn, true, "Save to Workfront");

  try {
    // 1. Export the document from Adobe Express
    setProgress("Exporting document from Adobe Express...", 10);
    const { blob, extension } = await exportDocument(addOnUISdk, format);
    const fileName = `${baseName}.${extension}`;

    // 2. Upload to Workfront
    const doc = await uploadToProject({
      domain,
      token,
      blob,
      fileName,
      projectId: campaignId,
      onProgress: setProgress,
    });

    const docId = doc?.data?.ID || "unknown";
    showStatus(
      uploadStatus,
      `Document saved to Workfront successfully (ID: ${docId}).`,
      "success"
    );
  } catch (err) {
    showStatus(uploadStatus, `Upload failed: ${err.message}`, "error");
  } finally {
    setButtonLoading(uploadBtn, false, "Save to Workfront");
    resetProgress();
  }
});

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------

addOnUISdk.ready.then(() => {
  console.log("Workfront Campaign Uploader add-on ready");
  restoreConnectionDetails();
});
