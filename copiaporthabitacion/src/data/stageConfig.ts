export type SequenceMode = 'procedural' | 'sequence';

export interface StageSequenceConfig {
  /**
   * 'procedural' -> genera 120 fotogramas vectoriales 3D en Canvas (sin dependencias de assets).
   * 'sequence'   -> carga imágenes reales (.webp / .avif) con precarga progresiva y fallback seguro.
   */
  mode: SequenceMode;
  totalFrames: number;
  /** Ruta con marcador {index}. Ej: './frames/desktop/frame_{index}.webp' */
  desktopPathTemplate: string;
  /** Opcional para móviles (< 768px) para reducir consumo de datos y RAM */
  mobilePathTemplate?: string;
  /** Longitud del padding numérico: 4 -> 0001..0120 */
  indexPadding: number;
  /** Índice inicial de archivo: 1 -> frame_0001.webp (o 0 -> frame_0000.webp) */
  startIndex: number;
  /** Factor de suavizado lerp por frame de rAF (0.08 = más inercia, 0.2 = más directo) */
  lerpFactor: number;
  /** Límite máximo de devicePixelRatio para equilibrar nitidez y 60fps */
  maxDpr: number;
  /** Intervalo de keyframes prioritarios en Fase 2 de precarga */
  keyframeStep: number;
  /** Peticiones simultáneas máximas durante la precarga en segundo plano */
  preloadConcurrency: number;
  /** Cómo encajar las imágenes reales en el canvas */
  objectFit: 'cover' | 'contain';
}

export const STAGE_CONFIG: StageSequenceConfig = {
  mode: 'sequence',
  totalFrames: 240,
  desktopPathTemplate: './frames/desktop/frame_{index}.webp',
  mobilePathTemplate: './frames/mobile/frame_{index}.webp',
  indexPadding: 4,
  startIndex: 1,
  lerpFactor: 0.12,
  maxDpr: 2,
  keyframeStep: 12,
  preloadConcurrency: 6,
  objectFit: 'cover',
};
