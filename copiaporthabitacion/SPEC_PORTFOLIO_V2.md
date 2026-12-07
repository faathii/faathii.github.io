# Especificación Técnica y de Diseño — Portfolio v2 (Hamza El Fathi Sofyani)

> **Estado:** Fase de ideación y especificación (antes de escribir código).  
> **Ubicación:** `portfolio-v2/` (aislado del portfolio actual para iterar sin romper la versión publicada en `https://faathii.github.io/`).

---

## 1. Objetivo y Enfoque del Nuevo Portfolio
Construir un portfolio técnico de alto nivel centrado en **claridad, rendimiento, ingeniería real y narrativa visual controlada por scroll**, alejándose de plantillas genéricas.

- **Autor:** Hamza El Fathi Sofyani
- **Áreas clave:** Ingeniería Informática (UNED), Ciberseguridad Defensiva (Cisco CyberOps, HFS-Sentry), Sistemas y Redes / HomeLab (Windows Server, Linux, ISO 27001/9001), Hardware / PCB / 3D (iQsense 2.0, Raspberry Pi 5, KiCad) y Desarrollo de Software / IA Local (AriaOS, Python, Rust, TypeScript, C#).

---

## 2. Arquitectura de la Sección Principal: *Scroll-Scrubbed Frame Sequence*

### 2.1 Mecánica de Escenario Fijado (`Pinned Staging`)
- **Pista de recorrido (Runway):** contenedor padre de altura configurable (`400vh` – `500vh` en desktop; altura optimizada en móvil para evitar scroll interminable).
- **Escenario fijado (`pin`):** viewport `100vw × 100svh` fijado mediante **GSAP ScrollTrigger** (`pin: true`, `anticipatePin: 1`, `scrub: true` o numérico suave).
- **Suavizado opcional con Lenis:** sincronizado vía `lenis.on('scroll', ScrollTrigger.update)` y `gsap.ticker` con `lagSmoothing(0)`, desactivándose automáticamente si el usuario activa `prefers-reduced-motion: reduce`.

### 2.2 Motor de Renderizado `<canvas>` (DPR + Modo Demo Procedural + Imágenes Reales)
- **Escalado nítido (`devicePixelRatio`):** el `<canvas>` recalcula su buffer físico (`width = cssWidth * min(dpr, 2)`) en resize con debounce y dibuja en modo `object-fit: cover` / `contain` adaptable sin deformar el aspect ratio.
- **Interpolación suave (`lerp`) en `requestAnimationFrame`:**
  - `targetFrame` proviene del progreso normalizado `[0..1]` de ScrollTrigger (`progress * (totalFrames - 1)`).
  - `currentFrame += (targetFrame - currentFrame) * lerpFactor` (p. ej. `0.12`).
  - **Cero desperdicio de CPU/GPU:** el canvas **solo se repinta** cuando `|targetFrame - currentFrame| > epsilon` o cambia el tamaño del viewport / modo de escena.
- **Arquitectura intercambiable de fuente de fotogramas (`FrameSource`):**
  1. **Modo Demo Procedural (120 fotogramas):** motor Canvas 2D limpio que renderiza una escena técnica en evolución continua a lo largo de 120 frames (cámara orbital/profundidad, rejilla isométrica/técnica, capas de hardware/red/kernel/IA que se ensamblan o explotan por fases, telemetría sutil y transiciones suaves entre estados de proyecto).
  2. **Modo Secuencia Real (`.webp` / `.avif`):** conmutación mediante un único objeto de configuración (`mode: 'sequence'`, `frameCount: 120`, `pathTemplate: '/frames/frame_{index}.webp'`).
- **Precarga Progresiva de Imágenes + Fallback:**
  - **Fase 1 (Crítica):** carga inmediata del fotograma `0` (render instantáneo del primer frame).
  - **Fase 2 (Keyframes):** precarga de fotogramas clave cada 10–15 frames (`0, 12, 24, ..., 119`) para que cualquier scroll rápido tenga respaldo cercano.
  - **Fase 3 (Fondo):** cola con concurrencia controlada (p. ej. 4–6 peticiones simultáneas) para el resto de fotogramas.
  - **Fallback seguro:** si falta un frame concreto durante el scroll, se dibuja el frame cargado más cercano; si falla la secuencia completa, cae limpiamente al render procedural o a una imagen estática de respaldo.

### 2.3 Bloques de Texto / Especificaciones Desfasados (*Staggered Callouts*) — Despiece Técnico por Capas
Un único núcleo de ingeniería 3D/isométrico que evoluciona y se desarma por capas conforme avanza el scroll a lo largo de los 120 fotogramas. Cada bloque de texto entra y sale en una ventana de progreso desfasada respecto al cambio visual de cada capa:

| Bloque | Capa visual (120 frames) | Ventana de texto | Contenido clave |
| :--- | :--- | :--- | :--- |
| **01 · Capa Física** | `F001 – F035` · Chasis, PCB y sensores | `0.04 – 0.28` | **Hardware, PCB & Edge AI** — `iQsense 2.0`, Raspberry Pi 5, KiCad, electrónica, servicios `systemd` e inferencia local `< 18 ms`. |
| **02 · Capa Sistema** | `F030 – F065` · Núcleo Linux, procesos y daemons | `0.25 – 0.52` | **Sistemas, Linux & HomeLab** — Windows Server, Active Directory, Arch/Debian/Ubuntu, virtualización, hardening, backups y `AriaOS` (Rust + Polkit). |
| **03 · Capa Red & Defensa** | `F060 – F095` · Malla de red, paquetes, firewall y escudos | `0.50 – 0.78` | **Ciberseguridad Defensiva & Cumplimiento** — `HFS-Sentry` (Python 3, 0 deps, 7 módulos), Cisco CyberOps Associate, TCP/IP, `ufw`/`nftables`, Nmap/Wireshark e ISO 27001/9001. |
| **04 · Capa Software & IA** | `F090 – F120` · Orquestación, conectores y síntesis final | `0.75 – 0.98` | **Ingeniería de Software & Automatización** — Grado en Ingeniería Informática (UNED), Python, PowerShell, Bash, TypeScript, C#, 39 conectores JSON-RPC y automatización real. |

- **Indicador de progreso discreto (HUD):** rail minimalista con porcentaje (`00%–100%`), número de fotograma (`F001/120`), capa activa e hitos clicables para saltar suavemente a cada bloque (`ScrollTrigger` + Lenis `scrollTo`).

### 2.4 Estructura Completa de la Web (Debajo del Escenario Principal)
Las 4 secciones acordadas en orden vertical estricto, heredando el mismo sistema de tokens CSS (Dark técnico minimalista):
1. **Proyectos destacados:** fichas técnicas con arquitectura visual, stack, métricas reales y enlaces a GitHub/demos (`HFS-Sentry`, `AriaOS`, `iQsense 2.0`, `HomeLab`).
2. **Blog / Write-ups técnicos:** artículos cortos y estructurados tipo bitácora técnica (HomeLab, hardening Linux/Windows, análisis de logs SSH, arquitectura de AriaOS) con lector limpio en modal/panel o vista expandible sin recargar.
3. **Trayectoria, certificaciones y stack:** línea temporal clara (SMR, UNED Ingeniería Informática, 540 h Ciberseguridad, Cisco CyberOps Associate, ISO 27001/9001, 8+ años liderando equipos/operaciones) + matriz técnica escaneable.
4. **Contacto, descargas e idioma:** contacto directo, descarga de CV y Carta de Presentación (PDF), enlaces verificados (GitHub, LinkedIn) y selector de idioma **ES / EN** en toda la página.

### 2.4 Responsive y Accesibilidad
- **Móviles y pantallas pequeñas:**
  - Uso de `100svh` (evita saltos por barra de direcciones móvil).
  - Disposición limpia sin solapamientos (escena visual con área segura superior/central y callouts anclados en zona inferior con contraste garantizado y gradiente sutil, nunca texto ilegible encima de líneas brillantes).
  - Opción de reducir resolución de frames en móvil (`frames-mobile/` o `dpr` capado a `1.5`).
- **`prefers-reduced-motion: reduce`:**
  - Desactiva Lenis, elimina el `pin` largo y las animaciones agresivas.
  - Presenta los hitos en formato vertical escaneable con fotogramas clave estáticos de alta nitidez y navegación directa por pestañas/botones.

---

## 3. Estructura Propuesta de Carpetas (`portfolio-v2/`)

```text
portfolio-v2/
├── SPEC_PORTFOLIO_V2.md          # Este documento de especificación y decisiones
├── index.html                    # HTML semántico con metadatos, SEO y landmarks
├── public/
│   └── frames/                   # Carpeta preparada para exportar secuencia real (.webp / .avif)
│       ├── desktop/              # frame_0001.webp ... frame_0120.webp (1920x1080 o 1600x900)
│       └── mobile/               # Versión ligera opcional para pantallas < 768px
├── src/
│   ├── styles/
│   │   ├── tokens.css            # Variables CSS (colores, tipografía, espaciado, z-index)
│   │   ├── base.css              # Reset moderno, accesibilidad y prefers-reduced-motion
│   │   └── stage.css             # Layout del pinned stage, callouts y HUD responsive
│   ├── engine/
│   │   ├── frameLoader.ts        # Precarga progresiva (frame 0 -> keyframes -> cola en fondo) + fallback
│   │   ├── proceduralRenderer.ts # Generador procedural de 120 frames en Canvas 2D (modo demo)
│   │   ├── canvasStage.ts        # Gestión de DPR, resize, lerp en rAF y repintado bajo demanda
│   │   └── scrollOrchestrator.ts # Integración GSAP + ScrollTrigger + Lenis + ventanas desfasadas
│   ├── data/
│   │   └── stageChapters.ts      # Configuración de capítulos, ventanas [in/out] y métricas
│   └── main.ts                   # Punto de entrada y enlace de módulos
└── package.json                  # Dependencias mínimas (vite, typescript, gsap, lenis)
```

---

## 4. Checklist Pre-Publicación (Rendimiento, Peso y Accesibilidad)
- [ ] **Peso de secuencia real:** exportar a `.webp` (calidad 75–82) o `.avif`, objetivo `< 60–90 KB/frame` en desktop (`~7–10 MB` totales en 120 frames con carga progresiva, nunca bloqueando el First Contentful Paint).
- [ ] **Framerate estable (60 fps):** evitar crear objetos o gradientes pesados dentro del loop de `rAF`, limitar `devicePixelRatio` a `Math.min(window.devicePixelRatio, 2)`, usar `will-change: transform, opacity` solo en callouts activos.
- [ ] **Memoria:** usar `ImageBitmap` o `HTMLImageElement` con `decoding = 'async'` y liberar recursos al desmontar.
- [ ] **Accesibilidad:** contraste WCAG AA mínimo `4.5:1` sobre el canvas, navegación completa por teclado en el selector de hitos, soporte real para `prefers-reduced-motion`, y textos reales en el DOM (no quemados dentro del canvas) para lectores de pantalla y SEO.

---

## 5. Decisiones Acordadas (Especificación Cerrada)
- [x] **Estética base:** Dark técnico minimalista (negro/grafito profundo `#08090c`–`#11131a`, tipografía geométrica + monoespaciada, estilo Apple/Linear).
- [x] **Color de acento único:** **Naranja señal / ingeniería (`#f97316`)** para coherencia directa con CV, carta de presentación e identidad técnica.
- [x] **Stack:** Vite + TypeScript + CSS moderno modular + GSAP / ScrollTrigger + Lenis.
- [x] **Narrativa de los 120 fotogramas:** Despiece técnico por capas (`Hardware/PCB` → `Kernel/Linux` → `Red/Ciberseguridad` → `IA/Software`).
- [x] **Secciones inferiores (en orden, Fase 2):** 1) Proyectos destacados → 2) Blog / Write-ups técnicos → 3) Trayectoria, certificaciones y stack → 4) Contacto, descargas (CV/Carta) e idioma ES/EN.
- [x] **Ritmo de construcción:** **Por fases** — Fase 1: escenario principal scroll-scrubbed completo y verificable en local; Fase 2: las 4 secciones inferiores completas.
