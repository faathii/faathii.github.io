import * as THREE from 'three';

export interface WalnutTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export interface LiveDisplaySet {
  oscilloscope: THREE.CanvasTexture;
  linuxConsole: THREE.CanvasTexture;
  socRadar: THREE.CanvasTexture;
  socTraffic: THREE.CanvasTexture;
  update: (timeSec: number) => void;
  dispose: () => void;
}

/**
 * Genera textura PBR de madera de nogal cálido + mapa de relieve (bump) procedural.
 */
export function createWalnutTextures(): WalnutTextureSet {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Base nogal cálido
  cCtx.fillStyle = '#3f2a1d';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Vetas orgánicas horizontales
  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin(y * 0.045) * 0.5 + Math.sin(y * 0.13 + 1.2) * 0.35 + Math.cos(y * 0.018) * 0.4;
    const tone = Math.round(wave * 18);
    const r = Math.max(28, Math.min(96, 65 + tone));
    const g = Math.max(18, Math.min(68, 43 + Math.round(tone * 0.72)));
    const b = Math.max(12, Math.min(48, 29 + Math.round(tone * 0.52)));

    cCtx.fillStyle = `rgb(${r},${g},${b})`;
    cCtx.fillRect(0, y, size, 2);

    const bVal = Math.max(40, Math.min(220, 128 + tone * 2));
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(0, y, size, 2);
  }

  // Fibras finas longitudinales
  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % size;
    const y = (i * 197) % size;
    const w = 40 + ((i * 29) % 140);
    cCtx.fillStyle = i % 2 === 0 ? 'rgba(20, 12, 7, 0.18)' : 'rgba(135, 92, 60, 0.12)';
    cCtx.fillRect(x, y, w, 1.4);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1);

  return { map, bumpMap };
}

/**
 * Genera textura mate sutil de yeso arquitectónico grafito cálido.
 */
export function createPlasterWallTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b1714';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 3200; i++) {
    const x = (i * 89) % size;
    const y = (i * 163) % size;
    const v = i % 2 === 0 ? 'rgba(255,248,240,0.025)' : 'rgba(0,0,0,0.06)';
    ctx.fillStyle = v;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 3);
  return tex;
}

/**
 * Tapete antiestático ESD con retícula técnica milimetrada para el taller electrónico.
 */
export function createEsdMatTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#162d2a';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(52, 211, 153, 0.16)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Pizarra de cristal esmerilado con diagrama minimalista de conectores JSON-RPC.
 */
export function createWhiteboardTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1f1b18';
  ctx.fillRect(0, 0, w, h);

  // Rejilla muy suave
  ctx.strokeStyle = 'rgba(247, 243, 237, 0.045)';
  ctx.lineWidth = 1;
  for (let x = 32; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  const pts: Array<[number, number]> = [
    [95, 128],
    [220, 72],
    [220, 184],
    [340, 128],
    [435, 86],
    [435, 170],
  ];

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
  ctx.lineWidth = 2.5;
  const links: Array<[number, number]> = [
    [0, 1],
    [0, 2],
    [1, 3],
    [2, 3],
    [3, 4],
    [3, 5],
  ];
  for (const [a, b] of links) {
    ctx.beginPath();
    ctx.moveTo(pts[a][0], pts[a][1]);
    ctx.lineTo(pts[b][0], pts[b][1]);
    ctx.stroke();
  }

  pts.forEach(([px, py], i) => {
    ctx.beginPath();
    ctx.arc(px, py, i === 3 ? 16 : 11, 0, Math.PI * 2);
    ctx.fillStyle = i === 3 ? '#f59e0b' : '#2a2420';
    ctx.fill();
    ctx.strokeStyle = '#f7f3ed';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Horizonte cálido de atardecer para el ventanal de la estación de Contacto.
 */
export function createSunsetWindowTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#141829');
  sky.addColorStop(0.45, '#3b2420');
  sky.addColorStop(0.76, '#a94819');
  sky.addColorStop(0.94, '#f59e0b');
  sky.addColorStop(1, '#fde68a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Halo solar suave en el horizonte
  const sun = ctx.createRadialGradient(w * 0.56, h * 0.82, 6, w * 0.56, h * 0.82, 160);
  sun.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
  sun.addColorStop(0.5, 'rgba(245, 158, 11, 0.25)');
  sun.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  // Silueta suave de sierras/ciudad lejana
  ctx.fillStyle = 'rgba(22, 16, 15, 0.78)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.79);
  ctx.quadraticCurveTo(w * 0.22, h * 0.67, w * 0.48, h * 0.77);
  ctx.quadraticCurveTo(w * 0.74, h * 0.85, w, h * 0.73);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Conjunto de texturas dinámicas (osciloscopio, consola Linux, radar SOC y tráfico)
 * que se actualizan suavemente en tiempo real.
 */
export function createLiveDisplays(): LiveDisplaySet {
  const make = (w: number, h: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas, ctx, tex, w, h };
  };

  const osc = make(256, 160);
  const con = make(192, 256);
  const rad = make(256, 192);
  const trf = make(256, 192);

  const update = (timeSec: number) => {
    // 1. Osciloscopio (doble traza ámbar + esmeralda)
    osc.ctx.fillStyle = '#0c1413';
    osc.ctx.fillRect(0, 0, osc.w, osc.h);
    osc.ctx.strokeStyle = 'rgba(52, 211, 153, 0.14)';
    osc.ctx.lineWidth = 1;
    for (let x = 32; x < osc.w; x += 32) {
      osc.ctx.beginPath();
      osc.ctx.moveTo(x, 0);
      osc.ctx.lineTo(x, osc.h);
      osc.ctx.stroke();
    }
    osc.ctx.beginPath();
    osc.ctx.moveTo(0, osc.h * 0.5);
    osc.ctx.lineTo(osc.w, osc.h * 0.5);
    osc.ctx.stroke();

    osc.ctx.strokeStyle = '#f59e0b';
    osc.ctx.lineWidth = 2.4;
    osc.ctx.beginPath();
    for (let x = 0; x <= osc.w; x += 4) {
      const y = osc.h * 0.5 + Math.sin((x / osc.w) * Math.PI * 4 + timeSec * 2.4) * 34;
      if (x === 0) osc.ctx.moveTo(x, y);
      else osc.ctx.lineTo(x, y);
    }
    osc.ctx.stroke();

    osc.ctx.strokeStyle = 'rgba(52, 211, 153, 0.72)';
    osc.ctx.lineWidth = 1.6;
    osc.ctx.beginPath();
    for (let x = 0; x <= osc.w; x += 4) {
      const y = osc.h * 0.5 + Math.cos((x / osc.w) * Math.PI * 6 - timeSec * 1.8) * 18;
      if (x === 0) osc.ctx.moveTo(x, y);
      else osc.ctx.lineTo(x, y);
    }
    osc.ctx.stroke();
    osc.tex.needsUpdate = true;

    // 2. Consola Linux vertical (telemetría limpia)
    con.ctx.fillStyle = '#0e0c0b';
    con.ctx.fillRect(0, 0, con.w, con.h);
    for (let i = 0; i < 11; i++) {
      const lw = 48 + ((Math.sin(i * 1.7 + timeSec * 0.6) * 0.5 + 0.5) * 108);
      con.ctx.fillStyle = i % 3 === 0 ? 'rgba(245, 158, 11, 0.72)' : 'rgba(194, 184, 172, 0.34)';
      con.ctx.fillRect(16, 18 + i * 20, lw, 6);
    }
    con.tex.needsUpdate = true;

    // 3. Radar perimetral SOC
    rad.ctx.fillStyle = '#0f0d0c';
    rad.ctx.fillRect(0, 0, rad.w, rad.h);
    const cx = rad.w * 0.5;
    const cy = rad.h * 0.5;
    for (let r = 1; r <= 3; r++) {
      rad.ctx.beginPath();
      rad.ctx.arc(cx, cy, r * 24, 0, Math.PI * 2);
      rad.ctx.strokeStyle = r === 3 ? 'rgba(245, 158, 11, 0.5)' : 'rgba(52, 211, 153, 0.25)';
      rad.ctx.lineWidth = 1.4;
      rad.ctx.stroke();
    }
    const ang = timeSec * 1.1;
    rad.ctx.strokeStyle = '#f59e0b';
    rad.ctx.lineWidth = 2.2;
    rad.ctx.beginPath();
    rad.ctx.moveTo(cx, cy);
    rad.ctx.lineTo(cx + Math.cos(ang) * 72, cy + Math.sin(ang) * 72);
    rad.ctx.stroke();
    rad.tex.needsUpdate = true;

    // 4. Barras de tráfico de red SOC
    trf.ctx.fillStyle = '#0f0d0c';
    trf.ctx.fillRect(0, 0, trf.w, trf.h);
    for (let b = 0; b < 10; b++) {
      const bh = 28 + Math.abs(Math.sin(timeSec * 1.3 + b * 0.85)) * 104;
      trf.ctx.fillStyle = b === 5 ? '#f59e0b' : 'rgba(52, 211, 153, 0.55)';
      trf.ctx.fillRect(20 + b * 22, trf.h - 22 - bh, 13, bh);
    }
    trf.tex.needsUpdate = true;
  };

  update(0);

  return {
    oscilloscope: osc.tex,
    linuxConsole: con.tex,
    socRadar: rad.tex,
    socTraffic: trf.tex,
    update,
    dispose: () => {
      osc.tex.dispose();
      con.tex.dispose();
      rad.tex.dispose();
      trf.tex.dispose();
    },
  };
}
