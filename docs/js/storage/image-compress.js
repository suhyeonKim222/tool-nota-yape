const rasterSignatures = {
  'image/png': [137, 80, 78, 71, 13, 10, 26, 10],
  'image/jpeg': [255, 216, 255],
  'image/webp': [82, 73, 70, 70, null, null, null, null, 87, 69, 66, 80],
};

const maxUploadBytes = 10 * 1024 * 1024;
const logoBudget = 80 * 1024;
const qrBudget = 180 * 1024;

async function validateUpload(file) {
  if (!(file instanceof Blob) || file.size === 0) {
    throw new Error('Selecciona una imagen que no esté vacía.');
  }
  const isSvg = file.type === 'image/svg+xml';
  if (!isSvg && !Object.hasOwn(rasterSignatures, file.type)) {
    throw new Error('Usa una imagen en formato PNG, JPEG, WebP o SVG.');
  }
  if (file.size > maxUploadBytes) {
    throw new Error('La imagen debe pesar como máximo 10 MB.');
  }

  if (isSvg) {
    const xml = new DOMParser().parseFromString(await file.text(), 'image/svg+xml');
    if (xml.documentElement instanceof SVGSVGElement && !xml.querySelector('parsererror')) return;
  } else {
    const signature = rasterSignatures[file.type];
    const bytes = new Uint8Array(await file.slice(0, signature.length).arrayBuffer());
    if (bytes.length === signature.length && signature.every((byte, index) =>
      byte === null || bytes[index] === byte)) return;
  }
  throw new Error('El contenido de la imagen no coincide con su formato.');
}

function encodeWithinBudget(canvas, mimeType, budget, quality) {
  const dataUrl = canvas.toDataURL(mimeType, quality);
  // Count the header and base64 overhead because storage persists the full URL.
  return dataUrl.startsWith(`data:${mimeType};base64,`) && dataUrl.length <= budget
    ? dataUrl
    : null;
}

function makeHighContrast(context, width, height) {
  const pixels = context.getImageData(0, 0, width, height);
  const { data } = pixels;
  const histogram = new Uint32Array(256);
  let totalLuminance = 0;

  for (let i = 0; i < data.length; i += 4) {
    const luminance = (data[i] * 54 + data[i + 1] * 183 + data[i + 2] * 19) >> 8;
    data[i] = luminance;
    histogram[luminance]++;
    totalLuminance += luminance;
  }

  // Otsu's threshold separates light and dark pixels, including colored QR codes.
  const pixelCount = width * height;
  let darkCount = 0;
  let darkLuminance = 0;
  let bestSeparation = 0;
  let threshold = 127;
  for (let level = 0; level < histogram.length; level++) {
    darkCount += histogram[level];
    darkLuminance += level * histogram[level];
    const lightCount = pixelCount - darkCount;
    if (darkCount === 0 || lightCount === 0) continue;

    const meanDifference = darkLuminance / darkCount - (totalLuminance - darkLuminance) / lightCount;
    const separation = darkCount * lightCount * meanDifference ** 2;
    if (separation > bestSeparation) {
      bestSeparation = separation;
      threshold = level;
    }
  }

  for (let i = 0; i < data.length; i += 4) {
    const value = data[i] <= threshold ? 0 : 255;
    data[i] = data[i + 1] = data[i + 2] = value;
  }
  context.putImageData(pixels, 0, 0);
}

async function compressUpload(file, isQr) {
  await validateUpload(file);
  // SVGs are decoded in browser image mode, which disables scripts and external resources.
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = objectUrl;
    try {
      await image.decode();
    } catch {
      throw new Error('No se pudo abrir la imagen. Prueba con otro archivo.');
    }
    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error('La imagen no tiene dimensiones válidas.');
    }

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: isQr });
    if (!context) throw new Error('Este navegador no pudo procesar la imagen.');

    const limit = isQr ? 480 : 240;
    const maxSide = Math.max(image.naturalWidth, image.naturalHeight);
    for (let side = Math.min(maxSide, limit); side >= 1; side = Math.floor(side * 0.75)) {
      const scale = side / maxSide;
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.imageSmoothingEnabled = !isQr;
      if (isQr) {
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
      } else {
        context.imageSmoothingQuality = 'high';
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      if (isQr) {
        makeHighContrast(context, canvas.width, canvas.height);
        // Avoid losing QR detail through lossy encoding or repeated shrinking.
        const png = encodeWithinBudget(canvas, 'image/png', qrBudget);
        if (png) return png;
        break;
      }

      const png = encodeWithinBudget(canvas, 'image/png', logoBudget);
      if (png) return png;
      for (const quality of [0.9, 0.75, 0.6]) {
        const webp = encodeWithinBudget(canvas, 'image/webp', logoBudget, quality);
        if (webp) return webp;
      }
    }
    throw new Error('La imagen comprimida supera el tamaño permitido. Prueba con otro archivo.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/** Resize a local store logo and return a PNG or WebP data URL. */
export function compressLogo(file) {
  return compressUpload(file, false);
}

/** Resize a local Yape or Plin QR image and return a black-and-white PNG data URL. */
export function compressQr(file) {
  return compressUpload(file, true);
}
