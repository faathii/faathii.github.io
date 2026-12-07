# Guía para sustituir la habitación 3D en tiempo real por renders fotorrealistas propios

Por defecto, `copiaporthabitacion` ejecuta la **Habitación 3D PBR en tiempo real con Three.js** (`src/engine/studio3d/`).

Si en el futuro quieres exportar **120 fotogramas fotorrealistas desde Blender (Cycles/EEVEE)** de tu estudio girando hacia la derecha:
1. Exporta `frame_0001.webp` … `frame_0120.webp` en `public/frames/desktop/`.
2. Cambia únicamente `mode: 'sequence'` en `src/data/stageConfig.ts`.

El motor conmutará automáticamente al precargador progresivo de imágenes manteniendo intactas todas las escenas, el monitor inicial, los textos con scroll y los 7 hitos del HUD.
