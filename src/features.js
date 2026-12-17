/**
 * Lightweight browser image preprocessing (224x224) + tabular/text feature builder.
 */

export const IMAGE_SIZE = 224;
const IMAGENET_MEAN = [0.485, 0.456, 0.406];
const IMAGENET_STD = [0.229, 0.224, 0.225];

/**
 * Compute pixel statistics and ImageNet-normalized NCHW tensor from RGBA data.
 */
export function extractImageStatsAndTensor(rgba, width = IMAGE_SIZE, height = IMAGE_SIZE) {
  const nPixels = width * height;
  const tensor = new Float32Array(3 * nPixels);

  let sumLuma = 0;
  let sumLumaSq = 0;
  let edgeSum = 0;
  let centerLuma = 0;
  let centerCount = 0;

  const x0 = Math.floor(width * 0.25);
  const x1 = Math.floor(width * 0.75);
  const y0 = Math.floor(height * 0.25);
  const y1 = Math.floor(height * 0.75);

  const lumaAt = (idx) =>
    (0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2]) / 255;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      const i = p * 4;
      const r = rgba[i] / 255;
      const g = rgba[i + 1] / 255;
      const b = rgba[i + 2] / 255;

      tensor[p] = (r - IMAGENET_MEAN[0]) / IMAGENET_STD[0];
      tensor[nPixels + p] = (g - IMAGENET_MEAN[1]) / IMAGENET_STD[1];
      tensor[2 * nPixels + p] = (b - IMAGENET_MEAN[2]) / IMAGENET_STD[2];

      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      sumLuma += luma;
      sumLumaSq += luma * luma;

      if (x >= x0 && x < x1 && y >= y0 && y < y1) {
        centerLuma += luma;
        centerCount++;
      }

      if (x > 0 && y > 0) {
        const left = lumaAt((y * width + (x - 1)) * 4);
        const up = lumaAt(((y - 1) * width + x) * 4);
        edgeSum += Math.abs(luma - left) + Math.abs(luma - up);
      }
    }
  }

  const meanLuma = sumLuma / nPixels;
  const variance = Math.max(0, sumLumaSq / nPixels - meanLuma * meanLuma);
  const contrast = Math.sqrt(variance);
  const sharpness = Math.min(1, (edgeSum / nPixels) * 3.5);
  const centerMean = centerCount > 0 ? centerLuma / centerCount : meanLuma;
  const centerRatio = meanLuma > 0.01 ? centerMean / meanLuma : 1.0;

  return {
    stats: {
      brightness: Number(meanLuma.toFixed(3)),
      contrast: Number(contrast.toFixed(3)),
      sharpness: Number(sharpness.toFixed(3)),
      centerRatio: Number(centerRatio.toFixed(3))
    },
    tensor
  };
}

/**
 * Browser-only: resize an HTMLImageElement or ImageBitmap onto a 224x224 canvas.
 */
export function preprocessBrowserImage(imgElement, canvasEl) {
  const canvas = canvasEl || document.createElement('canvas');
  canvas.width = IMAGE_SIZE;
  canvas.height = IMAGE_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, IMAGE_SIZE, IMAGE_SIZE);

  // Center-crop square to preserve aspect ratio
  const srcW = imgElement.naturalWidth || imgElement.width || IMAGE_SIZE;
  const srcH = imgElement.naturalHeight || imgElement.height || IMAGE_SIZE;
  const side = Math.min(srcW, srcH);
  const sx = Math.max(0, Math.floor((srcW - side) / 2));
  const sy = Math.max(0, Math.floor((srcH - side) / 2));

  ctx.drawImage(imgElement, sx, sy, side, side, 0, 0, IMAGE_SIZE, IMAGE_SIZE);
  const imageData = ctx.getImageData(0, 0, IMAGE_SIZE, IMAGE_SIZE);
  return extractImageStatsAndTensor(imageData.data, IMAGE_SIZE, IMAGE_SIZE);
}

/**
 * Extract lightweight tabular + text features matching the Kaggle LightGBM schema.
 */
export function extractProfileFeatures(profile) {
  const story = String(profile.story || '').trim();
  const words = story ? story.split(/\s+/).length : 0;
  const positiveHits = (story.match(/\b(gentle|love|playful|calm|friendly|trained|sweet|healthy|ready)\b/gi) || []).length;

  return {
    isDog: profile.species === 'Dog' ? 1 : 0,
    ageMonths: Math.max(0, Number(profile.ageMonths) || 0),
    vaccinated: profile.vaccinated ? 1 : 0,
    dewormed: profile.dewormed ? 1 : 0,
    sterilized: profile.sterilized ? 1 : 0,
    feeRM: Math.max(0, Number(profile.feeRM) || 0),
    descChars: story.length,
    descWords: words,
    positiveCueCount: positiveHits
  };
}
