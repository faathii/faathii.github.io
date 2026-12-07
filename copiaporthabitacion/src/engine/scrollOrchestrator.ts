import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

import type { Locale, StageChapter, StagePanelScene } from '../data/stageChapters';
import { MONITOR_NORM_RECT, ROOM_ZONE_LABELS, SCENE_CAMERA_PRESETS } from '../data/stageChapters';
import type { SequenceStageController } from './canvasStage';

gsap.registerPlugin(ScrollTrigger);

export interface StageCalloutBinding {
  card: HTMLElement;
  scrollWindow: HTMLElement;
  scrollInner: HTMLElement;
  scrollRailFill: HTMLElement;
}

export interface StageMediaBinding {
  card: HTMLElement;
  slides: HTMLElement[];
  captionEl: HTMLElement;
  dots: HTMLElement[];
}

export interface OrchestratorElements {
  section: HTMLElement;
  viewport: HTMLElement;
  intro: HTMLElement;
  monitorPortal: HTMLElement;
  monitorVirtual: HTMLElement;
  deskScrollHint: HTMLElement;
  calloutNodes: Map<string, StageCalloutBinding>;
  mediaNodes: Map<string, StageMediaBinding>;
  panelNodes: Map<string, HTMLElement>;
  waypointButtons: Map<string, HTMLButtonElement>;
  hudFill: HTMLElement;
  hudPercent: HTMLElement;
  hudFrame: HTMLElement;
}

type SceneId = 'intro' | string;

const VIRTUAL_MONITOR_W = 1120;
const VIRTUAL_MONITOR_H = 492;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Orquestador cinematográfico con parada automática en fotogramas nítidos:
 * - El vídeo SIEMPRE descansa sobre un `stopFrame` nítido mientras lees/scrolleas una capa.
 * - En la Portada (`intro`), tu carta y retrato viven dentro del cristal real del monitor PC
 *   y hacen ZOOM-IN conjunto con la cámara al empezar a hacer scroll.
 * - Al cruzar de una escena a otra, GSAP ejecuta automáticamente:
 *     1) ZOOM-OUT suave (ocultando el contenido saliente)
 *     2) GIRO AUTOMÁTICO DEL VÍDEO hasta frenar en el `stopFrame` nítido del siguiente rincón
 *     3) LLEGADA + ENFOQUE ZOOM-IN progresivo mientras recorres la información de esa capa.
 */
export class StageScrollOrchestrator {
  private readonly chapters: StageChapter[];
  private readonly panels: StagePanelScene[];
  private readonly stage: SequenceStageController;
  private readonly els: OrchestratorElements;
  private readonly totalFrames: number;
  private readonly reducedMotion: boolean;

  private lenis: Lenis | null = null;
  private trigger: ScrollTrigger | null = null;
  private tickerCallback: ((time: number) => void) | null = null;
  private lastProgress = 0;
  private locale: Locale = 'es';

  private activeScene: SceneId | null = null;
  private activePhotoIndex = new Map<string, number>();

  // Estado animado de cámara controlado por GSAP
  private readonly cam = {
    frame: 0,
    zoom: 1,
    focusX: MONITOR_NORM_RECT.cx,
    focusY: MONITOR_NORM_RECT.cy,
  };
  private cameraTl: gsap.core.Timeline | null = null;
  private isTransitioning = false;

  constructor(
    chapters: StageChapter[],
    panels: StagePanelScene[],
    stage: SequenceStageController,
    elements: OrchestratorElements,
    totalFrames: number,
  ) {
    this.chapters = chapters;
    this.panels = panels;
    this.stage = stage;
    this.els = elements;
    this.totalFrames = totalFrames;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.bindWaypoints();

    if (this.reducedMotion) {
      this.setupReducedMotionMode();
    } else {
      this.setupInteractiveScrollMode();
    }
  }

  public syncFrameTelemetry(frameIndex: number, progress: number): void {
    const pct = Math.round(clamp(progress, 0, 1) * 100);
    const frameStr = String(frameIndex + 1).padStart(3, '0');

    this.els.hudPercent.textContent = `${String(pct).padStart(2, '0')}%`;
    this.els.hudFrame.textContent = `F${frameStr} · ${this.totalFrames}`;
  }

  /**
   * Mantiene el contenido de la portada pegado al píxel dentro del cristal real
   * del monitor PC del vídeo ante cualquier zoom o redimensionamiento.
   */
  public syncMonitorOverlay(): void {
    if (this.reducedMotion || this.isCompactViewport()) return;

    const rect = this.stage.projectVideoRect(
      MONITOR_NORM_RECT.x,
      MONITOR_NORM_RECT.y,
      MONITOR_NORM_RECT.w,
      MONITOR_NORM_RECT.h,
    );
    if (!rect) return;

    const portal = this.els.monitorPortal;
    portal.style.left = `${rect.left.toFixed(2)}px`;
    portal.style.top = `${rect.top.toFixed(2)}px`;
    portal.style.width = `${rect.width.toFixed(2)}px`;
    portal.style.height = `${rect.height.toFixed(2)}px`;

    const scaleX = rect.width / VIRTUAL_MONITOR_W;
    const scaleY = rect.height / VIRTUAL_MONITOR_H;
    this.els.monitorVirtual.style.transform = `scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`;
  }

  public scrollToScene(sceneId: SceneId): void {
    if (this.reducedMotion) {
      const targetEl =
        sceneId === 'intro'
          ? this.els.intro
          : this.els.panelNodes.get(sceneId) ?? this.els.calloutNodes.get(sceneId)?.card;
      targetEl?.scrollIntoView({ behavior: 'auto' });
      return;
    }

    if (sceneId === 'intro') {
      this.scrollToProgress(0);
      return;
    }

    const chapter = this.chapters.find((c) => c.id === sceneId);
    if (chapter) {
      this.scrollToProgress(chapter.focusProgress);
      return;
    }

    const panel = this.panels.find((p) => p.id === sceneId);
    if (panel) {
      this.scrollToProgress(panel.focusProgress);
    }
  }

  public pauseSmoothScroll(paused: boolean): void {
    if (!this.lenis) return;
    if (paused) this.lenis.stop();
    else this.lenis.start();
  }

  public setLocale(locale: Locale): void {
    this.locale = locale;
    for (const chapter of this.chapters) {
      const media = this.els.mediaNodes.get(chapter.id);
      if (!media || chapter.photos.length === 0) continue;
      const idx = this.activePhotoIndex.get(chapter.id) ?? 0;
      const safeIdx = Math.min(idx, chapter.photos.length - 1);
      media.captionEl.textContent = chapter.photos[safeIdx].caption[this.locale];
    }
    this.updateRoomZonePill(this.activeScene ?? 'intro');
  }

  public destroy(): void {
    this.cameraTl?.kill();
    this.trigger?.kill();
    this.trigger = null;

    if (this.tickerCallback) {
      gsap.ticker.remove(this.tickerCallback);
      this.tickerCallback = null;
    }

    this.lenis?.destroy();
    this.lenis = null;
  }

  private bindWaypoints(): void {
    this.chapters.forEach((chapter) => {
      const btn = this.els.waypointButtons.get(chapter.id);
      if (!btn) return;
      btn.addEventListener('click', () => {
        if (this.reducedMotion) {
          this.stage.setFrameImmediate(chapter.keyFrame);
          this.setActiveWaypoint(chapter.id);
          return;
        }
        this.scrollToProgress(chapter.focusProgress);
      });
    });

    this.panels.forEach((panel) => {
      const btn = this.els.waypointButtons.get(panel.id);
      if (!btn) return;
      btn.addEventListener('click', () => {
        if (this.reducedMotion) {
          this.stage.setFrameImmediate(panel.keyFrame);
          this.setActiveWaypoint(panel.id);
          this.els.panelNodes.get(panel.id)?.scrollIntoView({ behavior: 'auto' });
          return;
        }
        this.scrollToProgress(panel.focusProgress);
      });
    });
  }

  private setupReducedMotionMode(): void {
    const initial = this.chapters[0];
    if (initial) {
      this.stage.setFrameImmediate(initial.keyFrame);
      this.setActiveWaypoint(initial.id);
    }
  }

  private setupInteractiveScrollMode(): void {
    this.initLayerTransforms();

    this.lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
      wheelMultiplier: 0.85,
      touchMultiplier: 1.05,
    });

    this.lenis.on('scroll', () => {
      ScrollTrigger.update();
    });

    this.tickerCallback = (time: number) => {
      this.lenis?.raf(time * 1000);
    };
    gsap.ticker.add(this.tickerCallback);
    gsap.ticker.lagSmoothing(0);

    this.trigger = ScrollTrigger.create({
      trigger: this.els.section,
      start: 'top top',
      end: () => {
        const isCompact = this.isCompactViewport();
        const multiplier = isCompact ? 9.8 : 13.2;
        return `+=${Math.round(window.innerHeight * multiplier)}`;
      },
      pin: this.els.viewport,
      scrub: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        this.handleScrollUpdate(self.progress);
      },
      onRefresh: (self) => {
        this.syncVerticalCentering();
        this.syncMonitorOverlay();
        this.handleScrollUpdate(self.progress, true);
      },
    });

    this.applyCameraToStage();
    this.handleScrollUpdate(0, true);
  }

  private isCompactViewport(): boolean {
    return window.matchMedia('(max-width: 960px)').matches;
  }

  private initLayerTransforms(): void {
    const yPct = this.isCompactViewport() ? 0 : -50;

    gsap.set(this.els.intro, { autoAlpha: 1 });
    gsap.set(this.els.monitorPortal, { autoAlpha: 1 });

    for (const chapter of this.chapters) {
      const binding = this.els.calloutNodes.get(chapter.id);
      if (binding) {
        gsap.set(binding.card, { autoAlpha: 0, yPercent: yPct, x: 40, filter: 'blur(4px)' });
        gsap.set(binding.scrollInner, { y: 0 });
      }
      const media = this.els.mediaNodes.get(chapter.id);
      if (media) {
        gsap.set(media.card, { autoAlpha: 0, yPercent: yPct, x: 48, scale: 0.96, filter: 'blur(4px)' });
        media.slides.forEach((slide, idx) => {
          gsap.set(slide, {
            opacity: idx === 0 ? 1 : 0,
            scale: 1,
            clipPath: 'inset(0% 0% 0% 0%)',
          });
        });
      }
      this.activePhotoIndex.set(chapter.id, 0);
    }

    for (const panel of this.panels) {
      const panelEl = this.els.panelNodes.get(panel.id);
      if (panelEl) {
        gsap.set(panelEl, { autoAlpha: 0, x: 48, filter: 'blur(5px)' });
      }
    }
  }

  private syncVerticalCentering(): void {
    const yPct = this.isCompactViewport() ? 0 : -50;
    for (const chapter of this.chapters) {
      const binding = this.els.calloutNodes.get(chapter.id);
      if (binding) gsap.set(binding.card, { yPercent: yPct });
      const media = this.els.mediaNodes.get(chapter.id);
      if (media) gsap.set(media.card, { yPercent: yPct });
    }
  }

  private scrollToProgress(progress: number): void {
    if (!this.trigger) return;
    const clamped = clamp(progress, 0, 1);
    const targetY = this.trigger.start + (this.trigger.end - this.trigger.start) * clamped;

    if (this.lenis) {
      this.lenis.scrollTo(targetY, { duration: 1.05 });
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  }

  private applyCameraToStage(): void {
    this.stage.setCameraView(this.cam.zoom, this.cam.focusX, this.cam.focusY);
    this.stage.setFrameFloat(this.cam.frame);
    this.syncMonitorOverlay();
  }

  private resolveScene(progress: number): {
    sceneId: SceneId;
    chapter: StageChapter | null;
    photoIndex: number;
    localT: number;
  } {
    const firstStart = this.chapters[0]?.window.enterStart ?? 0.16;
    if (progress < firstStart) {
      const localT = clamp(progress / Math.max(0.001, firstStart), 0, 1);
      return { sceneId: 'intro', chapter: null, photoIndex: 0, localT };
    }

    for (const ch of this.chapters) {
      if (progress >= ch.window.enterStart && progress < ch.window.exitEnd) {
        const span = Math.max(0.001, ch.window.exitEnd - ch.window.enterStart);
        const localT = clamp((progress - ch.window.enterStart) / span, 0, 1);
        const photoIndex = ch.photos.length > 1 && localT >= 0.48 ? 1 : 0;
        return { sceneId: ch.id, chapter: ch, photoIndex, localT };
      }
    }

    for (let i = 0; i < this.panels.length; i++) {
      const p = this.panels[i];
      const isLast = i === this.panels.length - 1;
      if (progress >= p.start && (progress < p.end || isLast)) {
        const span = Math.max(0.001, p.end - p.start);
        const localT = clamp((progress - p.start) / span, 0, 1);
        return { sceneId: p.id, chapter: null, photoIndex: 0, localT };
      }
    }

    const lastPanel = this.panels[this.panels.length - 1];
    return { sceneId: lastPanel.id, chapter: null, photoIndex: 0, localT: 1 };
  }

  /**
   * Calcula el zoom de enfoque suave dentro de la escena activa (sin mover jamás el stop-frame).
   */
  private computeSceneFocusZoom(sceneId: SceneId, localT: number): number {
    const preset = SCENE_CAMERA_PRESETS[sceneId];
    if (!preset) return 1;

    if (sceneId === 'intro') {
      // En escritorio: empieza en 1.00 viendo mesa+monitor y hace zoom-in suave hasta llenar la pantalla
      const zT = easeOutCubic(clamp(localT / 0.56, 0, 1));
      const maxMonitorZoom = this.isCompactViewport() ? 1.12 : preset.maxZoom;
      return 1 + zT * (maxMonitorZoom - 1);
    }

    // Resto de capas: zoom de enfoque progresivo suave al empezar a recorrer la información
    const zT = easeOutCubic(clamp(localT / 0.42, 0, 1));
    return 1 + zT * (preset.maxZoom - 1);
  }

  private handleScrollUpdate(progress: number, immediate = false): void {
    const nextProgress = clamp(progress, 0, 1);
    const direction: 1 | -1 = nextProgress >= this.lastProgress ? 1 : -1;
    this.lastProgress = nextProgress;

    // Barra global HUD ligada al progreso del recorrido
    const isCompact = this.isCompactViewport();
    this.els.hudFill.style.transform = isCompact
      ? `scaleX(${nextProgress.toFixed(4)})`
      : `scaleY(${nextProgress.toFixed(4)})`;

    const { sceneId, chapter, photoIndex, localT } = this.resolveScene(nextProgress);

    // Ocultar pista inferior de escritorio en cuanto hacemos zoom hacia el monitor
    this.els.deskScrollHint.style.opacity = sceneId === 'intro' && localT < 0.14 ? '1' : '0';

    if (sceneId !== this.activeScene) {
      const prevScene = this.activeScene;
      this.activeScene = sceneId;
      this.setActiveWaypoint(sceneId === 'intro' ? null : sceneId);
      this.syncHeaderNavHighlight(sceneId);
      this.updateRoomZonePill(sceneId);

      this.runAutomaticRoomTransition(prevScene, sceneId, direction, localT, immediate);

      if (chapter) {
        this.transitionChapterPhoto(chapter, photoIndex, true);
        this.syncChapterTextScroll(chapter, localT, true);
      }
      return;
    }

    // Misma escena: el fotograma de vídeo permanece 100 % congelado en su stopFrame nítido,
    // mientras el scroll controla suavemente el zoom de enfoque + texto interno + foto 1/2.
    if (!this.isTransitioning) {
      const targetZoom = this.computeSceneFocusZoom(sceneId, localT);
      const preset = SCENE_CAMERA_PRESETS[sceneId];
      if (immediate) {
        this.cam.zoom = targetZoom;
        if (preset) {
          this.cam.frame = preset.stopFrame;
          this.cam.focusX = preset.focusX;
          this.cam.focusY = preset.focusY;
        }
        this.applyCameraToStage();
      } else {
        gsap.to(this.cam, {
          zoom: targetZoom,
          duration: 0.34,
          ease: 'power2.out',
          overwrite: 'auto',
          onUpdate: () => this.applyCameraToStage(),
        });
      }
    }

    if (chapter) {
      this.syncChapterTextScroll(chapter, localT, immediate);
      const currentPhoto = this.activePhotoIndex.get(chapter.id) ?? 0;
      if (photoIndex !== currentPhoto) {
        this.transitionChapterPhoto(chapter, photoIndex, immediate);
      }
    }
  }

  /**
   * Coreografía automática en 3 tiempos al cambiar de zona:
   *   1) Zoom-Out suave + salida de la información anterior
   *   2) Giro automático del vídeo hasta frenarse exactamente en el stop-frame nítido destino
   *   3) Entrada limpia de la nueva capa + enfoque Zoom-In suave
   */
  private runAutomaticRoomTransition(
    fromScene: SceneId | null,
    toScene: SceneId,
    direction: 1 | -1,
    initialLocalT: number,
    immediate: boolean,
  ): void {
    const preset = SCENE_CAMERA_PRESETS[toScene] ?? SCENE_CAMERA_PRESETS.intro;

    this.cameraTl?.kill();
    gsap.killTweensOf(this.cam);

    if (immediate || !fromScene) {
      this.isTransitioning = false;
      this.cam.frame = preset.stopFrame;
      this.cam.focusX = preset.focusX;
      this.cam.focusY = preset.focusY;
      this.cam.zoom = this.computeSceneFocusZoom(toScene, initialLocalT);
      this.applyCameraToStage();

      this.hideAllScenesExcept(toScene, direction, true);
      this.showSceneContent(toScene, direction, true);
      return;
    }

    this.isTransitioning = true;

    const frameDelta = Math.abs(preset.stopFrame - this.cam.frame);
    const panDuration = clamp(frameDelta / 78, 0.45, 1.05);
    const needsZoomOut = this.cam.zoom > 1.03;
    const zoomOutDur = needsZoomOut ? (fromScene === 'intro' ? 0.34 : 0.24) : 0.04;

    // Ocultar INMEDIATAMENTE cualquier escena distinta de toScene (incluyendo siempre el monitor si salimos de intro)
    // Así nunca puede quedarse pegado aunque el usuario salte rápido con un botón de navegación.
    this.hideAllScenesExcept(toScene, direction, false);

    const tl = gsap.timeline({
      onComplete: () => {
        this.isTransitioning = false;
        const { sceneId: curScene, localT: curLocalT } = this.resolveScene(this.lastProgress);
        if (curScene === toScene) {
          const focusZoom = this.computeSceneFocusZoom(toScene, curLocalT);
          gsap.to(this.cam, {
            zoom: focusZoom,
            duration: 0.48,
            ease: 'power2.out',
            overwrite: 'auto',
            onUpdate: () => this.applyCameraToStage(),
          });
        }
      },
    });

    // Tiempo 1: Zoom-Out de cámara
    tl.to(this.cam, {
      zoom: 1,
      duration: zoomOutDur,
      ease: 'power2.inOut',
      onUpdate: () => this.applyCameraToStage(),
    });

    // Tiempo 2: Giro automático del vídeo hasta el stop-frame nítido del siguiente rincón
    tl.to(this.cam, {
      frame: preset.stopFrame,
      focusX: preset.focusX,
      focusY: preset.focusY,
      duration: panDuration,
      ease: 'power2.inOut',
      onUpdate: () => this.applyCameraToStage(),
    });

    // Tiempo 3: Llegada al stop-frame nítido -> aparece la información de la nueva zona
    tl.add(() => {
      if (this.activeScene === toScene) {
        this.showSceneContent(toScene, direction, false);
      }
    }, `-=${Math.min(0.14, panDuration * 0.22)}`);

    this.cameraTl = tl;
  }

  /**
   * Garantiza que solo la escena activa pueda estar visible, evitando solapamientos
   * al saltar rápido entre escenas desde la barra de navegación o el botón Contactar.
   */
  private hideAllScenesExcept(keepScene: SceneId, direction: 1 | -1, immediate: boolean): void {
    if (keepScene !== 'intro') {
      this.hideSceneContent('intro', direction, immediate);
    }
    for (const ch of this.chapters) {
      if (ch.id !== keepScene) {
        this.hideSceneContent(ch.id, direction, immediate);
      }
    }
    for (const p of this.panels) {
      if (p.id !== keepScene) {
        this.hideSceneContent(p.id, direction, immediate);
      }
    }
  }

  private hideSceneContent(sceneId: SceneId | null, direction: 1 | -1, immediate: boolean): void {
    if (!sceneId) return;
    const yPct = this.isCompactViewport() ? 0 : -50;
    const dur = immediate ? 0 : 0.26;

    if (sceneId === 'intro') {
      gsap.killTweensOf(this.els.monitorPortal);
      this.els.monitorPortal.style.pointerEvents = 'none';
      gsap.to(this.els.monitorPortal, {
        autoAlpha: 0,
        duration: dur,
        ease: 'power2.inOut',
        overwrite: 'auto',
      });
      return;
    }

    if (this.els.panelNodes.has(sceneId)) {
      const panel = this.els.panelNodes.get(sceneId)!;
      gsap.killTweensOf(panel);
      panel.classList.remove('is-active');
      panel.setAttribute('aria-hidden', 'true');
      gsap.to(panel, {
        autoAlpha: 0,
        x: -44 * direction,
        filter: 'blur(4px)',
        duration: dur,
        ease: 'power2.inOut',
        overwrite: 'auto',
      });
      return;
    }

    const card = this.els.calloutNodes.get(sceneId)?.card;
    const media = this.els.mediaNodes.get(sceneId);

    if (card) {
      gsap.killTweensOf(card);
      card.classList.remove('is-active');
      card.setAttribute('aria-hidden', 'true');
      gsap.to(card, {
        autoAlpha: 0,
        yPercent: yPct,
        x: -40 * direction,
        filter: 'blur(4px)',
        duration: dur,
        ease: 'power2.inOut',
        overwrite: 'auto',
      });
    }

    if (media) {
      gsap.killTweensOf(media.card);
      gsap.to(media.card, {
        autoAlpha: 0,
        yPercent: yPct,
        x: -48 * direction,
        scale: 0.96,
        filter: 'blur(4px)',
        duration: dur,
        ease: 'power2.inOut',
        overwrite: 'auto',
      });
    }
  }

  private showSceneContent(sceneId: SceneId, direction: 1 | -1, immediate: boolean): void {
    const yPct = this.isCompactViewport() ? 0 : -50;
    const dur = immediate ? 0 : 0.5;

    if (sceneId === 'intro') {
      gsap.killTweensOf(this.els.monitorPortal);
      this.els.monitorPortal.style.pointerEvents = 'auto';
      this.syncMonitorOverlay();
      gsap.to(this.els.monitorPortal, {
        autoAlpha: 1,
        duration: dur,
        ease: 'power2.out',
        overwrite: 'auto',
      });
      return;
    }

    if (this.els.panelNodes.has(sceneId)) {
      const panel = this.els.panelNodes.get(sceneId)!;
      gsap.killTweensOf(panel);
      panel.classList.add('is-active');
      panel.setAttribute('aria-hidden', 'false');
      gsap.fromTo(
        panel,
        {
          autoAlpha: immediate ? 1 : 0,
          x: immediate ? 0 : 48 * direction,
          filter: immediate ? 'blur(0px)' : 'blur(4px)',
        },
        {
          autoAlpha: 1,
          x: 0,
          filter: 'blur(0px)',
          duration: dur,
          ease: 'power3.out',
          overwrite: 'auto',
        },
      );
      return;
    }

    const card = this.els.calloutNodes.get(sceneId)?.card;
    const media = this.els.mediaNodes.get(sceneId);

    if (card) {
      gsap.killTweensOf(card);
      card.classList.add('is-active');
      card.setAttribute('aria-hidden', 'false');
      gsap.fromTo(
        card,
        {
          autoAlpha: immediate ? 1 : 0,
          yPercent: yPct,
          x: immediate ? 0 : 44 * direction,
          filter: immediate ? 'blur(0px)' : 'blur(4px)',
        },
        {
          autoAlpha: 1,
          yPercent: yPct,
          x: 0,
          filter: 'blur(0px)',
          duration: dur,
          ease: 'power3.out',
          overwrite: 'auto',
        },
      );
    }

    if (media) {
      gsap.killTweensOf(media.card);
      gsap.fromTo(
        media.card,
        {
          autoAlpha: immediate ? 1 : 0,
          yPercent: yPct,
          x: immediate ? 0 : 54 * direction,
          scale: immediate ? 1 : 0.95,
          filter: immediate ? 'blur(0px)' : 'blur(4px)',
        },
        {
          autoAlpha: 1,
          yPercent: yPct,
          x: 0,
          scale: 1,
          filter: 'blur(0px)',
          duration: immediate ? 0 : 0.56,
          delay: immediate ? 0 : 0.06,
          ease: 'power3.out',
          overwrite: 'auto',
        },
      );
    }
  }

  private syncChapterTextScroll(chapter: StageChapter, localT: number, immediate: boolean): void {
    const binding = this.els.calloutNodes.get(chapter.id);
    if (!binding) return;

    const { scrollWindow, scrollInner, scrollRailFill } = binding;
    const maxScroll = Math.max(0, scrollInner.scrollHeight - scrollWindow.clientHeight);
    const scrollT = clamp((localT - 0.06) / 0.86, 0, 1);
    const targetY = -scrollT * maxScroll;

    scrollRailFill.style.transform = `scaleY(${scrollT.toFixed(4)})`;

    if (immediate) {
      gsap.set(scrollInner, { y: targetY });
    } else {
      gsap.to(scrollInner, {
        y: targetY,
        duration: 0.24,
        ease: 'power1.out',
        overwrite: 'auto',
      });
    }
  }

  private transitionChapterPhoto(chapter: StageChapter, targetIndex: number, immediate: boolean): void {
    const media = this.els.mediaNodes.get(chapter.id);
    if (!media || media.slides.length === 0) return;

    const safeIdx = Math.max(0, Math.min(media.slides.length - 1, targetIndex));
    this.activePhotoIndex.set(chapter.id, safeIdx);

    const dur = immediate ? 0 : 0.62;

    media.slides.forEach((slide, idx) => {
      gsap.killTweensOf(slide);
      if (idx === safeIdx) {
        gsap.fromTo(
          slide,
          {
            opacity: immediate ? 1 : 0,
            scale: immediate ? 1 : 1.06,
            clipPath: immediate ? 'inset(0% 0% 0% 0%)' : 'inset(8% 0% 0% 0%)',
          },
          {
            opacity: 1,
            scale: 1,
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: dur,
            ease: 'power3.out',
            overwrite: 'auto',
          },
        );
      } else {
        gsap.to(slide, {
          opacity: 0,
          scale: 1.04,
          duration: immediate ? 0 : 0.45,
          ease: 'power2.inOut',
          overwrite: 'auto',
        });
      }
    });

    if (chapter.photos[safeIdx]) {
      media.captionEl.textContent = chapter.photos[safeIdx].caption[this.locale];
    }
    media.dots.forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === safeIdx);
    });
  }

  private setActiveWaypoint(activeId: string | null): void {
    this.els.waypointButtons.forEach((btn, id) => {
      const active = id === activeId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-current', active ? 'step' : 'false');
    });
  }

  private syncHeaderNavHighlight(sceneId: SceneId): void {
    const navTarget = sceneId.startsWith('layer-') ? 'layer-hardware' : sceneId;

    document.querySelectorAll<HTMLAnchorElement>('.site-nav a[data-scene-target]').forEach((a) => {
      a.classList.toggle('is-active', a.dataset.sceneTarget === navTarget);
    });
  }

  private updateRoomZonePill(sceneId: SceneId): void {
    const pillText = document.getElementById('source-status-text');
    if (!pillText) return;
    const label = ROOM_ZONE_LABELS[sceneId]?.[this.locale];
    if (label) {
      pillText.textContent = label;
    }
  }
}
