// Product and workspace images are stored on our own server, so a product
// picture never leaves the platform and the same origin serves the file.

import { api } from "./api";

const MAX_BYTES = 5 * 1024 * 1024;

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("The image could not be read."));
    reader.readAsDataURL(file);
  });
}

export async function uploadImage(file) {
  if (!file) {
    throw new Error("No image file selected.");
  }

  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose an image file (JPEG, PNG, WebP or GIF)");
  }

  if (file.size > MAX_BYTES) {
    throw new Error("File is too large (max 5 MB)");
  }

  const dataUrl = await readAsDataUrl(file);
  const result = await api.uploads.image(dataUrl, file.name || "");
  if (!result?.url) {
    throw new Error("The image could not be stored.");
  }
  // Store the relative path, not the current host: the product record must
  // keep working when the API moves from localhost/ngrok to Render.
  return result.url;
}

// The product picker uses this name.
export const uploadProductImage = uploadImage;

export default uploadImage;
