import type { StageSequenceConfig } from '../data/stageConfig';
import type { SequenceStageController } from './studio3d/studio3dStage';

const STUDIO_PHOTOS: string[] = [
  './media/studio/room_0_desk.webp',
  './media/studio/room_1_workshop.webp',
  './media/studio/room_2_homelab.webp',
  './media/studio/room_3_soc.webp',
  './media/studio/room_4_dev.webp',
  './media/studio/room_5_library.webp',
  './media/studio/room_6_studio.webp',
  './media/studio/room_7_sunset.webp',
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Mapea el progreso de scroll [0..1] al índice continuo de habitación [0..7]
 * alineado exactamente con los 8 tramos de escena del portfolio.
 */
function progressToStation(progress: number): number {
  const stops: Array<[number, number]> = [
    [0.0, 0.0],
    [0.04, 0.0],
    [0.165, 1.0],
    [0.315, 2.0],
    [0.465, 3.0],
    [0.61, 4.0],
    [0.735, 5.0],
    [0.845, 6.0],
    [0.955, 7.0],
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

/**
 * Motor panorámico de fotografías reales en `<canvas>` (DPR escalado, 60 FPS):
 * - Carga inmediata de la Escena 0 (escritorio real) y precarga en paralelo del resto.
 * - Paneo horizontal continuo hacia la derecha al hacer scroll (efecto cámara recorriendo la habitación).
 * - Cross-dissolve suave con desplazamiento direccional entre cada espacio real.
 * - Parallax sutil con el ratón + repintado eficiente bajo demanda.
 */
export class PhotoStudioStage implements SequenceStageController {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly config: StageSequenceConfig;
  private readonly images: Array<HTMLImageElement | null>;
  private readonly resizeObserver: ResizeObserver;
  private readonly reducedMotion: boolean;
  private readonly onFramePainted?: (frameIndex: number, progress: number) => void;

  private cssWidth = 0;
  private cssHeight = 0;
  private dpr = 1;

  private targetProgress = 0;
  private currentProgress = 0;
  private mouseX = 0;
  private mouseY = 0;
  private smoothMouseX = 0;
  private smoothMouseY = 0;

  private rafId: number | null = null;
  private dirty = true;
  private destroyed = false;

  constructor(
    canvas: HTMLCanvasElement,
    config: StageSequenceConfig,
    callbacks?: {
      onFramePainted?: (frameIndex: number, progress: number) => void;
    },
  ) {
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('No se pudo inicializar el contexto 2D del canvas.');
    }

    this.canvas = canvas;
    this.ctx = context;
    this.config = config;
    this.onFramePainted = callbacks?.onFramePainted;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.images = new Array<HTMLImageElement | null>(STUDIO_PHOTOS.length).fill(null);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.canvas);
    this.resize();

    if (!this.reducedMotion) {
      window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    }

    this.preloadPhotos();
    this.paint();
  }

  public setProgress(progress: number, immediate = false): void {
    this.targetProgress = clamp(progress, 0, 1);
    if (immediate || this.reducedMotion) {
      this.currentProgress = this.targetProgress;
      this.paint();
      return;
    }
    this.requestRender();
  }

  public setFrameImmediate(frameIndex: number): void {
    const p = clamp(frameIndex / Math.max(1, this.config.totalFrames - 1), 0, 1);
    this.setProgress(p, true);
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('pointermove', this.handlePointerMove);
    this.resizeObserver.disconnect();
  }

  private preloadPhotos(): void {
    // Escena 0 con prioridad inmediata; el resto en paralelo
    STUDIO_PHOTOS.forEach((src, idx) => {
      const img = new Image();
      img.decoding = 'async';
      if (idx === 0) {
        (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'high';
      }
      img.onload = () => {
        if (this.destroyed) return;
        this.images[idx] = img;
        this.requestRender();
      };
      img.src = src;
    });
  }

  private readonly handlePointerMove = (e: PointerEvent): void => {
    this.mouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    this.mouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    this.requestRender();
  };

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const isMobile = rect.width < 768;
    const maxDpr = isMobile ? Math.min(this.config.maxDpr, 1.5) : this.config.maxDpr;
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.cssWidth = rect.width;
    this.cssHeight = rect.height;

    const pw = Math.round(this.cssWidth * this.dpr);
    const ph = Math.round(this.cssHeight * this.dpr);
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.paint();
  }

  private requestRender(): void {
    this.dirty = true;
    if (this.rafId === null && !this.destroyed) {
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  private readonly tick = (): void => {
    this.rafId = null;
    if (this.destroyed) return;

    const dp = this.targetProgress - this.currentProgress;
    const dmx = this.mouseX - this.smoothMouseX;
    const dmy = this.mouseY - this.smoothMouseY;

    const settled = Math.abs(dp) < 0.00025 && Math.abs(dmx) < 0.002 && Math.abs(dmy) < 0.002;

    if (settled) {
      this.currentProgress = this.targetProgress;
      this.smoothMouseX = this.mouseX;
      this.smoothMouseY = this.mouseY;
    } else {
      this.currentProgress += dp * this.config.lerpFactor;
      this.smoothMouseX += dmx * 0.07;
      this.smoothMouseY += dmy * 0.07;
    }

    if (this.dirty || !settled) {
      this.paint();
      this.dirty = false;
    }

    if (!settled) {
      this.rafId = requestAnimationFrame(this.tick);
    }
  };

  private paint(): void {
    if (this.cssWidth === 0 || this.cssHeight === 0) return;

    const ctx = this.ctx;
    const w = this.cssWidth;
    const h = this.cssHeight;

    ctx.fillStyle = '#13110f';
    ctx.fillRect(0, 0, w, h);

    const station = progressToStation(this.currentProgress);
    const baseIdx = clamp(Math.floor(station), 0, STUDIO_PHOTOS.length - 1);
    const nextIdx = clamp(baseIdx + 1, 0, STUDIO_PHOTOS.length - 1);
    const frac = station - baseIdx;

    // Cross-dissolve panorámico suave con paneo lateral hacia la derecha
    const blend = smoothstep(0.14, 0.86, frac);
    const panSpan = Math.min(w * 0.1, 130);

    // Zoom-out ligero al salir del escritorio inicial hacia el taller
    const zoomOutHero = smoothstep(0.0, 0.1, this.currentProgress);

    const imgA = this.images[baseIdx];
    const imgB = nextIdx !== baseIdx ? this.images[nextIdx] : null;

    if (imgA) {
      const scaleA = baseIdx === 0 ? 1.16 - zoomOutHero * 0.04 : 1.14 + frac * 0.03;
      const offsetXA = -frac * panSpan - this.smoothMouseX * 16;
      const offsetYA = -this.smoothMouseY * 10;
      this.drawPhotoLayer(imgA, 1 - blend, scaleA, offsetXA, offsetYA);
    }

    if (imgB && blend > 0.005) {
      const scaleB = 1.17 - blend * 0.03;
      const offsetXB = (1 - frac) * panSpan - this.smoothMouseX * 16;
      const offsetYB = -this.smoothMouseY * 10;
      this.drawPhotoLayer(imgB, blend, scaleB, offsetXB, offsetYB);
    }

    // Sutil atmósfera cálida de borde para unificar las 8 escenas con la paleta del estudio
    ctx.save();
    ctx.globalAlpha = 1;
    const warmWash = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.12, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    warmWash.addColorStop(0, 'rgba(245, 158, 11, 0.03)');
    warmWash.addColorStop(0.6, 'rgba(19, 17, 15, 0.18)');
    warmWash.addColorStop(1, 'rgba(19, 17, 15, 0.62)');
    ctx.fillStyle = warmWash;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    const discreteFrame = Math.max(
      0,
      Math.min(this.config.totalFrames - 1, Math.round(this.currentProgress * (this.config.totalFrames - 1))),
    );
    this.onFramePainted?.(discreteFrame, this.currentProgress);
  }

  private drawPhotoLayer(
    img: HTMLImageElement,
    alpha: number,
    zoom: number,
    shiftX: number,
    shiftY: number,
  ): void {
    if (alpha <= 0.004) return;
    const cw = this.cssWidth;
    const ch = this.cssHeight;
    const iw = img.naturalWidth || 1600;
    const ih = img.naturalHeight || 900;

    const coverScale = Math.max(cw / iw, ch / ih) * zoom;
    const dw = iw * coverScale;
    const dh = ih * coverScale;
    const dx = (cw - dw) * 0.5 + shiftX;
    const dy = (ch - dh) * 0.5 + shiftY;

    this.ctx.save();
    this.ctx.globalAlpha = clamp(alpha, 0, 1);
    this.ctx.drawImage(img, dx, dy, dw, dh);
    this.ctx.restore();
  }
}
