/**
 * Helpers for exporting the current Adobe Express document via the Add-on UI SDK.
 */

const FORMAT_TO_SDK = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
};

const FORMAT_EXTENSIONS = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
};

/**
 * Export the current document from Adobe Express.
 *
 * @param {Object} addOnUISdk – The initialised Add-on UI SDK instance
 * @param {string} mimeType   – One of "application/pdf", "image/png", "image/jpeg"
 * @returns {Promise<{blob: Blob, extension: string}>}
 */
export async function exportDocument(addOnUISdk, mimeType) {
  // Ensure export is permitted (e.g. review-and-approve workflows)
  const canExport = await addOnUISdk.app.document.exportAllowed();
  if (!canExport) {
    throw new Error(
      "Export is currently restricted for this document. " +
        "This may be due to review & approval settings."
    );
  }

  const sdkFormat = FORMAT_TO_SDK[mimeType];
  if (!sdkFormat) {
    throw new Error(`Unsupported export format: ${mimeType}`);
  }

  const renditions = await addOnUISdk.app.document.createRenditions(
    {
      range: addOnUISdk.constants.Range.entireDocument,
      format: addOnUISdk.constants.RenditionFormat[sdkFormat],
    },
    addOnUISdk.constants.RenditionIntent.export
  );

  if (!renditions || renditions.length === 0) {
    throw new Error("No renditions were generated.");
  }

  // For PDF the SDK returns a single rendition; for image formats it returns
  // one per page.  When multiple pages are exported as images we combine them
  // into a single zip-like blob isn't practical — so we take the first page
  // and note this in the UI.  For PDF this is always the full document.
  const blob = renditions[0].blob;
  const extension = FORMAT_EXTENSIONS[mimeType];

  return { blob, extension };
}
