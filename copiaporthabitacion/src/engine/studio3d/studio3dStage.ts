import * as THREE from 'three';
import type { StageSequenceConfig } from '../../data/stageConfig';
import {
  buildStudio3DScene,
  STATION_STEP_RAD,
  STUDIO_RADIUS,
  type StudioSceneHandles,
} from './roomBuilder';

export interface SequenceStageController {
  setProgress(progress: number, immediate?: boolean): void;
  setFrameImmediate(frameIndex: number): void;
  destroy(): void;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Mapea el progreso de scroll [0..1] a la estación continua [0..7] del arco 3D.
 */
function progressToStation(progress: number): number {
  const stops: Array<[number, number]> = [
    [0.0, 0.0],
    [0.045, 0.0],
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
 * Controlador WebGL Three.js PBR para el estudio 3D panorámico.
 * - Cámara 3D real rotando en arco hacia la derecha por los 8 espacios
 * - Zoom-out inicial suave desde el escritorio/monitor hacia el taller
 * - Micro-parallax sutil con el ratón + pantallas vivas (osciloscopio, radar, LEDs)
 * - Respeta prefers-reduced-motion y pausa cuando la pestaña no está visible
 */
export class Studio3DStage implements SequenceStageController {
  private readonly canvas: HTMLCanvasElement;
  private readonly config: StageSequenceConfig;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly handles: StudioSceneHandles;
  private readonly resizeObserver: ResizeObserver;
  private readonly reducedMotion: boolean;
  private readonly onFramePainted?: (frameIndex: number, progress: number) => void;

  private targetProgress = 0;
  private currentProgress = 0;
  private mouseNormX = 0;
  private mouseNormY = 0;
  private smoothMouseX = 0;
  private smoothMouseY = 0;

  private rafId: number | null = null;
  private lastDisplayUpdateMs = 0;
  private startTimeMs = performance.now();
  private destroyed = false;

  constructor(
    canvas: HTMLCanvasElement,
    config: StageSequenceConfig,
    callbacks?: {
      onFramePainted?: (frameIndex: number, progress: number) => void;
    },
  ) {
    this.canvas = canvas;
    this.config = config;
    this.onFramePainted = callbacks?.onFramePainted;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.1, 40);
    this.handles = buildStudio3DScene();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.canvas);
    this.resize();

    if (!this.reducedMotion) {
      window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
      this.startLoop();
    } else {
      this.renderOnce(0);
    }
  }

  public setProgress(progress: number, immediate = false): void {
    this.targetProgress = clamp(progress, 0, 1);
    if (immediate || this.reducedMotion) {
      this.currentProgress = this.targetProgress;
      this.renderOnce(0);
    }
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
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.resizeObserver.disconnect();
    this.handles.dispose();
    this.renderer.dispose();
  }

  private readonly handlePointerMove = (e: PointerEvent): void => {
    this.mouseNormX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    this.mouseNormY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  };

  private readonly handleVisibilityChange = (): void => {
    if (document.hidden) {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    } else if (!this.destroyed && !this.reducedMotion && this.rafId === null) {
      this.startLoop();
    }
  };

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const isMobile = rect.width < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : this.config.maxDpr);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(rect.width, rect.height, false);
    this.camera.aspect = rect.width / rect.height;
    this.camera.fov = isMobile ? 58 : 47;
    this.camera.updateProjectionMatrix();

    if (this.reducedMotion) {
      this.renderOnce(0);
    }
  }

  private startLoop(): void {
    if (this.rafId !== null || this.destroyed) return;
    this.rafId = requestAnimationFrame(this.tick);
  }

  private readonly tick = (nowMs: number): void => {
    if (this.destroyed) return;
    this.rafId = requestAnimationFrame(this.tick);

    // Interpolación suave de progreso y parallax de ratón
    this.currentProgress += (this.targetProgress - this.currentProgress) * this.config.lerpFactor;
    this.smoothMouseX += (this.mouseNormX - this.smoothMouseX) * 0.05;
    this.smoothMouseY += (this.mouseNormY - this.smoothMouseY) * 0.05;

    const elapsedSec = (nowMs - this.startTimeMs) * 0.001;

    // Actualizar pantallas animadas a ~20 Hz para fluidez total con mínimo consumo
    if (nowMs - this.lastDisplayUpdateMs >= 50) {
      this.lastDisplayUpdateMs = nowMs;
      this.handles.liveDisplays.update(elapsedSec);
    }

    // Pulso orgánico en LEDs del rack HomeLab
    this.handles.rackLeds.forEach((mat, i) => {
      mat.emissiveIntensity = 0.8 + 0.9 * Math.sin(elapsedSec * 2.4 + i * 1.15);
    });

    // Flotación muy suave de motas cálidas de ambiente
    this.handles.dustPoints.rotation.y = elapsedSec * 0.014;

    this.renderOnce(elapsedSec);
  };

  private renderOnce(elapsedSec: number): void {
    const station = progressToStation(this.currentProgress);
    const theta = station * STATION_STEP_RAD;

    // Zoom-out 3D real al salir del monitor inicial hacia el resto de la habitación
    const zoomOutT = smoothstep(0.015, 0.11, this.currentProgress);
    const camR = 5.55 - zoomOutT * 0.95; // 5.55 -> 4.60 (más lejos de la pared = zoom-out)
    const camY = 1.46 + zoomOutT * 0.12 - this.smoothMouseY * 0.04;

    // Posición de cámara en órbita interior + giro sutil con el ratón
    const camAngle = theta + this.smoothMouseX * 0.025;
    this.camera.position.set(Math.sin(camAngle) * camR, camY, -Math.cos(camAngle) * camR);

    // Punto al que mira la cámara (centrado sobre la mesa y equipo del rincón actual)
    const lookR = STUDIO_RADIUS - 0.1;
    const lookY = 1.24 + Math.sin(elapsedSec * 0.6) * 0.008;
    const lookAngle = theta - this.smoothMouseX * 0.015;
    this.camera.lookAt(Math.sin(lookAngle) * lookR, lookY, -Math.cos(lookAngle) * lookR);

    this.renderer.render(this.handles.scene, this.camera);

    const discreteFrame = Math.max(
      0,
      Math.min(this.config.totalFrames - 1, Math.round(this.currentProgress * (this.config.totalFrames - 1))),
    );
    this.onFramePainted?.(discreteFrame, this.currentProgress);
  }
}
