/**
 * Motor panorámico 2.5D en Canvas: "El Estudio de Hamza"
 *
 * Al hacer scroll, la cámara realiza un giro panorámico continuo hacia la derecha
 * recorriendo los 8 espacios de trabajo de una misma habitación cálida y minimalista:
 *   0. Escritorio Principal (Monitor PC + teclado + ratón + lámpara)
 *   1. Banco de Taller Electrónico (ESD mat, osciloscopio, soldador, multímetro, PCB/RPi 5)
 *   2. Rincón HomeLab & Mini-Rack (servidores, switch con LEDs, SAI y consola Linux)
 *   3. Puesto SOC & Ciberseguridad (doble monitor con radar perimetral, firewall y token)
 *   4. Pizarra de Arquitectura & Estación Dev / IA Local (nodos, portátil y cubo GPU)
 *   5. Rincón de Biblioteca & Cuaderno (estantería cálida, planta, cuaderno abierto)
 *   6. Pared de Estudio & Credenciales (listones de madera y luz indirecta cálida)
 *   7. Ventanal al Atardecer & Mesa de Reunión (horizonte cálido y luz natural suave)
 */

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/**
 * Mapea el progreso de scroll [0..1] a la posición continua de cámara [0..7]
 * alineada con los centros exactos de las 8 escenas.
 */
function progressToCameraStation(progress: number): number {
  const stops: Array<[number, number]> = [
    [0.0, 0.0],
    [0.045, 0.0], // Breve respiro frente al monitor antes de empezar a girar
    [0.165, 1.0], // Taller PCB
    [0.315, 2.0], // HomeLab Rack
    [0.465, 3.0], // Puesto SOC
    [0.61, 4.0], // Dev & IA
    [0.735, 5.0], // Biblioteca / Blog
    [0.845, 6.0], // Estudio / Trayectoria
    [0.955, 7.0], // Ventanal / Contacto
    [1.0, 7.0],
  ];

  const p = clamp(progress, 0, 1);
  for (let i = 0; i < stops.length - 1; i++) {
    const [p0, s0] = stops[i];
    const [p1, s1] = stops[i + 1];
    if (p >= p0 && p <= p1) {
      const t = (p - p0) / Math.max(0.0001, p1 - p0);
      const eased = t * t * (3 - 2 * t);
      return s0 + (s1 - s0) * eased;
    }
  }
  return 7.0;
}

function drawWarmLampGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  intensity = 0.2,
  color = '245, 158, 11',
): void {
  const g = ctx.createRadialGradient(x, y, 4, x, y, radius);
  g.addColorStop(0, `rgba(${color}, ${intensity.toFixed(3)})`);
  g.addColorStop(0.48, `rgba(${color}, ${(intensity * 0.32).toFixed(3)})`);
  g.addColorStop(1, 'rgba(19, 17, 15, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/**
 * Plano trasero (parallax 0.68x): pared cálida, paneles acústicos de madera y zócalo continuo.
 */
function drawStudioWall(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  deskY: number,
  cameraStation: number,
): void {
  // Pared base grafito cálido
  const wallGrad = ctx.createLinearGradient(0, 0, 0, h);
  wallGrad.addColorStop(0, '#120f0d');
  wallGrad.addColorStop(0.52, '#1a1613');
  wallGrad.addColorStop(1, '#100e0c');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, h);

  // Paneles verticales de listones de madera cálida repartidos por la habitación (parallax 0.68x)
  const unitW = Math.max(w * 0.92, 920);
  const slatClusters = [0.42, 1.55, 2.52, 3.55, 4.58, 5.62, 6.22];
  for (const cluster of slatClusters) {
    const cx = (cluster - cameraStation) * unitW * 0.68 + w * 0.5;
    if (cx < -260 || cx > w + 260) continue;

    const panelW = 140;
    const panelH = deskY - 72;
    ctx.fillStyle = 'rgba(12, 10, 9, 0.45)';
    ctx.fillRect(cx - panelW * 0.5, 58, panelW, panelH);

    for (let s = 0; s < 7; s++) {
      const sx = cx - panelW * 0.5 + 8 + s * 19;
      ctx.fillStyle = 'rgba(78, 54, 38, 0.24)';
      ctx.fillRect(sx, 58, 10, panelH);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.04)';
      ctx.fillRect(sx, 58, 2, panelH);
    }
  }

  // Moldura horizontal discreta a media pared
  ctx.strokeStyle = 'rgba(247, 243, 237, 0.045)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, deskY - h * 0.14);
  ctx.lineTo(w, deskY - h * 0.14);
  ctx.stroke();

  // Suelo oscuro bajo la mesa
  ctx.fillStyle = '#0e0c0a';
  ctx.fillRect(0, deskY + 28, w, h - deskY);
}

/**
 * Superficie continua de mesa de madera cálida a lo largo de la habitación.
 */
function drawContinuousDesk(ctx: CanvasRenderingContext2D, w: number, h: number, deskY: number): void {
  const depth = Math.max(110, h - deskY);

  // Tapa superior de nogal cálido en perspectiva suave
  const topGrad = ctx.createLinearGradient(0, deskY, 0, deskY + depth);
  topGrad.addColorStop(0, '#3e2b1f');
  topGrad.addColorStop(0.18, '#322218');
  topGrad.addColorStop(0.55, '#211711');
  topGrad.addColorStop(1, '#120e0b');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, deskY, w, depth);

  // Canto superior iluminado suavemente por las lámparas del estudio
  const edgeGrad = ctx.createLinearGradient(0, 0, w, 0);
  edgeGrad.addColorStop(0, 'rgba(245, 158, 11, 0.08)');
  edgeGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.24)');
  edgeGrad.addColorStop(1, 'rgba(245, 158, 11, 0.08)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, deskY, w, 2);

  // Borde frontal de la mesa
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.fillRect(0, deskY + Math.min(72, depth * 0.52), w, 6);
}

/* ============================================================================
   ESTACIÓN 0: ESCRITORIO PRINCIPAL (Monitor PC + Teclado + Ratón + Lámpara)
   ============================================================================ */
function drawStation0MainDesk(
  ctx: CanvasRenderingContext2D,
  cx: number,
  deskY: number,
  u: number,
  progress: number,
): void {
  // Luz cálida de lámpara izquierda y ambiente del monitor
  drawWarmLampGlow(ctx, cx - 320 * u, deskY - 210 * u, 360 * u, 0.18);
  drawWarmLampGlow(ctx, cx, deskY - 180 * u, 420 * u, 0.11, '234, 88, 12');

  // Lámpara arquitectónica izquierda
  ctx.strokeStyle = '#3a322c';
  ctx.lineWidth = 4 * u;
  ctx.beginPath();
  ctx.moveTo(cx - 385 * u, deskY + 8 * u);
  ctx.lineTo(cx - 410 * u, deskY - 125 * u);
  ctx.lineTo(cx - 335 * u, deskY - 225 * u);
  ctx.stroke();

  // Base lámpara
  roundRectPath(ctx, cx - 418 * u, deskY + 2 * u, 66 * u, 12 * u, 5 * u);
  ctx.fillStyle = '#2d2621';
  ctx.fill();

  // Tulipa lámpara
  ctx.fillStyle = '#383029';
  ctx.beginPath();
  ctx.moveTo(cx - 352 * u, deskY - 235 * u);
  ctx.lineTo(cx - 308 * u, deskY - 212 * u);
  ctx.lineTo(cx - 338 * u, deskY - 196 * u);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(245, 158, 11, 0.78)';
  ctx.fillRect(cx - 334 * u, deskY - 206 * u, 20 * u, 3 * u);

  // Alfombrilla de fieltro grafito cálido
  roundRectPath(ctx, cx - 235 * u, deskY + 14 * u, 470 * u, 62 * u, 10 * u);
  ctx.fillStyle = '#241f1c';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 243, 237, 0.07)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Peana metálica de aluminio del monitor (se alinea visualmente bajo el monitor HTML)
  ctx.fillStyle = '#2f2b28';
  ctx.fillRect(cx - 18 * u, deskY - 34 * u, 36 * u, 42 * u);
  roundRectPath(ctx, cx - 86 * u, deskY + 2 * u, 172 * u, 10 * u, 4 * u);
  ctx.fillStyle = '#3c3632';
  ctx.fill();

  // Teclado mecánico minimalista 75%
  const kbX = cx - 155 * u;
  const kbY = deskY + 24 * u;
  const kbW = 248 * u;
  const kbH = 42 * u;
  roundRectPath(ctx, kbX, kbY, kbW, kbH, 7 * u);
  ctx.fillStyle = '#181513';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 243, 237, 0.1)';
  ctx.stroke();

  // Teclas limpias + tecla Esc naranja señal
  const rows = 4;
  const cols = 13;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r === 3 && c >= 4 && c <= 8) continue;
      const kx = kbX + 8 * u + c * 18 * u;
      const ky = kbY + 5 * u + r * 8.8 * u;
      ctx.fillStyle = r === 0 && c === 0 ? '#f59e0b' : 'rgba(247, 243, 237, 0.14)';
      roundRectPath(ctx, kx, ky, 14 * u, 6.2 * u, 1.8 * u);
      ctx.fill();
    }
  }
  // Barra espaciadora
  ctx.fillStyle = 'rgba(247, 243, 237, 0.16)';
  roundRectPath(ctx, kbX + 80 * u, kbY + 31.4 * u, 88 * u, 6.2 * u, 2 * u);
  ctx.fill();

  // Ratón ergonómico inalámbrico
  roundRectPath(ctx, cx + 128 * u, deskY + 28 * u, 32 * u, 44 * u, 14 * u);
  ctx.fillStyle = '#211d1a';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 243, 237, 0.12)';
  ctx.stroke();
  ctx.fillStyle = 'rgba(245, 158, 11, 0.55)';
  ctx.fillRect(cx + 143 * u, deskY + 36 * u, 2.5 * u, 9 * u);

  // Taza de café cálida a la derecha
  roundRectPath(ctx, cx + 280 * u, deskY - 12 * u, 34 * u, 36 * u, 6 * u);
  ctx.fillStyle = '#392c25';
  ctx.fill();
  ctx.strokeStyle = '#4e3c32';
  ctx.lineWidth = 3 * u;
  ctx.beginPath();
  ctx.arc(cx + 314 * u, deskY + 6 * u, 8 * u, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();

  // Vapor sutil
  ctx.strokeStyle = 'rgba(247, 243, 237, 0.14)';
  ctx.lineWidth = 1.5;
  const sway = Math.sin(progress * 24) * 3 * u;
  ctx.beginPath();
  ctx.moveTo(cx + 292 * u, deskY - 20 * u);
  ctx.quadraticCurveTo(cx + 286 * u + sway, deskY - 34 * u, cx + 296 * u, deskY - 48 * u);
  ctx.stroke();
}

/* ============================================================================
   ESTACIÓN 1: BANCO DE TALLER ELECTRÓNICO (iQsense 2.0 · Hardware & PCB)
   ============================================================================ */
function drawStation1Workshop(
  ctx: CanvasRenderingContext2D,
  cx: number,
  deskY: number,
  u: number,
  progress: number,
): void {
  drawWarmLampGlow(ctx, cx, deskY - 210 * u, 420 * u, 0.17);

  // Panel perforado (pegboard) minimalista en la pared trasera
  roundRectPath(ctx, cx - 220 * u, deskY - 315 * u, 440 * u, 165 * u, 10 * u);
  ctx.fillStyle = 'rgba(28, 24, 21, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 243, 237, 0.08)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Puntos discretos del pegboard
  ctx.fillStyle = 'rgba(247, 243, 237, 0.08)';
  for (let gx = -190; gx <= 190; gx += 28) {
    for (let gy = -290; gy <= -175; gy += 28) {
      ctx.beginPath();
      ctx.arc(cx + gx * u, deskY + gy * u, 1.5 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Siluetas limpias de herramientas colgadas (destornilladores + pie de rey + bobinas)
  for (let i = 0; i < 4; i++) {
    const tx = cx - 165 * u + i * 24 * u;
    roundRectPath(ctx, tx, deskY - 282 * u, 9 * u, 28 * u, 4 * u);
    ctx.fillStyle = i === 0 ? 'rgba(245, 158, 11, 0.65)' : 'rgba(194, 184, 172, 0.32)';
    ctx.fill();
    ctx.fillStyle = 'rgba(247, 243, 237, 0.24)';
    ctx.fillRect(tx + 3.5 * u, deskY - 254 * u, 2 * u, 48 * u);
  }
  // Bobinas de estaño / cable
  for (let b = 0; b < 3; b++) {
    const bx = cx + 115 * u + b * 32 * u;
    ctx.beginPath();
    ctx.arc(bx, deskY - 245 * u, 12 * u, 0, Math.PI * 2);
    ctx.strokeStyle = b === 1 ? 'rgba(245, 158, 11, 0.55)' : 'rgba(52, 211, 153, 0.35)';
    ctx.lineWidth = 5 * u;
    ctx.stroke();
  }

  // Tapete antiestático ESD sobre la mesa
  roundRectPath(ctx, cx - 260 * u, deskY + 8 * u, 520 * u, 68 * u, 8 * u);
  ctx.fillStyle = '#182b29';
  ctx.fill();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Osciloscopio digital de banco (izquierda del taller)
  const oscX = cx - 215 * u;
  const oscY = deskY - 108 * u;
  roundRectPath(ctx, oscX, oscY, 172 * u, 112 * u, 9 * u);
  ctx.fillStyle = '#25211e';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 243, 237, 0.12)';
  ctx.stroke();

  // Pantalla del osciloscopio con onda sinusoidal viva ligada al scroll
  roundRectPath(ctx, oscX + 12 * u, oscY + 14 * u, 108 * u, 74 * u, 5 * u);
  ctx.fillStyle = '#0d1514';
  ctx.fill();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.15)';
  ctx.beginPath();
  ctx.moveTo(oscX + 12 * u, oscY + 51 * u);
  ctx.lineTo(oscX + 120 * u, oscY + 51 * u);
  ctx.stroke();

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let px = 0; px <= 104; px += 4) {
    const t = px / 104;
    const wy = Math.sin(t * Math.PI * 4 + progress * 22) * 18 * u;
    const sx = oscX + 14 * u + px * u;
    const sy = oscY + 51 * u + wy;
    if (px === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  // Perillas del osciloscopio
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.arc(oscX + 144 * u, oscY + 26 * u + k * 24 * u, 6.5 * u, 0, Math.PI * 2);
    ctx.fillStyle = '#38322e';
    ctx.fill();
  }

  // Placa PCB / Raspberry Pi 5 sobre el tapete ESD
  roundRectPath(ctx, cx - 18 * u, deskY + 22 * u, 108 * u, 42 * u, 4 * u);
  ctx.fillStyle = '#1b4332';
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // SoC chip + pines dorados
  ctx.fillStyle = '#18181b';
  ctx.fillRect(cx + 22 * u, deskY + 33 * u, 24 * u, 20 * u);
  ctx.fillStyle = '#f59e0b';
  for (let pin = 0; pin < 10; pin++) {
    ctx.fillRect(cx - 10 * u + pin * 9 * u, deskY + 25 * u, 4 * u, 3 * u);
  }

  // Estación de soldadura + multímetro a la derecha
  roundRectPath(ctx, cx + 135 * u, deskY - 64 * u, 88 * u, 70 * u, 8 * u);
  ctx.fillStyle = '#292420';
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.25)';
  ctx.stroke();
  // Display digital 350°C
  roundRectPath(ctx, cx + 147 * u, deskY - 50 * u, 64 * u, 24 * u, 4 * u);
  ctx.fillStyle = '#120e0b';
  ctx.fill();
  ctx.fillStyle = 'rgba(245, 158, 11, 0.85)';
  ctx.font = `600 ${Math.round(11 * u)}px "JetBrains Mono", monospace`;
  ctx.fillText('350°C', cx + 158 * u, deskY - 34 * u);
}

/* ============================================================================
   ESTACIÓN 2: RINCÓN HOMELAB & MINI-RACK (AriaOS & Sistemas)
   ============================================================================ */
function drawStation2HomeLab(
  ctx: CanvasRenderingContext2D,
  cx: number,
  deskY: number,
  u: number,
  progress: number,
): void {
  drawWarmLampGlow(ctx, cx - 40 * u, deskY - 190 * u, 390 * u, 0.14);
  drawWarmLampGlow(ctx, cx + 80 * u, deskY - 130 * u, 280 * u, 0.08, '52, 211, 153');

  // Mini-Rack 12U de aluminio/grafito
  const rkX = cx - 175 * u;
  const rkY = deskY - 260 * u;
  const rkW = 196 * u;
  const rkH = 266 * u;
  roundRectPath(ctx, rkX, rkY, rkW, rkH, 10 * u);
  ctx.fillStyle = '#1d1a18';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 243, 237, 0.13)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 4 módulos internos (Switch + 3 Nodos Linux/Windows Server + SAI)
  for (let i = 0; i < 4; i++) {
    const uy = rkY + 18 * u + i * 58 * u;
    roundRectPath(ctx, rkX + 14 * u, uy, rkW - 28 * u, 46 * u, 5 * u);
    ctx.fillStyle = '#131110';
    ctx.fill();
    ctx.strokeStyle = 'rgba(247, 243, 237, 0.08)';
    ctx.stroke();

    // Rejilla de ventilación
    ctx.fillStyle = 'rgba(247, 243, 237, 0.08)';
    for (let v = 0; v < 8; v++) {
      ctx.fillRect(rkX + 24 * u + v * 10 * u, uy + 14 * u, 5 * u, 18 * u);
    }

    // LEDs discretos parpadeando suavemente según el progreso
    for (let led = 0; led < 3; led++) {
      const pulse = 0.45 + 0.55 * Math.sin(progress * 38 + i * 2.1 + led * 1.4);
      ctx.fillStyle =
        led === 0
          ? `rgba(52, 211, 153, ${pulse.toFixed(2)})`
          : `rgba(245, 158, 11, ${(pulse * 0.85).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(rkX + rkW - 48 * u + led * 12 * u, uy + 23 * u, 2.8 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Pantalla vertical de consola Linux junto al rack
  const monX = cx + 56 * u;
  const monY = deskY - 210 * u;
  roundRectPath(ctx, monX, monY, 132 * u, 168 * u, 8 * u);
  ctx.fillStyle = '#191614';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 243, 237, 0.14)';
  ctx.stroke();

  roundRectPath(ctx, monX + 8 * u, monY + 10 * u, 116 * u, 148 * u, 4 * u);
  ctx.fillStyle = '#0e0d0c';
  ctx.fill();

  // Líneas limpias de telemetría systemd / Rust daemon
  const lineWidths = [0.72, 0.52, 0.86, 0.44, 0.78, 0.62, 0.82];
  lineWidths.forEach((lw, idx) => {
    ctx.fillStyle = idx % 3 === 0 ? 'rgba(245, 158, 11, 0.62)' : 'rgba(194, 184, 172, 0.28)';
    ctx.fillRect(monX + 16 * u, monY + 24 * u + idx * 17 * u, 96 * u * lw, 4 * u);
  });

  // Peana monitor consola
  ctx.fillStyle = '#2d2824';
  ctx.fillRect(monX + 56 * u, monY + 168 * u, 20 * u, 38 * u);
  roundRectPath(ctx, monX + 32 * u, deskY + 2 * u, 68 * u, 8 * u, 3 * u);
  ctx.fill();
}

/* ============================================================================
   ESTACIÓN 3: PUESTO SOC & CIBERSEGURIDAD (HFS-Sentry)
   ============================================================================ */
function drawStation3SecuritySoc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  deskY: number,
  u: number,
  progress: number,
): void {
  drawWarmLampGlow(ctx, cx, deskY - 190 * u, 400 * u, 0.14);

  // Pantalla izquierda: Radar perimetral / Escudo limpio
  const lX = cx - 224 * u;
  const lY = deskY - 196 * u;
  roundRectPath(ctx, lX, lY, 206 * u, 138 * u, 8 * u);
  ctx.fillStyle = '#1b1714';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 243, 237, 0.13)';
  ctx.stroke();

  roundRectPath(ctx, lX + 8 * u, lY + 8 * u, 190 * u, 122 * u, 4 * u);
  ctx.fillStyle = '#100e0d';
  ctx.fill();

  const radX = lX + 103 * u;
  const radY = lY + 69 * u;
  for (let r = 1; r <= 3; r++) {
    ctx.beginPath();
    ctx.arc(radX, radY, r * 16 * u, 0, Math.PI * 2);
    ctx.strokeStyle = r === 3 ? 'rgba(245, 158, 11, 0.42)' : 'rgba(52, 211, 153, 0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  const sweepAngle = progress * Math.PI * 10;
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(radX, radY);
  ctx.lineTo(radX + Math.cos(sweepAngle) * 48 * u, radY + Math.sin(sweepAngle) * 48 * u);
  ctx.stroke();

  // Pantalla derecha: Barras de tráfico & auditoría TLS
  const rX = cx + 12 * u;
  const rY = deskY - 196 * u;
  roundRectPath(ctx, rX, rY, 206 * u, 138 * u, 8 * u);
  ctx.fillStyle = '#1b1714';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 243, 237, 0.13)';
  ctx.stroke();

  roundRectPath(ctx, rX + 8 * u, rY + 8 * u, 190 * u, 122 * u, 4 * u);
  ctx.fillStyle = '#100e0d';
  ctx.fill();

  for (let b = 0; b < 9; b++) {
    const bh = (24 + Math.abs(Math.sin(progress * 18 + b * 0.9)) * 56) * u;
    ctx.fillStyle = b === 4 ? 'rgba(245, 158, 11, 0.72)' : 'rgba(52, 211, 153, 0.34)';
    roundRectPath(ctx, rX + 24 * u + b * 18 * u, rY + 114 * u - bh, 10 * u, bh, 2 * u);
    ctx.fill();
  }

  // Brazos y peanas
  ctx.fillStyle = '#2d2723';
  ctx.fillRect(lX + 96 * u, lY + 138 * u, 14 * u, 60 * u);
  ctx.fillRect(rX + 96 * u, rY + 138 * u, 14 * u, 60 * u);

  // Appliance firewall compacto + llave física de seguridad sobre la mesa
  roundRectPath(ctx, cx - 72 * u, deskY - 14 * u, 144 * u, 26 * u, 5 * u);
  ctx.fillStyle = '#26201c';
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.3)';
  ctx.stroke();
}

/* ============================================================================
   ESTACIÓN 4: PIZARRA DE ARQUITECTURA & ESTACIÓN DEV / IA LOCAL
   ============================================================================ */
function drawStation4DevAi(
  ctx: CanvasRenderingContext2D,
  cx: number,
  deskY: number,
  u: number,
  progress: number,
): void {
  drawWarmLampGlow(ctx, cx, deskY - 220 * u, 420 * u, 0.16);

  // Pizarra de cristal esmerilado en la pared con grafo minimalista de conectores
  const wbX = cx - 210 * u;
  const wbY = deskY - 325 * u;
  const wbW = 420 * u;
  const wbH = 188 * u;
  roundRectPath(ctx, wbX, wbY, wbW, wbH, 10 * u);
  ctx.fillStyle = 'rgba(34, 29, 25, 0.65)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 243, 237, 0.14)';
  ctx.stroke();

  const nodes: Array<[number, number]> = [
    [wbX + 86 * u, wbY + 94 * u],
    [wbX + 210 * u, wbY + 58 * u],
    [wbX + 210 * u, wbY + 132 * u],
    [wbX + 336 * u, wbY + 94 * u],
  ];
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(nodes[0][0], nodes[0][1]);
  ctx.lineTo(nodes[1][0], nodes[1][1]);
  ctx.lineTo(nodes[3][0], nodes[3][1]);
  ctx.moveTo(nodes[0][0], nodes[0][1]);
  ctx.lineTo(nodes[2][0], nodes[2][1]);
  ctx.lineTo(nodes[3][0], nodes[3][1]);
  ctx.stroke();

  nodes.forEach(([nx, ny], i) => {
    ctx.beginPath();
    ctx.arc(nx, ny, (i === 0 || i === 3 ? 11 : 8) * u, 0, Math.PI * 2);
    ctx.fillStyle = i === 1 ? '#f59e0b' : '#26201c';
    ctx.fill();
    ctx.strokeStyle = 'rgba(247, 243, 237, 0.45)';
    ctx.stroke();
  });

  // Portátil minimalista sobre soporte de aluminio
  roundRectPath(ctx, cx - 125 * u, deskY - 102 * u, 162 * u, 96 * u, 7 * u);
  ctx.fillStyle = '#1f1b18';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 243, 237, 0.14)';
  ctx.stroke();
  roundRectPath(ctx, cx - 117 * u, deskY - 94 * u, 146 * u, 80 * u, 4 * u);
  ctx.fillStyle = '#110f0e';
  ctx.fill();
  // Bloques de código limpios
  for (let c = 0; c < 4; c++) {
    ctx.fillStyle = c === 1 ? 'rgba(245, 158, 11, 0.65)' : 'rgba(194, 184, 172, 0.25)';
    ctx.fillRect(cx - 105 * u + (c % 2) * 12 * u, deskY - 80 * u + c * 15 * u, (68 + c * 10) * u, 4 * u);
  }

  // Cubo compacto de IA Local (Ollama / GPU)
  const cubeX = cx + 82 * u;
  const cubeY = deskY - 92 * u;
  roundRectPath(ctx, cubeX, cubeY, 88 * u, 98 * u, 9 * u);
  ctx.fillStyle = '#201c19';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 243, 237, 0.13)';
  ctx.stroke();
  const glowA = 0.55 + 0.35 * Math.sin(progress * 20);
  ctx.fillStyle = `rgba(245, 158, 11, ${glowA.toFixed(2)})`;
  roundRectPath(ctx, cubeX + 20 * u, cubeY + 76 * u, 48 * u, 3.5 * u, 2 * u);
  ctx.fill();
}

/* ============================================================================
   ESTACIÓN 5: RINCÓN DE BIBLIOTECA & NOTAS (Blog & Write-ups)
   ============================================================================ */
function drawStation5Library(ctx: CanvasRenderingContext2D, cx: number, deskY: number, u: number): void {
  drawWarmLampGlow(ctx, cx + 180 * u, deskY - 195 * u, 400 * u, 0.16);

  // Dos baldas flotantes de madera cálida con libros minimalistas
  for (let s = 0; s < 2; s++) {
    const sy = deskY - 285 * u + s * 94 * u;
    roundRectPath(ctx, cx - 220 * u, sy, 440 * u, 10 * u, 3 * u);
    ctx.fillStyle = '#473123';
    ctx.fill();

    const spines = [
      { w: 18, h: 58, c: '#332b26' },
      { w: 14, h: 50, c: '#7c4120' },
      { w: 22, h: 62, c: '#292420' },
      { w: 16, h: 54, c: '#4a3d35' },
      { w: 20, h: 60, c: '#3c312a' },
      { w: 15, h: 48, c: '#9a581c' },
    ];
    let bx = cx - 196 * u + s * 95 * u;
    for (const sp of spines) {
      roundRectPath(ctx, bx, sy - sp.h * u, sp.w * u, sp.h * u, 2 * u);
      ctx.fillStyle = sp.c;
      ctx.fill();
      bx += (sp.w + 4) * u;
    }
  }

  // Planta minimalista de estudio en maceta de cerámica
  roundRectPath(ctx, cx - 220 * u, deskY - 38 * u, 46 * u, 44 * u, 8 * u);
  ctx.fillStyle = '#3d3028';
  ctx.fill();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.32)';
  ctx.lineWidth = 3 * u;
  for (const ang of [-0.6, -0.15, 0.35, 0.75]) {
    ctx.beginPath();
    ctx.moveTo(cx - 197 * u, deskY - 38 * u);
    ctx.quadraticCurveTo(
      cx - 197 * u + Math.sin(ang) * 28 * u,
      deskY - 72 * u,
      cx - 197 * u + Math.sin(ang) * 44 * u,
      deskY - 94 * u,
    );
    ctx.stroke();
  }
}

/* ============================================================================
   ESTACIÓN 6: PARED DE ESTUDIO & CREDENCIALES (Trayectoria)
   ============================================================================ */
function drawStation6CredentialsWall(ctx: CanvasRenderingContext2D, cx: number, deskY: number, u: number): void {
  drawWarmLampGlow(ctx, cx, deskY - 240 * u, 460 * u, 0.14);

  // Tres marcos arquitectónicos muy sutiles en segundo plano (sin competir con el texto)
  for (let i = -1; i <= 1; i++) {
    const fx = cx + i * 165 * u - 54 * u;
    const fy = deskY - 295 * u;
    roundRectPath(ctx, fx, fy, 108 * u, 134 * u, 6 * u);
    ctx.fillStyle = 'rgba(26, 22, 19, 0.55)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(247, 243, 237, 0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

/* ============================================================================
   ESTACIÓN 7: VENTANAL AL ATARDECER & MESA DE REUNIÓN (Contacto)
   ============================================================================ */
function drawStation7SunsetWindow(ctx: CanvasRenderingContext2D, cx: number, deskY: number, u: number): void {
  const winX = cx - 260 * u;
  const winY = deskY - 365 * u;
  const winW = 520 * u;
  const winH = 310 * u;

  // Cielo cálido de atardecer en el ventanal
  roundRectPath(ctx, winX, winY, winW, winH, 8 * u);
  const sky = ctx.createLinearGradient(0, winY, 0, winY + winH);
  sky.addColorStop(0, '#171926');
  sky.addColorStop(0.55, '#3b231d');
  sky.addColorStop(0.84, '#9a4218');
  sky.addColorStop(1, '#d97706');
  ctx.fillStyle = sky;
  ctx.fill();

  // Silueta suave de horizonte montañoso / ciudad al atardecer
  ctx.fillStyle = 'rgba(22, 16, 14, 0.72)';
  ctx.beginPath();
  ctx.moveTo(winX, winY + winH);
  ctx.lineTo(winX, winY + winH * 0.78);
  ctx.quadraticCurveTo(winX + winW * 0.25, winY + winH * 0.66, winX + winW * 0.52, winY + winH * 0.76);
  ctx.quadraticCurveTo(winX + winW * 0.78, winY + winH * 0.84, winX + winW, winY + winH * 0.72);
  ctx.lineTo(winX + winW, winY + winH);
  ctx.closePath();
  ctx.fill();

  // Carpintería minimalista del ventanal
  ctx.strokeStyle = '#211c18';
  ctx.lineWidth = 8 * u;
  roundRectPath(ctx, winX, winY, winW, winH, 8 * u);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, winY);
  ctx.lineTo(cx, winY + winH);
  ctx.stroke();

  // Halo cálido que entra desde el ventanal
  drawWarmLampGlow(ctx, cx, winY + winH * 0.8, 460 * u, 0.16, '245, 158, 11');
}

/**
 * Renderiza el fotograma continuo [0 .. totalFrames - 1] de la habitación panorámica.
 */
export function renderStudioRoomFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frameFloat: number,
  totalFrames: number,
): void {
  const progress = clamp(frameFloat / Math.max(1, totalFrames - 1), 0, 1);
  const cameraStation = progressToCameraStation(progress);

  // Escala y horizonte de mesa adaptativos
  const isCompact = width < 960;
  const deskY = Math.round(height * (isCompact ? 0.79 : 0.78));
  const unitW = Math.max(width * 0.96, 980);
  const u = clamp(Math.min(width / 1280, height / 760), 0.62, 1.32);

  // 1. Pared trasera en parallax 0.68x
  drawStudioWall(ctx, width, height, deskY, cameraStation);

  // 2. Superficie continua de mesa cálida
  drawContinuousDesk(ctx, width, height, deskY);

  // 3. Estaciones visibles (culling limpio para 60 FPS constantes)
  const drawers: Array<(cx: number) => void> = [
    (cx) => drawStation0MainDesk(ctx, cx, deskY, u, progress),
    (cx) => drawStation1Workshop(ctx, cx, deskY, u, progress),
    (cx) => drawStation2HomeLab(ctx, cx, deskY, u, progress),
    (cx) => drawStation3SecuritySoc(ctx, cx, deskY, u, progress),
    (cx) => drawStation4DevAi(ctx, cx, deskY, u, progress),
    (cx) => drawStation5Library(ctx, cx, deskY, u),
    (cx) => drawStation6CredentialsWall(ctx, cx, deskY, u),
    (cx) => drawStation7SunsetWindow(ctx, cx, deskY, u),
  ];

  drawers.forEach((drawFn, idx) => {
    const delta = idx - cameraStation;
    if (Math.abs(delta) > 1.35) return;
    const cx = width * 0.5 + delta * unitW;
    drawFn(cx);
  });

  // 4. Sutil polvo de luz ambiental en primer plano (parallax 1.18x)
  ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
  for (let i = 0; i < 14; i++) {
    const seedX = ((i * 293) % 1000) / 1000;
    const seedY = ((i * 467) % 1000) / 1000;
    const px = ((seedX * 6 - cameraStation * 1.18 + 10) % 1.4 - 0.2) * width;
    const py = (0.14 + seedY * 0.64) * height;
    ctx.beginPath();
    ctx.arc(px, py, (1 + (i % 2)) * u, 0, Math.PI * 2);
    ctx.fill();
  }
}
