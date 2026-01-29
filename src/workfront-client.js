/**
 * Workfront API client for uploading documents to campaigns (projects).
 *
 * Uses the two-step upload process:
 *   1. POST /upload — sends the file binary and receives a temporary handle
 *   2. POST /document — creates a Document object attached to the target project
 */

const API_VERSION = "v17.0";

/**
 * Build the base API URL for a given Workfront domain.
 */
function baseUrl(domain) {
  const normalized = domain.replace(/\/+$/, "");
  const host = normalized.includes("://") ? normalized : `https://${normalized}`;
  return `${host}/attask/api/${API_VERSION}`;
}

/**
 * Verify that the token and domain are valid by fetching the current user.
 * Returns the user object on success.
 */
export async function verifyConnection(domain, token) {
  const url = `${baseUrl(domain)}/user?action=whoami`;
  const res = await fetch(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Connection failed (${res.status}): ${text}`);
  }
  return res.json();
}

/**
 * Upload a Blob to Workfront and attach it as a document to a project.
 *
 * @param {Object}  opts
 * @param {string}  opts.domain     – Workfront domain (e.g. company.my.workfront.com)
 * @param {string}  opts.token      – Bearer access token
 * @param {Blob}    opts.blob       – File content
 * @param {string}  opts.fileName   – Name for the uploaded file
 * @param {string}  opts.projectId  – The Workfront project (campaign) ID
 * @param {(msg: string, pct: number) => void} [opts.onProgress] – progress callback
 * @returns {Promise<Object>} The created Document object from Workfront
 */
export async function uploadToProject({
  domain,
  token,
  blob,
  fileName,
  projectId,
  onProgress,
}) {
  const base = baseUrl(domain);
  const headers = { Authorization: `Bearer ${token}` };

  // --- Step 1: Upload the binary file ----------------------------------------
  if (onProgress) onProgress("Uploading file to Workfront...", 30);

  const form = new FormData();
  form.append("uploadedFile", blob, fileName);

  const uploadRes = await fetch(`${base}/upload`, {
    method: "POST",
    headers,
    body: form,
  });

  if (!uploadRes.ok) {
    const text = await uploadRes.text();
    throw new Error(`File upload failed (${uploadRes.status}): ${text}`);
  }

  const uploadData = await uploadRes.json();
  const handle = uploadData.data.handle;

  // --- Step 2: Create the Document object attached to the project ------------
  if (onProgress) onProgress("Creating document in Workfront...", 70);

  const docRes = await fetch(`${base}/document`, {
    method: "POST",
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: fileName,
      handle,
      docObjCode: "PROJ",
      objID: projectId,
      currentVersion: {
        version: "v1.0",
        fileName,
      },
    }),
  });

  if (!docRes.ok) {
    const text = await docRes.text();
    throw new Error(`Document creation failed (${docRes.status}): ${text}`);
  }

  if (onProgress) onProgress("Done!", 100);

  return docRes.json();
}
