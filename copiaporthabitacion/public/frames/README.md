# Cómo sustituir el modo demo procedural por una secuencia real de imágenes

El motor de `portfolio-v2` está diseñado para cambiar del **generador procedural de 120 fotogramas** a una **secuencia real exportada** (desde Blender, Cinema 4D, After Effects o vídeo con `ffmpeg`) cambiando **una sola línea de configuración**.

## 1. Exportar fotogramas optimizados (`.webp` o `.avif`)
Coloca tus 120 fotogramas numerados con 4 dígitos dentro de:
- `public/frames/desktop/frame_0001.webp` … `frame_0120.webp` (recomendado `1600×900` o `1920×1080`, calidad `78–82`, `< 80 KB/frame`)
- *(Opcional móvil)* `public/frames/mobile/frame_0001.webp` … `frame_0120.webp` (recomendado `900×1200` o `1080×1080`, `< 40 KB/frame`)

### Ejemplo rápido con `ffmpeg` desde un vídeo MP4/MOV:
```bash
# Desktop (120 frames en 5s a 24fps, 1600px de ancho, WebP)
ffmpeg -i render_master.mp4 -vf "fps=24,scale=1600:-2" -c:v libwebp -quality 80 -frames:v 120 public/frames/desktop/frame_%04d.webp

# Móvil (ligero, 960px de ancho)
ffmpeg -i render_master.mp4 -vf "fps=24,scale=960:-2" -c:v libwebp -quality 75 -frames:v 120 public/frames/mobile/frame_%04d.webp
```

## 2. Activar el modo secuencia en código
Abre `src/data/stageConfig.ts` y cambia `mode`:

```ts
export const STAGE_CONFIG: StageSequenceConfig = {
  mode: 'sequence', // 'procedural' | 'sequence'
  totalFrames: 120,
  desktopPathTemplate: './frames/desktop/frame_{index}.webp',
  mobilePathTemplate: './frames/mobile/frame_{index}.webp',
  indexPadding: 4,
  startIndex: 1,
  ...
};
```

> **Fallback automático:** si activas `mode: 'sequence'` y aún faltan imágenes o alguna falla al descargar, el `FrameLoader` muestra automáticamente el fotograma cargado más cercano y, si no existe ningún archivo todavía, hace fallback limpio al generador procedural sin pantallas en blanco ni errores rotos.
