// Custom background image: resize an uploaded file to a JPEG data-URL.
// Stored under chrome.storage.local "customBackgroundImage" (no remote requests).

export const MAX_DIMENSION = 1920;
export const MAX_DATA_URL_CHARS = 4 * 1024 * 1024;

// Pure: scale (w, h) down so the longer side is at most max (never upscales).
export function fitSize(w, h, max = MAX_DIMENSION) {
  const scale = Math.min(1, max / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

// Only accept data-URL images; anything else is ignored when rendering.
export function isSafeImageUrl(value) {
  return typeof value === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

export async function fileToDataUrl(file) {
  if (!file || !file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  const bitmap = await createImageBitmap(file);
  const { width, height } = fitSize(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d").drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  const url = canvas.toDataURL("image/jpeg", 0.85);
  if (url.length > MAX_DATA_URL_CHARS) throw new Error("Image is too large even after resizing.");
  return url;
}
