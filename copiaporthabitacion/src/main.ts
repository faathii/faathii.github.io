import './styles/tokens.css';
import './styles/base.css';
import './styles/stage.css';
import './styles/sections.css';

import { STAGE_CONFIG } from './data/stageConfig';
import { STAGE_CHAPTERS, STAGE_PANELS, UI_COPY, type Locale } from './data/stageChapters';
import { CanvasSequenceStage, type SequenceStageController } from './engine/canvasStage';
import {
  StageScrollOrchestrator,
  type StageCalloutBinding,
  type StageMediaBinding,
} from './engine/scrollOrchestrator';
import { SectionsController } from './ui/sectionsController';

function mustGet<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Elemento DOM requerido no encontrado: #${id}`);
  }
  return el as T;
}

class PortfolioV2App {
  private locale: Locale = 'es';
  private readonly calloutNodes = new Map<string, StageCalloutBinding>();
  private readonly mediaNodes = new Map<string, StageMediaBinding>();
  private readonly panelNodes = new Map<string, HTMLElement>();
  private readonly waypointButtons = new Map<string, HTMLButtonElement>();
  private readonly stage: SequenceStageController;
  private readonly orchestrator: StageScrollOrchestrator;
  private readonly sections: SectionsController;

  private readonly hudPreload = mustGet<HTMLElement>('hud-preload');
  private readonly hudPreloadLabel = mustGet<HTMLElement>('hud-preload-label');

  constructor() {
    this.renderStageDOM();
    this.bindLanguageSwitch();

    const canvas = mustGet<HTMLCanvasElement>('sequence-canvas');

    this.stage = this.createStageEngine(canvas);

    this.orchestrator = new StageScrollOrchestrator(
      STAGE_CHAPTERS,
      STAGE_PANELS,
      this.stage,
      {
        section: mustGet<HTMLElement>('architecture-stage'),
        viewport: mustGet<HTMLElement>('stage-viewport'),
        intro: mustGet<HTMLElement>('stage-intro'),
        monitorPortal: mustGet<HTMLElement>('monitor-portal'),
        monitorVirtual: mustGet<HTMLElement>('monitor-virtual'),
        deskScrollHint: mustGet<HTMLElement>('desk-scroll-hint'),
        calloutNodes: this.calloutNodes,
        mediaNodes: this.mediaNodes,
        panelNodes: this.panelNodes,
        waypointButtons: this.waypointButtons,
        hudFill: mustGet<HTMLElement>('hud-progress-fill'),
        hudPercent: mustGet<HTMLElement>('hud-percent'),
        hudFrame: mustGet<HTMLElement>('hud-frame'),
      },
      STAGE_CONFIG.totalFrames,
    );

    this.sections = new SectionsController({
      onModalToggle: (isOpen) => {
        this.orchestrator.pauseSmoothScroll(isOpen);
        document.body.style.overflow = isOpen ? 'hidden' : '';
      },
    });

    this.bindSceneLinks();
    this.orchestrator.syncFrameTelemetry(0, 0);
    this.applyLocale('es');
  }

  private createStageEngine(canvas: HTMLCanvasElement): SequenceStageController {
    return new CanvasSequenceStage(canvas, STAGE_CONFIG, {
      onLoaderProgress: (state) => {
        if (state.fallbackToProcedural) {
          this.hudPreload.hidden = true;
          return;
        }
        const pct = Math.round((state.loaded / Math.max(1, state.total)) * 100);
        this.hudPreload.hidden = pct >= 100;
        this.hudPreloadLabel.textContent =
          this.locale === 'es' ? `Cargando estudio 3D… ${pct}%` : `Loading 3D studio… ${pct}%`;
      },
      onFramePainted: (frameIndex, progress) => {
        this.orchestrator?.syncFrameTelemetry(frameIndex, progress);
      },
      onViewChanged: () => {
        this.orchestrator?.syncMonitorOverlay();
      },
    });
  }

  private renderStageDOM(): void {
    const calloutsLayer = mustGet<HTMLElement>('callouts-layer');
    const mediaLayer = mustGet<HTMLElement>('stage-media-layer');
    const waypointsContainer = mustGet<HTMLElement>('hud-waypoints');

    calloutsLayer.innerHTML = '';
    mediaLayer.innerHTML = '';
    waypointsContainer.innerHTML = '';

    // 1. Escenas de proyectos (Capas 01–04)
    for (const chapter of STAGE_CHAPTERS) {
      const article = document.createElement('article');
      article.className = `callout-card callout-card--${chapter.side}`;
      article.id = chapter.id;
      article.setAttribute('aria-hidden', 'true');

      const winStart = Math.round(chapter.window.enterStart * 100);
      const winEnd = Math.round(chapter.window.exitEnd * 100);

      article.innerHTML = `
        <div class="callout-card__top">
          <span class="callout-card__layer" data-chapter-field="layerTag"></span>
          <span class="callout-card__window">${winStart}%–${winEnd}%</span>
        </div>
        <h2 class="callout-card__title" data-chapter-field="title"></h2>
        <div class="callout-scroll-wrap">
          <div class="callout-scroll-rail" aria-hidden="true">
            <div class="callout-scroll-rail__fill"></div>
          </div>
          <div class="callout-scroll-window">
            <div class="callout-scroll-inner">
              ${chapter.storyBlocks
                .map(
                  (_, bIdx) => `
                <div class="callout-story-block">
                  <span class="callout-story-block__heading" data-story-heading="${bIdx}"></span>
                  <p class="callout-story-block__text" data-story-text="${bIdx}"></p>
                </div>
              `,
                )
                .join('')}
              <div class="callout-card__metrics">
                ${chapter.metrics
                  .map(
                    (metric, idx) => `
                  <div class="callout-metric">
                    <span class="callout-metric__label" data-metric-index="${idx}"></span>
                    <span class="callout-metric__value">${metric.value}</span>
                  </div>
                `,
                  )
                  .join('')}
              </div>
              <ul class="callout-card__tags">
                ${chapter.tags.map((tag) => `<li>${tag}</li>`).join('')}
              </ul>
            </div>
          </div>
        </div>
      `;

      calloutsLayer.appendChild(article);
      this.calloutNodes.set(chapter.id, {
        card: article,
        scrollWindow: article.querySelector<HTMLElement>('.callout-scroll-window')!,
        scrollInner: article.querySelector<HTMLElement>('.callout-scroll-inner')!,
        scrollRailFill: article.querySelector<HTMLElement>('.callout-scroll-rail__fill')!,
      });

      const oppositeSide = chapter.side === 'left' ? 'right' : 'left';
      const mediaCard = document.createElement('figure');
      mediaCard.className = `stage-media-card stage-media-card--${oppositeSide}`;
      mediaCard.style.margin = '0';

      const slidesHtml = chapter.photos
        .slice(0, 2)
        .map(
          (photo, idx) => `
          <div class="stage-media-slide${photo.fit === 'contain' ? ' stage-media-slide--contain' : ''}" style="opacity: ${idx === 0 ? 1 : 0};">
            <img src="${photo.src}" alt="${photo.alt.es}" loading="eager" decoding="async" />
          </div>
        `,
        )
        .join('');

      const dotsHtml = chapter.photos
        .slice(0, 2)
        .map((_, idx) => `<span class="stage-media-dot${idx === 0 ? ' is-active' : ''}"></span>`)
        .join('');

      mediaCard.innerHTML = `
        <div class="stage-media-frame">${slidesHtml}</div>
        <figcaption class="stage-media-captionbar">
          <span class="stage-media-caption">${chapter.photos[0]?.caption.es ?? ''}</span>
          <span class="stage-media-dots" aria-hidden="true">${dotsHtml}</span>
        </figcaption>
      `;

      mediaLayer.appendChild(mediaCard);
      this.mediaNodes.set(chapter.id, {
        card: mediaCard,
        slides: Array.from(mediaCard.querySelectorAll<HTMLElement>('.stage-media-slide')),
        captionEl: mediaCard.querySelector<HTMLElement>('.stage-media-caption')!,
        dots: Array.from(mediaCard.querySelectorAll<HTMLElement>('.stage-media-dot')),
      });

      this.appendWaypoint(waypointsContainer, chapter.id);
    }

    // 2. Escenas integradas de Blog, Trayectoria y Contacto (05–07)
    for (const panel of STAGE_PANELS) {
      const panelEl = mustGet<HTMLElement>(panel.id);
      this.panelNodes.set(panel.id, panelEl);
      this.appendWaypoint(waypointsContainer, panel.id);
    }
  }

  private appendWaypoint(container: HTMLElement, id: string): void {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'waypoint-btn';
    btn.dataset.sceneId = id;
    btn.innerHTML = `
      <span class="waypoint-btn__label"></span>
      <span class="waypoint-btn__dot" aria-hidden="true"></span>
    `;
    container.appendChild(btn);
    this.waypointButtons.set(id, btn);
  }

  private bindSceneLinks(): void {
    document.querySelectorAll<HTMLElement>('[data-scene-target]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const target = link.dataset.sceneTarget;
        if (!target) return;
        e.preventDefault();
        this.orchestrator.scrollToScene(target);
      });
    });
  }

  private bindLanguageSwitch(): void {
    const buttons = document.querySelectorAll<HTMLButtonElement>('.lang-switch__btn');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextLang = btn.dataset.lang as Locale | undefined;
        if (!nextLang || nextLang === this.locale) return;
        this.applyLocale(nextLang);
      });
    });
  }

  private applyLocale(locale: Locale): void {
    this.locale = locale;
    document.documentElement.lang = locale;

    document.querySelectorAll<HTMLButtonElement>('.lang-switch__btn').forEach((btn) => {
      const active = btn.dataset.lang === locale;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    const dictionary = UI_COPY[locale];
    document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (key && dictionary[key]) {
        el.textContent = dictionary[key];
      }
    });

    for (const chapter of STAGE_CHAPTERS) {
      const binding = this.calloutNodes.get(chapter.id);
      if (binding) {
        const { card } = binding;
        const layerEl = card.querySelector<HTMLElement>('[data-chapter-field="layerTag"]');
        const titleEl = card.querySelector<HTMLElement>('[data-chapter-field="title"]');

        if (layerEl) layerEl.textContent = chapter.layerTag[locale];
        if (titleEl) titleEl.textContent = chapter.title[locale];

        chapter.storyBlocks.forEach((block, bIdx) => {
          const hEl = card.querySelector<HTMLElement>(`[data-story-heading="${bIdx}"]`);
          const tEl = card.querySelector<HTMLElement>(`[data-story-text="${bIdx}"]`);
          if (hEl) hEl.textContent = block.heading[locale];
          if (tEl) tEl.textContent = block.text[locale];
        });

        chapter.metrics.forEach((metric, idx) => {
          const mEl = card.querySelector<HTMLElement>(`[data-metric-index="${idx}"]`);
          if (mEl) mEl.textContent = metric.label[locale];
        });
      }

      const btn = this.waypointButtons.get(chapter.id);
      if (btn) {
        const label = chapter.shortLabel[locale];
        const labelEl = btn.querySelector<HTMLElement>('.waypoint-btn__label');
        if (labelEl) labelEl.textContent = label;
        btn.setAttribute('aria-label', label);
      }
    }

    for (const panel of STAGE_PANELS) {
      const btn = this.waypointButtons.get(panel.id);
      if (btn) {
        const label = panel.shortLabel[locale];
        const labelEl = btn.querySelector<HTMLElement>('.waypoint-btn__label');
        if (labelEl) labelEl.textContent = label;
        btn.setAttribute('aria-label', label);
      }
    }

    this.orchestrator.setLocale(locale);
    this.sections.setLocale(locale);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new PortfolioV2App();
});
