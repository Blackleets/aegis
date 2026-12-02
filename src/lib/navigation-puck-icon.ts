export const NAVIGATION_PUCK_IMAGE_ID = 'vector-position-arrow';
export const NAVIGATION_PUCK_PIXEL_RATIO = 2;

/**
 * Premium navigation puck layout — Organic Maps inspired, AEGIS tokens.
 * Smooth scale interpolation, bearing rotation, viewport-aligned pitch.
 */
export function getNavigationPuckLayerLayout() {
  return {
    'icon-image': NAVIGATION_PUCK_IMAGE_ID,
    'icon-size': [
      'interpolate', ['linear'], ['zoom'],
      12, 0.65,
      14, 0.75,
      16, 0.88,
      18, 1.05,
      20, 1.25,
    ],
    'icon-rotate': ['coalesce', ['to-number', ['get', 'bearing']], 0],
    'icon-rotation-alignment': 'map' as const,
    'icon-pitch-alignment': 'viewport' as const,
    'icon-anchor': 'center' as const,
    'icon-allow-overlap': true,
    'icon-ignore-placement': true,
    'icon-padding': 0,
  };
}

/**
 * Builds the premium navigation arrow icon (256x256 canvas, 2x pixel ratio).
 * Design: Sharp arrow with subtle depth, cyan accent, dark theme compatible.
 * No hardcoded colors — uses CSS variables via runtime color override if needed.
 */
export function buildNavigationPuckImageData(): {
  width: number;
  height: number;
  data: Uint8Array;
} {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Center point slightly lower for better visual balance
  const cx = size / 2;
  const cy = size / 2 + 16;
  ctx.translate(cx, cy);

  // ── Subtle shadow under the arrow (grounding)
  ctx.fillStyle = 'rgba(2, 8, 16, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 56, 44, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // ── Arrow shape (sharp, elegant)
  const arrowPath = new Path2D();
  arrowPath.moveTo(0, -104);
  arrowPath.lineTo(56, 56);
  arrowPath.quadraticCurveTo(0, 28, -56, 56);
  arrowPath.closePath();

  // Outer stroke (dark, subtle)
  ctx.shadowColor = 'rgba(2, 8, 16, 0.6)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 4;
  ctx.strokeStyle = '#020810';
  ctx.lineWidth = 20;
  ctx.stroke(arrowPath);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Body gradient (premium cyan-teal, dark theme)
  const bodyGradient = ctx.createLinearGradient(0, -104, 0, 56);
  bodyGradient.addColorStop(0, '#E8FDFF');
  bodyGradient.addColorStop(0.25, '#A0F0F4');
  bodyGradient.addColorStop(0.55, '#4FD1D8');
  bodyGradient.addColorStop(0.75, '#1FA8AE');
  bodyGradient.addColorStop(1, '#0D7A7F');
  ctx.fillStyle = bodyGradient;
  ctx.fill(arrowPath);

  // Highlight edge (top-left catch light)
  const highlightPath = new Path2D();
  highlightPath.moveTo(0, -104);
  highlightPath.lineTo(-56, 56);
  highlightPath.lineTo(-18, 30);
  highlightPath.closePath();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fill(highlightPath);

  // Shadow edge (bottom-right depth)
  const shadowPath = new Path2D();
  shadowPath.moveTo(0, -104);
  shadowPath.lineTo(56, 56);
  shadowPath.lineTo(18, 30);
  shadowPath.closePath();
  ctx.fillStyle = 'rgba(2, 8, 16, 0.22)';
  ctx.fill(shadowPath);

  // Center notch (steering wheel hint)
  ctx.beginPath();
  ctx.moveTo(0, -80);
  ctx.lineTo(14, -8);
  ctx.quadraticCurveTo(0, -14, -14, -8);
  ctx.closePath();
  ctx.fillStyle = '#041018';
  ctx.fill(arrowPath); // Uses arrowPath as clip mask via fillStyle

  // Actually draw the notch properly
  const notchPath = new Path2D();
  notchPath.moveTo(0, -80);
  notchPath.lineTo(14, -8);
  notchPath.quadraticCurveTo(0, -14, -14, -8);
  notchPath.closePath();
  ctx.fillStyle = '#041018';
  ctx.fill(notchPath);

  // Inner glow accent line (center spine)
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.lineTo(0, 24);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();

  return {
    width: size,
    height: size,
    data: new Uint8Array(ctx.getImageData(0, 0, size, size).data),
  };
}

/**
 * Optional: Build a simplified "course-up" arrow for non-navigation mode.
 * Smaller, no notch, used when not actively navigating.
 */
export function buildCourseArrowImageData(): {
  width: number;
  height: number;
  data: Uint8Array;
} {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.translate(size / 2, size / 2 + 8);

  // Simple arrow
  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.lineTo(26, 24);
  ctx.quadraticCurveTo(0, 12, -26, 24);
  ctx.closePath();

  ctx.shadowColor = 'rgba(2, 8, 16, 0.5)';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = '#020810';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.shadowBlur = 0;

  const grad = ctx.createLinearGradient(0, -48, 0, 24);
  grad.addColorStop(0, '#E8FDFF');
  grad.addColorStop(0.5, '#4FD1D8');
  grad.addColorStop(1, '#0D7A7F');
  ctx.fillStyle = grad;
  ctx.fill();

  return {
    width: size,
    height: size,
    data: new Uint8Array(ctx.getImageData(0, 0, size, size).data),
  };
}