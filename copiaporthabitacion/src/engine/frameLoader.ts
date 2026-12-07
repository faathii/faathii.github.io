import type { StageSequenceConfig } from '../data/stageConfig';

export interface LoaderProgress {
  loaded: number;
  failed: number;
  total: number;
  ready: boolean;
  fallbackToProcedural: boolean;
}

type FrameAsset = HTMLImageElement;

/**
 * Precargador progresivo de secuencias de fotogramas (.webp / .avif):
 * 1. Prioriza el fotograma 0 para pintar al instante.
 * 2. Precarga fotogramas clave (cada `keyframeStep`) para cubrir saltos rápidos.
 * 3. Completa el resto en segundo plano con concurrencia controlada.
 * 4. Si faltan imágenes o fallan los fotogramas críticos, expone fallback limpio.
 */
export class ProgressiveFrameLoader {
  private readonly config: StageSequenceConfig;
  private readonly frames: Array<FrameAsset | null>;
  private readonly failedSet = new Set<number>();
  private readonly onProgress?: (state: LoaderProgress) => void;
  private readonly onFrameReady?: (index: number) => void;

  private loadedCount = 0;
  private aborted = false;
  private fallbackActive = false;

  constructor(
    config: StageSequenceConfig,
    callbacks?: {
      onProgress?: (state: LoaderProgress) => void;
      onFrameReady?: (index: number) => void;
    },
  ) {
    this.config = config;
    this.frames = new Array<FrameAsset | null>(config.totalFrames).fill(null);
    this.onProgress = callbacks?.onProgress;
    this.onFrameReady = callbacks?.onFrameReady;
  }

  public start(): void {
    if (this.config.mode !== 'sequence') {
      this.fallbackActive = true;
      this.emitProgress();
      return;
    }

    void this.runProgressiveQueue();
  }

  public destroy(): void {
    this.aborted = true;
    for (let i = 0; i < this.frames.length; i++) {
      this.frames[i] = null;
    }
  }

  public isUsingFallback(): boolean {
    return this.fallbackActive || this.loadedCount === 0;
  }

  /**
   * Devuelve el fotograma exacto si ya está en memoria;
   * si no, busca el fotograma cargado más cercano para evitar parpadeos o frames negros.
   */
  public getBestFrame(frameIndex: number): FrameAsset | null {
    const clamped = Math.max(0, Math.min(this.config.totalFrames - 1, Math.round(frameIndex)));
    const direct = this.frames[clamped];
    if (direct) return direct;

    for (let offset = 1; offset < this.config.totalFrames; offset++) {
      const prev = clamped - offset;
      if (prev >= 0 && this.frames[prev]) return this.frames[prev];

      const next = clamped + offset;
      if (next < this.config.totalFrames && this.frames[next]) return this.frames[next];
    }

    return null;
  }

  private resolveUrl(zeroBasedIndex: number): string {
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    const template =
      isMobile && this.config.mobilePathTemplate
        ? this.config.mobilePathTemplate
        : this.config.desktopPathTemplate;

    const fileNumber = String(zeroBasedIndex + this.config.startIndex).padStart(
      this.config.indexPadding,
      '0',
    );
    return template.replace('{index}', fileNumber);
  }

  private async runProgressiveQueue(): Promise<void> {
    const total = this.config.totalFrames;
    const queued = new Set<number>();

    // Fase 1: primer fotograma inmediato
    const firstOk = await this.loadSingle(0);
    queued.add(0);

    if (this.aborted) return;

    // Si el fotograma 0 ni siquiera existe, comprobamos un segundo punto y activamos fallback procedural
    if (!firstOk) {
      const probeOk = await this.loadSingle(Math.min(1, total - 1));
      queued.add(Math.min(1, total - 1));
      if (!probeOk) {
        this.fallbackActive = true;
        this.emitProgress();
        return;
      }
    }

    // Fase 1.5: precarga inmediata de los 9 fotogramas de parada más nítidos (stop frames)
    const priorityStops = [84, 104, 136, 163, 184, 200, 216, 239].filter((i) => i < total && !queued.has(i));
    priorityStops.forEach((i) => queued.add(i));
    await this.processWithConcurrency(priorityStops, Math.min(4, this.config.preloadConcurrency));
    if (this.aborted) return;

    // Fase 2: fotogramas clave espaciados + último fotograma
    const keyframeQueue: number[] = [];
    for (let i = this.config.keyframeStep; i < total; i += this.config.keyframeStep) {
      if (!queued.has(i)) {
        keyframeQueue.push(i);
        queued.add(i);
      }
    }
    if (!queued.has(total - 1)) {
      keyframeQueue.push(total - 1);
      queued.add(total - 1);
    }

    await this.processWithConcurrency(keyframeQueue, Math.min(3, this.config.preloadConcurrency));
    if (this.aborted) return;

    // Fase 3: resto de fotogramas en segundo plano
    const remainingQueue: number[] = [];
    for (let i = 0; i < total; i++) {
      if (!queued.has(i)) {
        remainingQueue.push(i);
        queued.add(i);
      }
    }

    await this.processWithConcurrency(remainingQueue, this.config.preloadConcurrency);
  }

  private async processWithConcurrency(indices: number[], concurrency: number): Promise<void> {
    let cursor = 0;
    const workers = Array.from({ length: Math.max(1, concurrency) }, async () => {
      while (!this.aborted && cursor < indices.length) {
        const idx = indices[cursor++];
        await this.loadSingle(idx);
      }
    });
    await Promise.all(workers);
  }

  private loadSingle(index: number): Promise<boolean> {
    return new Promise((resolve) => {
      if (this.aborted) {
        resolve(false);
        return;
      }

      const img = new Image();
      img.decoding = 'async';

      img.onload = () => {
        if (this.aborted) {
          resolve(false);
          return;
        }
        this.frames[index] = img;
        this.loadedCount++;
        this.onFrameReady?.(index);
        this.emitProgress();
        resolve(true);
      };

      img.onerror = () => {
        if (!this.aborted) {
          this.failedSet.add(index);
          this.emitProgress();
        }
        resolve(false);
      };

      img.src = this.resolveUrl(index);
    });
  }

  private emitProgress(): void {
    this.onProgress?.({
      loaded: this.loadedCount,
      failed: this.failedSet.size,
      total: this.config.totalFrames,
      ready: this.loadedCount > 0 || this.fallbackActive,
      fallbackToProcedural: this.fallbackActive,
    });
  }
}
