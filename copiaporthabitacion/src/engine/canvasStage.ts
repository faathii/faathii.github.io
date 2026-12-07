import type { StageSequenceConfig } from '../data/stageConfig';
import { ProgressiveFrameLoader, type LoaderProgress } from './frameLoader';
import { renderStudioRoomFrame } from './roomRenderer';

export interface ProjectedRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface CameraViewState {
  zoom: number;
  focusX: number; // 0..1 sobre el fotograma del vídeo
  focusY: number; // 0..1 sobre el fotograma del vídeo
}

export interface SequenceStageController {
  setProgress(progress: number, immediate?: boolean): void;
  setFrameFloat(frameFloat: number): void;
  setFrameImmediate(frameIndex: number): void;
  setCameraView(zoom: number, focusX: number, focusY: number): void;
  projectVideoRect(nx: number, ny: number, nw: number, nh: number): ProjectedRect | null;
  destroy(): void;
}

/**
 * Controlador de `<canvas>` con:
 * - Escalado DPR (`Math.min(devicePixelRatio, maxDpr)`)
 * - Precarga progresiva (frame 0 -> keyframes -> cola en fondo) con prioridad para los 8 stop-frames
 * - Zoom real de cámara con punto focal `(focusX, focusY)` y proyección matemática exacta
 *   para encajar contenido HTML (como la pantalla del monitor PC) al píxel sobre el vídeo.
 */
export class CanvasSequenceStage implements SequenceStageController {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly config: StageSequenceConfig;
  private readonly loader: ProgressiveFrameLoader;
  private readonly resizeObserver: ResizeObserver;

  private cssWidth = 0;
  private cssHeight = 0;
  private dpr = 1;

  private currentFrame = 0;
  private camZoom = 1;
  private camFocusX = 0.5;
  private camFocusY = 0.5;

  private rafId: number | null = null;
  private dirty = true;
  private destroyed = false;

  private readonly onFramePainted?: (frameIndex: number, progress: number) => void;
  private readonly onViewChanged?: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    config: StageSequenceConfig,
    callbacks?: {
      onLoaderProgress?: (progress: LoaderProgress) => void;
      onFramePainted?: (frameIndex: number, progress: number) => void;
      onViewChanged?: () => void;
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
    this.onViewChanged = callbacks?.onViewChanged;

    this.loader = new ProgressiveFrameLoader(config, {
      onProgress: callbacks?.onLoaderProgress,
      onFrameReady: () => {
        this.requestPaint();
      },
    });

    this.resizeObserver = new ResizeObserver(() => {
      this.resize();
    });
    this.resizeObserver.observe(this.canvas);

    this.resize();
    this.loader.start();
    this.paint();
  }

  public setProgress(progress: number, _immediate = false): void {
    const clamped = Math.max(0, Math.min(1, progress));
    this.currentFrame = clamped * (this.config.totalFrames - 1);
    this.requestPaint();
  }

  /**
   * Fija directamente el fotograma actual (usado por GSAP en las transiciones automáticas
   * para avanzar de un stop-frame nítido al siguiente sin lag adicional).
   */
  public setFrameFloat(frameFloat: number): void {
    this.currentFrame = Math.max(0, Math.min(this.config.totalFrames - 1, frameFloat));
    this.requestPaint();
  }

  public setFrameImmediate(frameIndex: number): void {
    this.currentFrame = Math.max(0, Math.min(this.config.totalFrames - 1, frameIndex));
    this.paint();
  }

  /**
   * Ajusta el zoom de cámara y el punto de enfoque `(focusX, focusY)` [0..1] sobre el vídeo.
   */
  public setCameraView(zoom: number, focusX: number, focusY: number): void {
    const z = Math.max(1, Math.min(2.6, zoom));
    const fx = Math.max(0.05, Math.min(0.95, focusX));
    const fy = Math.max(0.05, Math.min(0.95, focusY));

    if (
      Math.abs(z - this.camZoom) < 0.0002 &&
      Math.abs(fx - this.camFocusX) < 0.0002 &&
      Math.abs(fy - this.camFocusY) < 0.0002
    ) {
      return;
    }

    this.camZoom = z;
    this.camFocusX = fx;
    this.camFocusY = fy;
    this.requestPaint();
  }

  /**
   * Proyecta un rectángulo normalizado `(nx, ny, nw, nh)` del fotograma 16:9 (1280x720)
   * a coordenadas exactas CSS en pantalla, respetando `cover` y el `zoom/focus` actual.
   */
  public projectVideoRect(nx: number, ny: number, nw: number, nh: number): ProjectedRect | null {
    if (this.cssWidth === 0 || this.cssHeight === 0) return null;
    const geom = this.computeDrawGeometry(1280, 720);
    return {
      left: geom.dx + nx * geom.dw,
      top: geom.dy + ny * geom.dh,
      width: nw * geom.dw,
      height: nh * geom.dh,
    };
  }

  public isUsingProcedural(): boolean {
    return this.config.mode === 'procedural' || this.loader.isUsingFallback();
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver.disconnect();
    this.loader.destroy();
  }

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const isMobile = rect.width < 768;
    const maxDpr = isMobile ? Math.min(this.config.maxDpr, 1.5) : this.config.maxDpr;
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.cssWidth = rect.width;
    this.cssHeight = rect.height;

    const pixelW = Math.round(this.cssWidth * this.dpr);
    const pixelH = Math.round(this.cssHeight * this.dpr);

    if (this.canvas.width !== pixelW || this.canvas.height !== pixelH) {
      this.canvas.width = pixelW;
      this.canvas.height = pixelH;
    }

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.paint();
  }

  private requestPaint(): void {
    this.dirty = true;
    if (this.rafId === null && !this.destroyed) {
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  private readonly tick = (): void => {
    this.rafId = null;
    if (this.destroyed || !this.dirty) return;
    this.dirty = false;
    this.paint();
  };

  /**
   * Calcula la geometría exacta `(dx, dy, dw, dh)` para dibujar el vídeo en modo `cover`
   * aplicando el zoom de cámara alrededor del punto focal `(camFocusX, camFocusY)` sin
   * dejar jamás bandas negras en los bordes.
   */
  private computeDrawGeometry(iw: number, ih: number): { dx: number; dy: number; dw: number; dh: number } {
    const cw = this.cssWidth;
    const ch = this.cssHeight;

    const baseScale =
      this.config.objectFit === 'contain' ? Math.min(cw / iw, ch / ih) : Math.max(cw / iw, ch / ih);

    const dw = iw * baseScale * this.camZoom;
    const dh = ih * baseScale * this.camZoom;

    // Al hacer zoom > 1, interpolamos suavemente el centrado hacia el punto focal (focusX, focusY)
    const focusBlend = Math.min(1, (this.camZoom - 1) / 0.25);
    const targetCx = 0.5 + (this.camFocusX - 0.5) * focusBlend;
    const targetCy = 0.5 + (this.camFocusY - 0.5) * focusBlend;

    let dx = cw * 0.5 - targetCx * dw;
    let dy = ch * 0.5 - targetCy * dh;

    // Clamping limpio para no exponer bordes vacíos nunca
    const minDx = cw - dw;
    const minDy = ch - dh;
    dx = Math.max(minDx, Math.min(0, dx));
    dy = Math.max(minDy, Math.min(0, dy));

    return { dx, dy, dw, dh };
  }

  private paint(): void {
    if (this.cssWidth === 0 || this.cssHeight === 0) return;

    const total = this.config.totalFrames;
    const discreteFrame = Math.max(0, Math.min(total - 1, Math.round(this.currentFrame)));
    const progress = this.currentFrame / Math.max(1, total - 1);

    if (!this.isUsingProcedural()) {
      const img = this.loader.getBestFrame(discreteFrame);
      if (img) {
        this.drawImageFitted(img);
        this.onFramePainted?.(discreteFrame, progress);
        this.onViewChanged?.();
        return;
      }
    }

    renderStudioRoomFrame(this.ctx, this.cssWidth, this.cssHeight, this.currentFrame, total);
    this.onFramePainted?.(discreteFrame, progress);
    this.onViewChanged?.();
  }

  private drawImageFitted(img: HTMLImageElement): void {
    const cw = this.cssWidth;
    const ch = this.cssHeight;
    const iw = img.naturalWidth || 1280;
    const ih = img.naturalHeight || 720;

    const { dx, dy, dw, dh } = this.computeDrawGeometry(iw, ih);

    this.ctx.fillStyle = '#13110f';
    this.ctx.fillRect(0, 0, cw, ch);
    this.ctx.drawImage(img, dx, dy, dw, dh);
  }
}
