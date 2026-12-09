// Helpers for turning uploaded images into compact data URLs.
// Storing raw camera photos as base64 in localStorage can easily exceed the
// browser quota (usually 5-10 MB), which used to crash the admin save flow.

const readAsDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('Could not read the image file.'));
  reader.readAsDataURL(file);
});

const loadImage = (src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('Could not load the image.'));
  img.src = src;
});

/**
 * Convert an image File into a resized JPEG data URL.
 * Small files (and GIFs, to preserve animation) are returned unchanged.
 */
export async function optimizeImageForStorage(file, options = {}) {
  const { maxSize = 1400, quality = 0.82, smallFileLimit = 180 * 1024 } = options;

  if (!file || typeof file.type !== 'string' || !file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file.');
  }

  const original = await readAsDataUrl(file);

  // Already compact, or animated — keep it as-is.
  if (file.size <= smallFileLimit || file.type === 'image/gif') return original;

  const img = await loadImage(original);
  const scale = Math.min(1, maxSize / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
  const height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return original;

  // White background prevents transparent pixels from turning black in JPEG.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const compressed = canvas.toDataURL('image/jpeg', quality);
  return compressed.length < original.length ? compressed : original;
}
