export const MAX_PIXELS = 1500000;

const MAX_RATIO = 2;

export function drawingSize(cssWidth, cssHeight, devicePixelRatio, maxPixels = MAX_PIXELS) {
  const budgetRatio = Math.sqrt(maxPixels / (cssWidth * cssHeight));
  const ratio = Math.min(devicePixelRatio, MAX_RATIO, budgetRatio);
  return {
    width: Math.max(1, Math.floor(cssWidth * ratio)),
    height: Math.max(1, Math.floor(cssHeight * ratio)),
  };
}
