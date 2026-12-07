/**
 * Generador procedural de 120 fotogramas en Canvas 2D.
 * Simula una secuencia 3D de despiece técnico por 4 capas:
 *   Capa 0 (base):   Hardware / PCB & Edge AI (KiCad + RPi 5)
 *   Capa 1 (media):  Kernel Linux, Virtualización & HomeLab (systemd / Polkit)
 *   Capa 2 (media+): Red, Firewall & Ciberseguridad Defensiva (HFS-Sentry / TLS)
 *   Capa 3 (top):    Software Modular, Conectores JSON-RPC & IA Local (AriaOS)
 *
 * Está diseñado para sustituirse por una secuencia real .webp/.avif desde stageConfig.ts
 * sin cambiar el resto de la arquitectura.
 */

interface Point2D {
  x: number;
  y: number;
  depth: number;
}

interface ProjectionContext {
  cx: number;
  cy: number;
  scale: number;
  cosYaw: number;
  sinYaw: number;
  cosPitch: number;
  sinPitch: number;
}

const ACCENT_RGB = '249, 115, 22'; // #f97316
const SLATE_RGB = '161, 168, 182';
const BRIGHT_RGB = '244, 245, 247';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Calcula cuánto protagonismo tiene cada una de las 4 capas en el progreso actual [0..1].
 */
function layerWeight(progress: number, center: number, radius: number): number {
  const dist = Math.abs(progress - center);
  const t = clamp(1 - dist / radius, 0, 1);
  return t * t * (3 - 2 * t);
}

function project(x: number, y: number, z: number, p: ProjectionContext): Point2D {
  // Rotación orbital alrededor del eje Y (vertical)
  const rx = x * p.cosYaw - z * p.sinYaw;
  const rz = x * p.sinYaw + z * p.cosYaw;

  // Inclinación de cámara (pitch)
  const ry = y * p.cosPitch - rz * p.sinPitch;
  const depth = y * p.sinPitch + rz * p.cosPitch;

  // Perspectiva sutil para dar profundidad real sin distorsión agresiva
  const fov = 7.4;
  const persp = fov / (fov + depth * 0.42);

  return {
    x: p.cx + rx * p.scale * persp,
    y: p.cy - ry * p.scale * persp,
    depth,
  };
}

function drawQuad(
  ctx: CanvasRenderingContext2D,
  pts: [Point2D, Point2D, Point2D, Point2D],
  fill: string,
  stroke: string,
  lineWidth = 1,
): void {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  ctx.lineTo(pts[1].x, pts[1].y);
  ctx.lineTo(pts[2].x, pts[2].y);
  ctx.lineTo(pts[3].x, pts[3].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawSlab(
  ctx: CanvasRenderingContext2D,
  p: ProjectionContext,
  halfW: number,
  halfD: number,
  yCenter: number,
  thickness: number,
  highlight: number,
): void {
  const yTop = yCenter + thickness * 0.5;
  const yBot = yCenter - thickness * 0.5;

  const t0 = project(-halfW, yTop, -halfD, p);
  const t1 = project(halfW, yTop, -halfD, p);
  const t2 = project(halfW, yTop, halfD, p);
  const t3 = project(-halfW, yTop, halfD, p);

  const b0 = project(-halfW, yBot, -halfD, p);
  const b1 = project(halfW, yBot, -halfD, p);
  const b2 = project(halfW, yBot, halfD, p);
  const b3 = project(-halfW, yBot, halfD, p);

  const sideAlpha = 0.25 + highlight * 0.32;
  const borderAlpha = 0.14 + highlight * 0.55;
  const strokeColor =
    highlight > 0.35
      ? `rgba(${ACCENT_RGB}, ${borderAlpha.toFixed(3)})`
      : `rgba(${SLATE_RGB}, ${(0.14 + highlight * 0.2).toFixed(3)})`;

  // Caras laterales frontales según profundidad
  drawQuad(ctx, [t2, t3, b3, b2], `rgba(14, 17, 25, ${sideAlpha.toFixed(3)})`, strokeColor, 0.9);
  drawQuad(ctx, [t1, t2, b2, b1], `rgba(10, 12, 18, ${(sideAlpha + 0.12).toFixed(3)})`, strokeColor, 0.9);
  drawQuad(ctx, [t3, t0, b0, b3], `rgba(12, 15, 22, ${(sideAlpha + 0.06).toFixed(3)})`, strokeColor, 0.8);

  // Cara superior
  const topFill =
    highlight > 0.25
      ? `rgba(22, 25, 35, ${(0.72 + highlight * 0.2).toFixed(3)})`
      : 'rgba(13, 16, 23, 0.72)';
  drawQuad(ctx, [t0, t1, t2, t3], topFill, strokeColor, 1.1 + highlight * 0.6);

  // Esquinas técnicas de precisión
  if (highlight > 0.2) {
    ctx.fillStyle = `rgba(${ACCENT_RGB}, ${(highlight * 0.85).toFixed(3)})`;
    for (const pt of [t0, t1, t2, t3]) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBackgroundGrid(
  ctx: CanvasRenderingContext2D,
  p: ProjectionContext,
  width: number,
  height: number,
  progress: number,
): void {
  // Fondo base limpio con aura sutil en el centro del modelo
  ctx.fillStyle = '#07080b';
  ctx.fillRect(0, 0, width, height);

  const glowRadius = Math.max(width, height) * 0.48;
  const grad = ctx.createRadialGradient(p.cx, p.cy, 8, p.cx, p.cy, glowRadius);
  grad.addColorStop(0, `rgba(${ACCENT_RGB}, ${(0.08 + Math.sin(progress * Math.PI) * 0.05).toFixed(3)})`);
  grad.addColorStop(0.42, 'rgba(20, 25, 38, 0.28)');
  grad.addColorStop(1, 'rgba(7, 8, 11, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Rejilla isométrica técnica sobre el plano base
  const gridExtent = 3.2;
  const steps = 8;
  const yFloor = -1.65;

  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.beginPath();
  for (let i = -steps; i <= steps; i++) {
    const coord = (i / steps) * gridExtent;
    const a1 = project(coord, yFloor, -gridExtent, p);
    const a2 = project(coord, yFloor, gridExtent, p);
    ctx.moveTo(a1.x, a1.y);
    ctx.lineTo(a2.x, a2.y);

    const b1 = project(-gridExtent, yFloor, coord, p);
    const b2 = project(gridExtent, yFloor, coord, p);
    ctx.moveTo(b1.x, b1.y);
    ctx.lineTo(b2.x, b2.y);
  }
  ctx.stroke();

  // Eje vertical central de ensamblaje (guía CAD)
  const axisTop = project(0, 2.05, 0, p);
  const axisBot = project(0, yFloor, 0, p);
  ctx.save();
  ctx.setLineDash([4, 6]);
  ctx.strokeStyle = `rgba(${ACCENT_RGB}, 0.24)`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(axisBot.x, axisBot.y);
  ctx.lineTo(axisTop.x, axisTop.y);
  ctx.stroke();
  ctx.restore();
}

/**
 * Capa 0: Hardware / PCB & Edge AI (pistas de cobre a 45°, SoC central, pines GPIO)
 */
function drawHardwareLayer(
  ctx: CanvasRenderingContext2D,
  p: ProjectionContext,
  y: number,
  weight: number,
  progress: number,
): void {
  const half = 1.26;
  drawSlab(ctx, p, half, half, y, 0.11, weight);

  const ySurface = y + 0.06;

  // Pistas PCB enrutadas
  const traces: Array<Array<[number, number]>> = [
    [[-0.98, -0.75], [-0.45, -0.75], [-0.25, -0.35]],
    [[-0.98, -0.35], [-0.52, -0.35], [-0.28, -0.1]],
    [[0.98, 0.65], [0.55, 0.65], [0.3, 0.28]],
    [[0.98, -0.55], [0.62, -0.55], [0.35, -0.2]],
    [[-0.65, 0.95], [-0.65, 0.45], [-0.24, 0.22]],
    [[0.55, -0.95], [0.55, -0.42], [0.18, -0.25]],
  ];

  ctx.lineWidth = 1.15 + weight * 0.5;
  ctx.strokeStyle =
    weight > 0.2
      ? `rgba(${ACCENT_RGB}, ${(0.28 + weight * 0.58).toFixed(3)})`
      : `rgba(${SLATE_RGB}, 0.16)`;

  for (const trace of traces) {
    ctx.beginPath();
    trace.forEach(([tx, tz], i) => {
      const pt = project(tx, ySurface, tz, p);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();

    // Pulso eléctrico desplazándose a lo largo de la pista según el frame
    if (weight > 0.2) {
      const seg = (progress * 8) % 1;
      const [a, b] = seg < 0.5 ? [trace[0], trace[1]] : [trace[1], trace[2]];
      const localT = seg < 0.5 ? seg * 2 : (seg - 0.5) * 2;
      const px = a[0] + (b[0] - a[0]) * localT;
      const pz = a[1] + (b[1] - a[1]) * localT;
      const dot = project(px, ySurface, pz, p);
      ctx.fillStyle = `rgba(${BRIGHT_RGB}, ${(0.55 + weight * 0.45).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // SoC central elevado (Raspberry Pi 5 / NPU)
  drawSlab(ctx, p, 0.36, 0.36, y + 0.1, 0.08, weight);

  // Cabecera de pines GPIO en un lateral
  const pinCount = 8;
  ctx.fillStyle = `rgba(${ACCENT_RGB}, ${(0.22 + weight * 0.72).toFixed(3)})`;
  for (let i = 0; i < pinCount; i++) {
    const t = -0.82 + (i / (pinCount - 1)) * 1.64;
    const pin = project(t, ySurface + 0.03, 1.04, p);
    ctx.beginPath();
    ctx.arc(pin.x, pin.y, 1.7 + weight * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Capa 1: Kernel Linux, Virtualización & HomeLab (bloques modulares de VMs / contenedores / Polkit)
 */
function drawSystemsLayer(
  ctx: CanvasRenderingContext2D,
  p: ProjectionContext,
  y: number,
  weight: number,
  progress: number,
): void {
  const half = 1.14;
  drawSlab(ctx, p, half, half, y, 0.09, weight);

  const modules: Array<{ x: number; z: number; w: number; d: number; h: number }> = [
    { x: -0.52, z: -0.48, w: 0.34, d: 0.32, h: 0.16 + weight * 0.12 },
    { x: 0.48, z: -0.45, w: 0.36, d: 0.28, h: 0.13 + weight * 0.18 },
    { x: -0.48, z: 0.48, w: 0.32, d: 0.34, h: 0.14 + weight * 0.1 },
    { x: 0.48, z: 0.48, w: 0.36, d: 0.34, h: 0.18 + weight * 0.16 },
  ];

  // Bus interno en cruz (IPC / systemd)
  const yBus = y + 0.06;
  ctx.strokeStyle = `rgba(${weight > 0.25 ? ACCENT_RGB : SLATE_RGB}, ${(0.22 + weight * 0.55).toFixed(3)})`;
  ctx.lineWidth = 1.2;
  const h1 = project(-0.85, yBus, 0, p);
  const h2 = project(0.85, yBus, 0, p);
  const v1 = project(0, yBus, -0.85, p);
  const v2 = project(0, yBus, 0.85, p);
  ctx.beginPath();
  ctx.moveTo(h1.x, h1.y);
  ctx.lineTo(h2.x, h2.y);
  ctx.moveTo(v1.x, v1.y);
  ctx.lineTo(v2.x, v2.y);
  ctx.stroke();

  // Bloques de máquinas virtuales / daemons
  modules.forEach((m, idx) => {
    const lift = Math.sin(progress * Math.PI * 3 + idx * 1.4) * 0.03 * weight;
    const modY = y + 0.06 + m.h * 0.5 + lift;
    const tx0 = project(m.x - m.w, modY + m.h * 0.5, m.z - m.d, p);
    const tx1 = project(m.x + m.w, modY + m.h * 0.5, m.z - m.d, p);
    const tx2 = project(m.x + m.w, modY + m.h * 0.5, m.z + m.d, p);
    const tx3 = project(m.x - m.w, modY + m.h * 0.5, m.z + m.d, p);

    const bx1 = project(m.x + m.w, y + 0.05, m.z - m.d, p);
    const bx2 = project(m.x + m.w, y + 0.05, m.z + m.d, p);
    const bx3 = project(m.x - m.w, y + 0.05, m.z + m.d, p);

    const stroke =
      weight > 0.25 && idx % 2 === 0
        ? `rgba(${ACCENT_RGB}, ${(0.35 + weight * 0.5).toFixed(3)})`
        : `rgba(${SLATE_RGB}, ${(0.2 + weight * 0.28).toFixed(3)})`;

    drawQuad(ctx, [tx2, tx3, bx3, bx2], 'rgba(15, 19, 28, 0.86)', stroke, 0.9);
    drawQuad(ctx, [tx1, tx2, bx2, bx1], 'rgba(10, 13, 20, 0.9)', stroke, 0.9);
    drawQuad(ctx, [tx0, tx1, tx2, tx3], 'rgba(24, 29, 41, 0.9)', stroke, 1.05);
  });
}

/**
 * Capa 2: Red, Firewall & Ciberseguridad Defensiva (anillos perimetrales, paquetes filtrados, SHA-256)
 */
function drawSecurityLayer(
  ctx: CanvasRenderingContext2D,
  p: ProjectionContext,
  y: number,
  weight: number,
  progress: number,
): void {
  const outerR = 1.24;
  const innerR = 0.72;
  const segs = 32;

  // Anillo exterior de cortafuegos (ufw/nftables) segmentado
  for (let i = 0; i < segs; i++) {
    if (i % 4 === 3) continue; // Segmentación tipo radar/escudo
    const a0 = (i / segs) * Math.PI * 2 + progress * 1.6;
    const a1 = ((i + 0.78) / segs) * Math.PI * 2 + progress * 1.6;
    const p0 = project(Math.cos(a0) * outerR, y, Math.sin(a0) * outerR, p);
    const p1 = project(Math.cos(a1) * outerR, y, Math.sin(a1) * outerR, p);

    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.strokeStyle =
      weight > 0.25
        ? `rgba(${ACCENT_RGB}, ${(0.3 + weight * 0.65).toFixed(3)})`
        : `rgba(${SLATE_RGB}, 0.18)`;
    ctx.lineWidth = 1.4 + weight * 1.1;
    ctx.stroke();
  }

  // Anillo interior criptográfico (TLS / FIM SHA-256)
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2 - progress * 2.1;
    const pt = project(Math.cos(a) * innerR, y + 0.04, Math.sin(a) * innerR, p);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.strokeStyle = `rgba(${BRIGHT_RGB}, ${(0.14 + weight * 0.48).toFixed(3)})`;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Escudo hexagonal central
  ctx.beginPath();
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const pt = project(Math.cos(a) * 0.34, y + 0.06, Math.sin(a) * 0.34, p);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.fillStyle = `rgba(${ACCENT_RGB}, ${(0.06 + weight * 0.2).toFixed(3)})`;
  ctx.fill();
  ctx.strokeStyle = `rgba(${ACCENT_RGB}, ${(0.28 + weight * 0.68).toFixed(3)})`;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Nodos de paquetes inspeccionados en órbita
  for (let k = 0; k < 6; k++) {
    const angle = (k / 6) * Math.PI * 2 + progress * Math.PI * 3;
    const radius = k % 2 === 0 ? outerR : (outerR + innerR) * 0.5;
    const node = project(Math.cos(angle) * radius, y + 0.04, Math.sin(angle) * radius, p);
    ctx.fillStyle =
      k % 2 === 0
        ? `rgba(${ACCENT_RGB}, ${(0.3 + weight * 0.7).toFixed(3)})`
        : `rgba(${BRIGHT_RGB}, ${(0.25 + weight * 0.6).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(node.x, node.y, 2.2 + weight * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Capa 3: Software Modular, Conectores JSON-RPC & IA Local (grafo de nodos + enlaces verticales)
 */
function drawSoftwareLayer(
  ctx: CanvasRenderingContext2D,
  p: ProjectionContext,
  yTop: number,
  yBottom: number,
  weight: number,
  progress: number,
): void {
  const nodes: Array<[number, number, number]> = [
    [0, yTop + 0.22, 0], // Núcleo orquestador
    [-0.86, yTop, -0.52],
    [0.86, yTop, -0.48],
    [0.92, yTop + 0.04, 0.56],
    [-0.82, yTop + 0.04, 0.62],
    [0, yTop - 0.04, -0.96],
    [0, yTop - 0.02, 0.96],
  ];

  const projected = nodes.map(([nx, ny, nz]) => project(nx, ny, nz, p));

  // Enlaces entre nodos (arquitectura de conectores)
  ctx.lineWidth = 1 + weight * 0.45;
  ctx.strokeStyle =
    weight > 0.25
      ? `rgba(${ACCENT_RGB}, ${(0.24 + weight * 0.58).toFixed(3)})`
      : `rgba(${SLATE_RGB}, 0.16)`;

  ctx.beginPath();
  for (let i = 1; i < projected.length; i++) {
    ctx.moveTo(projected[0].x, projected[0].y);
    ctx.lineTo(projected[i].x, projected[i].y);
    const next = i === projected.length - 1 ? 1 : i + 1;
    ctx.moveTo(projected[i].x, projected[i].y);
    ctx.lineTo(projected[next].x, projected[next].y);
  }
  ctx.stroke();

  // Haces verticales de integración hacia la capa física (cuando nos acercamos al cierre)
  const syncStrength = smoothstep(0.68, 0.96, progress);
  if (syncStrength > 0.02) {
    ctx.save();
    ctx.setLineDash([3, 5]);
    ctx.strokeStyle = `rgba(${ACCENT_RGB}, ${(syncStrength * 0.48).toFixed(3)})`;
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const [nx, ny, nz] = nodes[i];
      const topPt = project(nx, ny, nz, p);
      const botPt = project(nx * 0.72, yBottom, nz * 0.72, p);
      ctx.beginPath();
      ctx.moveTo(topPt.x, topPt.y);
      ctx.lineTo(botPt.x, botPt.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Nodos luminosos
  projected.forEach((pt, idx) => {
    const isCore = idx === 0;
    const r = isCore ? 5.2 + weight * 2.4 : 2.8 + weight * 1.2;

    if (isCore) {
      ctx.fillStyle = `rgba(${ACCENT_RGB}, ${(0.14 + weight * 0.24).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle =
      isCore || weight > 0.35
        ? `rgba(${isCore ? ACCENT_RGB : BRIGHT_RGB}, ${(0.42 + weight * 0.58).toFixed(3)})`
        : `rgba(${SLATE_RGB}, 0.32)`;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.fill();
  });
}

/**
 * Renderiza un fotograma concreto [0 .. totalFrames - 1] en el contexto 2D.
 */
export function renderProceduralFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frameFloat: number,
  totalFrames: number,
): void {
  const progress = clamp(frameFloat / Math.max(1, totalFrames - 1), 0, 1);
  const isCompact = width < 960;

  // Desplazamiento horizontal suave en escritorio para equilibrar el texto alterno izq/der
  const w0 = layerWeight(progress, 0.16, 0.17);
  const w1 = layerWeight(progress, 0.39, 0.17);
  const w2 = layerWeight(progress, 0.64, 0.18);
  const w3 = layerWeight(progress, 0.88, 0.18);

  // Centrado limpio para servir de fondo arquitectónico equilibrado entre callout y foto
  const cx = width * 0.5;
  const cy = isCompact ? height * 0.42 : height * 0.51;

  // Escala sobria para no saturar cuando aparecen las fotos de proyecto
  const baseUnit = Math.min(width * (isCompact ? 0.38 : 0.22), height * (isCompact ? 0.22 : 0.31));
  const zoom = 0.94 + Math.sin(progress * Math.PI) * 0.1;
  const scale = baseUnit * zoom;

  // Órbita suave a lo largo de los 120 frames
  const yaw = -0.72 + progress * 1.24;
  const pitch = 0.58 - Math.sin(progress * Math.PI) * 0.12;

  const proj: ProjectionContext = {
    cx,
    cy,
    scale,
    cosYaw: Math.cos(yaw),
    sinYaw: Math.sin(yaw),
    cosPitch: Math.cos(pitch),
    sinPitch: Math.sin(pitch),
  };

  // Factor de explosión vertical: compacto en F001, despiezado durante el recorrido, re-acoplado parcialmente al final
  const explodeOpen = smoothstep(0.03, 0.22, progress);
  const explodeClose = 1 - smoothstep(0.92, 1.0, progress) * 0.28;
  const spacing = 0.24 + explodeOpen * explodeClose * 0.64;

  const y0 = -1.5 * spacing;
  const y1 = -0.5 * spacing;
  const y2 = 0.5 * spacing;
  const y3 = 1.5 * spacing;

  drawBackgroundGrid(ctx, proj, width, height, progress);

  // Orden pintor de abajo hacia arriba para correcta oclusión visual
  drawHardwareLayer(ctx, proj, y0, w0, progress);
  drawSystemsLayer(ctx, proj, y1, w1, progress);
  drawSecurityLayer(ctx, proj, y2, w2, progress);
  drawSoftwareLayer(ctx, proj, y3, y0, w3, progress);
}
