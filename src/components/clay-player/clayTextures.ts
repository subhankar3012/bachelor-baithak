import * as THREE from 'three';

/**
 * Generates a subtle hand-moulded matte clay noise bump map.
 * Used with bumpScale: 0.01 on MeshPhysicalMaterial.
 */
export function createClayNoiseBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Soft low-frequency hand-pressed undulations
  for (let i = 0; i < 140; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 12 + Math.random() * 32;
    const v = 120 + Math.floor(Math.random() * 18);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${v},${v},${v},0.12)`);
    g.addColorStop(1, 'rgba(128,128,128,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine matte micro-grain
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 40;
    d[i] = Math.min(255, Math.max(0, d[i] + n));
    d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + n));
    d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(.54, .54);
  return tex;
}

/**
 * Generates crisp transparent click wheel labels positioned at exact radius 0.88
 * on a ring of outer radius 1.25 (so normalized offset = 0.88 / 1.25 = 0.704).
 */
export function createWheelLabelsTexture(isPlaying: boolean): THREE.CanvasTexture {
  const size = 512;
  const half = size / 2;
  const rLabel = (0.88 / 1.25) * half;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const drawLabel = (text: string, x: number, y: number, font: string) => {
    ctx.font = font;
    // Slight warm highlight below for subtle debossed clay print feel
    ctx.fillStyle = 'rgba(112,46,2,.5)';
    ctx.fillText(text, x, y + 1.5);
    // Warm dark cocoa ink
    ctx.fillStyle = '#fffaf0';
    ctx.fillText(text, x, y);
  };

  // Top: MENU
  drawLabel('MENU', half, half - rLabel, '800 30px "Plus Jakarta Sans", ui-rounded, system-ui, sans-serif');

  // Left: Previous icon (crisp vector triangles + bar)
  const drawSkip = (cx: number, cy: number, dir: -1 | 1) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(dir, 1);
    ctx.fillStyle = '#fffaf0';
    // Bar on right
    ctx.fillRect(14, -14, 5, 28);
    // Triangle 1
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-4, -13);
    ctx.lineTo(-4, 13);
    ctx.closePath();
    ctx.fill();
    // Triangle 2
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(-18, -13);
    ctx.lineTo(-18, 13);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawSkip(half - rLabel, half, -1);
  drawSkip(half + rLabel, half, 1);

  // Bottom: Play / Pause vector glyph
  ctx.save();
  ctx.translate(half, half + rLabel);
  ctx.fillStyle = '#fffaf0';
  if (isPlaying) {
    ctx.fillRect(-13, -13, 9, 26);
    ctx.fillRect(4, -13, 9, 26);
  } else {
    // Classic Play+Pause mark on wheel bottom
    ctx.beginPath();
    ctx.moveTo(-20, -13);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-20, 13);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(6, -12, 5, 24);
    ctx.fillRect(15, -12, 5, 24);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates a soft dark contact shadow blob to sit at y = -3.14 right under the device.
 */
export function createContactBlobTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Key lamp is on the left (-X), so shift shadow slightly right (+X)
  ctx.save();
  ctx.translate(w * 0.52, h * 0.5);
  ctx.scale(1.0, 0.44);
  const g = ctx.createRadialGradient(0, 0, 18, 0, 0, 210);
  g.addColorStop(0, 'rgba(10, 6, 3, 0.72)');
  g.addColorStop(0.45, 'rgba(10, 6, 3, 0.36)');
  g.addColorStop(0.78, 'rgba(10, 6, 3, 0.12)');
  g.addColorStop(1, 'rgba(10, 6, 3, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 210, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * Creates a crisp raised/embossed "BB" texture for the clay body surface
 * using both color and bump map so it catches light naturally.
 */
export function createBBReliefMaps(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 256;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d')!;
  cCtx.clearRect(0, 0, w, h);
  cCtx.font = '800 176px "Plus Jakarta Sans", ui-rounded, system-ui, sans-serif';
  cCtx.textAlign = 'center';
  cCtx.textBaseline = 'middle';
  // Warm subtle recessed shadow tint
  cCtx.fillStyle = 'rgba(128, 92, 50, 0.48)';
  cCtx.fillText('BB', w / 2, h / 2 - 2);
  // Subtle cream lower bevel
  cCtx.fillStyle = 'rgba(255, 245, 224, 0.45)';
  cCtx.fillText('BB', w / 2 + 1, h / 2 + 2);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);
  bCtx.font = '800 176px "Plus Jakarta Sans", ui-rounded, system-ui, sans-serif';
  bCtx.textAlign = 'center';
  bCtx.textBaseline = 'middle';
  bCtx.fillStyle = '#d8d8d8';
  bCtx.fillText('BB', w / 2, h / 2);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;
  return { map, bumpMap };
}
