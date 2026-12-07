export type Locale = 'es' | 'en';

export interface ChapterMetric {
  label: Record<Locale, string>;
  value: string;
}

export interface StageChapterPhoto {
  src: string;
  alt: Record<Locale, string>;
  caption: Record<Locale, string>;
  fit?: 'cover' | 'contain';
}

export interface StageStoryBlock {
  heading: Record<Locale, string>;
  text: Record<Locale, string>;
}

export interface StageChapter {
  id: string;
  layerIndex: number; // 0..3
  side: 'left' | 'right';
  window: {
    enterStart: number;
    peakStart: number;
    peakEnd: number;
    exitEnd: number;
  };
  focusProgress: number;
  keyFrame: number;
  shortLabel: Record<Locale, string>;
  layerTag: Record<Locale, string>;
  title: Record<Locale, string>;
  /** Bloques detallados que se desplazan suavemente dentro de la capa al compás del scroll */
  storyBlocks: StageStoryBlock[];
  metrics: ChapterMetric[];
  tags: string[];
  photos: StageChapterPhoto[];
}

export interface StagePanelScene {
  id: 'scene-blog' | 'scene-track' | 'scene-contact';
  start: number;
  end: number;
  focusProgress: number;
  keyFrame: number;
  shortLabel: Record<Locale, string>;
}

export interface SceneCameraPreset {
  stopFrame: number; // Índice 0-based en la secuencia de 240 fotogramas
  focusX: number; // 0..1 sobre el fotograma 16:9
  focusY: number; // 0..1 sobre el fotograma 16:9
  maxZoom: number; // Zoom de enfoque máximo al hacer scroll dentro de la escena
}

/**
 * Rectángulo exacto del cristal interior del monitor ultrawide en frame_0001.webp (1280x720)
 * medido y verificado visualmente: x=364..944, y=190..444.
 */
export const MONITOR_NORM_RECT = {
  x: 364 / 1280,
  y: 190 / 720,
  w: 580 / 1280,
  h: 254 / 720,
  cx: 654 / 1280,
  cy: 317 / 720,
};

/**
 * Fotogramas de parada más nítidos (verificados por varianza Laplaciana e inspección visual)
 * y punto focal de zoom para cada una de las 8 escenas.
 */
export const SCENE_CAMERA_PRESETS: Record<string, SceneCameraPreset> = {
  intro: { stopFrame: 0, focusX: 654 / 1280, focusY: 317 / 720, maxZoom: 1.86 },
  'layer-hardware': { stopFrame: 84, focusX: 0.42, focusY: 0.52, maxZoom: 1.15 },
  'layer-systems': { stopFrame: 104, focusX: 0.58, focusY: 0.48, maxZoom: 1.15 },
  'layer-security': { stopFrame: 136, focusX: 0.5, focusY: 0.46, maxZoom: 1.15 },
  'layer-software': { stopFrame: 163, focusX: 0.48, focusY: 0.52, maxZoom: 1.15 },
  'layer-ai': { stopFrame: 184, focusX: 0.46, focusY: 0.56, maxZoom: 1.16 },
  'scene-blog': { stopFrame: 200, focusX: 0.52, focusY: 0.44, maxZoom: 1.11 },
  'scene-track': { stopFrame: 216, focusX: 0.52, focusY: 0.48, maxZoom: 1.11 },
  'scene-contact': { stopFrame: 239, focusX: 0.62, focusY: 0.48, maxZoom: 1.12 },
};

export const STAGE_PANELS: StagePanelScene[] = [
  {
    id: 'scene-blog',
    start: 0.78,
    end: 0.85,
    focusProgress: 0.815,
    keyFrame: 200,
    shortLabel: { es: '06 · BLOG', en: '06 · BLOG' },
  },
  {
    id: 'scene-track',
    start: 0.85,
    end: 0.92,
    focusProgress: 0.885,
    keyFrame: 216,
    shortLabel: { es: '07 · TRAYECTORIA', en: '07 · BACKGROUND' },
  },
  {
    id: 'scene-contact',
    start: 0.92,
    end: 1.0,
    focusProgress: 0.96,
    keyFrame: 239,
    shortLabel: { es: '08 · CONTACTO', en: '08 · CONTACT' },
  },
];

export const STAGE_CHAPTERS: StageChapter[] = [
  {
    id: 'layer-hardware',
    layerIndex: 0,
    side: 'left',
    window: {
      enterStart: 0.14,
      peakStart: 0.14,
      peakEnd: 0.27,
      exitEnd: 0.27,
    },
    focusProgress: 0.19,
    keyFrame: 84,
    shortLabel: {
      es: '01 · HARDWARE',
      en: '01 · HARDWARE',
    },
    layerTag: {
      es: 'CAPA 01 · FÍSICA & EDGE',
      en: 'LAYER 01 · PHYSICAL & EDGE',
    },
    title: {
      es: 'Hardware, PCB e inferencia Edge AI',
      en: 'Hardware, PCB & Edge AI Inference',
    },
    storyBlocks: [
      {
        heading: { es: 'Visión · iQsense 2.0', en: 'Overview · iQsense 2.0' },
        text: {
          es: 'Sistema ciberfísico completo diseñado desde la capa física para predecir dinámicas ambientales complejas (Déficit de Presión de Vapor e inercia térmica) y ejecutar inferencia autónoma en Edge sobre Raspberry Pi 5.',
          en: 'End-to-end cyber-physical platform engineered from the physical layer to predict complex environmental dynamics (VPD & thermal inertia) with autonomous Edge inference on Raspberry Pi 5.',
        },
      },
      {
        heading: { es: 'El reto técnico', en: 'The Engineering Challenge' },
        text: {
          es: 'Superar los controladores reactivos por umbrales fijos logrando predicciones sub-20 ms sobre CPU ARM sin sobrecalentamiento, saturación de memoria ni dependencia de conectividad externa.',
          en: 'Outperforming rigid threshold controllers by delivering sub-20 ms predictions on ARM CPU without thermal throttling, memory bloat or cloud dependency.',
        },
      },
      {
        heading: { es: 'PCB, CAD y servicios Linux', en: 'PCB, CAD & Linux Services' },
        text: {
          es: 'Placa PCB dedicada de 2 capas en KiCad con acople directo GPIO y planos de masa, chasis paramétrico automatizado con Blender Python API (±0.15 mm) y daemon resiliente gestionado por systemd.',
          en: 'Custom 2-layer KiCad PCB with direct GPIO coupling and ground planes, parametric enclosure scripted via Blender Python API (±0.15 mm) and a fault-tolerant systemd daemon.',
        },
      },
      {
        heading: { es: 'Resultados verificados', en: 'Verified Results' },
        text: {
          es: 'Pipeline entrenado sobre más de 1.2 millones de lecturas de telemetría alcanzando R² = 0.94 y latencia inferior a 18 ms en operación continua.',
          en: 'ML pipeline trained over 1.2M+ telemetry readings achieving R² = 0.94 and sub-18 ms latency in continuous operation.',
        },
      },
    ],
    metrics: [
      { label: { es: 'Latencia Edge', en: 'Edge Latency' }, value: '< 18 ms' },
      { label: { es: 'Plataforma', en: 'Platform' }, value: 'RPi 5 · KiCad' },
    ],
    tags: ['iQsense 2.0', 'Raspberry Pi 5', 'KiCad PCB', 'systemd'],
    photos: [
      {
        src: './media/iqsense-cad-exploded.jpg',
        alt: { es: 'Despiece CAD técnico de iQsense 2.0', en: 'iQsense 2.0 technical CAD exploded view' },
        caption: { es: 'iQsense 2.0 · Despiece CAD y electrónica', en: 'iQsense 2.0 · CAD assembly & electronics' },
      },
      {
        src: './media/iqsense-real.jpg',
        alt: { es: 'Unidad física operativa de iQsense 2.0', en: 'Assembled physical iQsense 2.0 unit' },
        caption: { es: 'iQsense 2.0 · Prototipo físico operativo', en: 'iQsense 2.0 · Live physical prototype' },
      },
    ],
  },
  {
    id: 'layer-systems',
    layerIndex: 1,
    side: 'right',
    window: {
      enterStart: 0.27,
      peakStart: 0.27,
      peakEnd: 0.4,
      exitEnd: 0.4,
    },
    focusProgress: 0.32,
    keyFrame: 104,
    shortLabel: {
      es: '02 · SISTEMAS',
      en: '02 · SYSTEMS',
    },
    layerTag: {
      es: 'CAPA 02 · KERNEL & HOMELAB',
      en: 'LAYER 02 · KERNEL & HOMELAB',
    },
    title: {
      es: 'Sistemas Linux, Windows Server y HomeLab',
      en: 'Linux Systems, Windows Server & HomeLab',
    },
    storyBlocks: [
      {
        heading: { es: 'HomeLab diario de sistemas', en: 'Daily Systems HomeLab' },
        text: {
          es: 'Entorno virtualizado con Windows Server (Active Directory, DNS, DHCP, GPOs) y nodos Linux (Arch, Debian, Ubuntu, Kali) junto a Raspberry Pi para probar arquitectura real cada día.',
          en: 'Virtualized lab running Windows Server (Active Directory, DNS, DHCP, GPOs) and Linux nodes (Arch, Debian, Ubuntu, Kali) alongside Raspberry Pi to validate real architectures daily.',
        },
      },
      {
        heading: { es: 'Hardening y recuperación', en: 'Hardening & Recovery Drills' },
        text: {
          es: 'Bastionado de servidores, segmentación básica de red, gestión de identidades en Microsoft 365 / Entra ID con MFA y simulacros reales de backup y restauración desde snapshots.',
          en: 'Server hardening, network segmentation, Microsoft 365 / Entra ID identity policies with MFA and real backup & snapshot recovery drills.',
        },
      },
      {
        heading: { es: 'AriaOS · Arch Linux & Rust', en: 'AriaOS · Arch Linux & Rust' },
        text: {
          es: 'Arquitectura open source (GPL v3) que separa el razonamiento de un modelo local (Ollama) de la ejecución real en el sistema mediante un daemon tipado en Rust (aria-daemon).',
          en: 'Open-source (GPL v3) architecture separating local LLM intent (Ollama) from actual OS execution through a strictly typed Rust daemon (aria-daemon).',
        },
      },
      {
        heading: { es: 'Privilegios en 3 niveles', en: '3-Tier Privilege Boundaries' },
        text: {
          es: 'Cada operación se clasifica en read, write o privileged con elevación explícita vía Polkit, asegurando trazabilidad total, mínimo privilegio y privacidad 100 % local.',
          en: 'Every operation is enforced as read, write or privileged with explicit Polkit elevation, ensuring full auditability, least privilege and 100% local privacy.',
        },
      },
    ],
    metrics: [
      { label: { es: 'Entorno diario', en: 'Daily Stack' }, value: 'Linux · WinSrv' },
      { label: { es: 'Aislamiento', en: 'Privilege Model' }, value: 'Polkit · VMs' },
    ],
    tags: ['HomeLab', 'Active Directory', 'Arch / Debian', 'AriaOS'],
    photos: [
      {
        src: './media/ariaos-inicio.gif',
        alt: { es: 'Arranque e interfaz real en movimiento de AriaOS', en: 'Live AriaOS interface and boot preview' },
        caption: { es: 'AriaOS · Demo real en ejecución sobre Arch Linux', en: 'AriaOS · Live preview running on Arch Linux' },
        fit: 'cover',
      },
      {
        src: './media/ariaos-logo.png',
        alt: { es: 'Logotipo oficial de AriaOS', en: 'Official AriaOS brand emblem' },
        caption: { es: 'AriaOS · Daemon Rust + Polkit + 39 conectores', en: 'AriaOS · Rust daemon + Polkit + 39 connectors' },
        fit: 'contain',
      },
    ],
  },
  {
    id: 'layer-security',
    layerIndex: 2,
    side: 'left',
    window: {
      enterStart: 0.4,
      peakStart: 0.4,
      peakEnd: 0.53,
      exitEnd: 0.53,
    },
    focusProgress: 0.45,
    keyFrame: 136,
    shortLabel: {
      es: '03 · CIBERSEGURIDAD',
      en: '03 · SECURITY',
    },
    layerTag: {
      es: 'CAPA 03 · RED & DEFENSA',
      en: 'LAYER 03 · NETWORK & DEFENSE',
    },
    title: {
      es: 'Ciberseguridad defensiva y cumplimiento',
      en: 'Defensive Cybersecurity & Compliance',
    },
    storyBlocks: [
      {
        heading: { es: 'HFS-Sentry · 0 dependencias', en: 'HFS-Sentry · Zero Dependencies' },
        text: {
          es: 'Suite defensiva multiplataforma (Windows y Linux) escrita al 100 % con la biblioteca estándar de Python 3 para operar incluso en servidores aislados (air-gapped) sin instalar paquetes de terceros.',
          en: 'Cross-platform defensive suite (Windows & Linux) built purely with Python 3 standard library so it runs even on air-gapped servers without third-party dependencies.',
        },
      },
      {
        heading: { es: '7 módulos tácticos propios', en: '7 Purpose-Built Modules' },
        text: {
          es: 'NetSentry (escaneo TCP concurrente y 6 cabeceras OWASP), LogSentinel (análisis forense SSH con script bloqueador ufw/iptables), CertSentry (X.509/TLS), TrafficSentry, SubnetSweep e IntegrityGuard (FIM SHA-256).',
          en: 'NetSentry (concurrent TCP scan & 6 OWASP headers), LogSentinel (SSH log forensics generating ufw/iptables block scripts), CertSentry (X.509/TLS), TrafficSentry, SubnetSweep and IntegrityGuard (SHA-256 FIM).',
        },
      },
      {
        heading: { es: 'Formación SOC & Red', en: 'SOC & Network Defense' },
        text: {
          es: '540 horas de especialización en Ciberseguridad avaladas por Cisco CyberOps Associate, análisis de paquetes con Wireshark, auditoría con Nmap y políticas de cortafuegos ufw / nftables.',
          en: '540-hour Cybersecurity specialization backed by Cisco CyberOps Associate, Wireshark packet analysis, Nmap auditing and ufw / nftables firewall policy design.',
        },
      },
      {
        heading: { es: 'ISO 27001 & ISO 9001', en: 'ISO 27001 & ISO 9001' },
        text: {
          es: 'Experiencia práctica en sistemas de gestión de seguridad y calidad: recopilación de evidencias para auditorías, control de riesgos, métricas técnicas y mejora continua del SGSI.',
          en: 'Hands-on experience with security and quality management systems: audit evidence gathering, risk tracking, technical KPIs and continuous ISMS improvement.',
        },
      },
    ],
    metrics: [
      { label: { es: 'Certificación', en: 'Certification' }, value: 'Cisco CyberOps' },
      { label: { es: 'Estándares', en: 'Standards' }, value: 'ISO 27001 / 9001' },
    ],
    tags: ['HFS-Sentry', 'ufw / nftables', 'Nmap · Wireshark', 'FIM SHA-256'],
    photos: [
      {
        src: './media/hfs-sentry-netsentry.png',
        alt: { es: 'Módulo NetSentry de HFS-Sentry auditando TCP y OWASP', en: 'HFS-Sentry NetSentry TCP and OWASP audit module' },
        caption: { es: 'HFS-Sentry · NetSentry (TCP & OWASP)', en: 'HFS-Sentry · NetSentry (TCP & OWASP)' },
      },
      {
        src: './media/hfs-sentry-traffic.png',
        alt: { es: 'Módulo TrafficSentry monitorizando sockets y red', en: 'HFS-Sentry TrafficSentry live network monitor' },
        caption: { es: 'HFS-Sentry · TrafficSentry en tiempo real', en: 'HFS-Sentry · Live TrafficSentry' },
      },
    ],
  },
  {
    id: 'layer-software',
    layerIndex: 3,
    side: 'right',
    window: {
      enterStart: 0.53,
      peakStart: 0.53,
      peakEnd: 0.65,
      exitEnd: 0.65,
    },
    focusProgress: 0.58,
    keyFrame: 163,
    shortLabel: {
      es: '04 · OMNISTREAM',
      en: '04 · OMNISTREAM',
    },
    layerTag: {
      es: 'CAPA 04 · SOFTWARE & OMNISTREAM',
      en: 'LAYER 04 · SOFTWARE & OMNISTREAM',
    },
    title: {
      es: 'OmniStream y arquitectura de software',
      en: 'OmniStream & Software Engineering',
    },
    storyBlocks: [
      {
        heading: { es: 'OmniStream · App Híbrida', en: 'OmniStream · Hybrid Desktop App' },
        text: {
          es: 'Aplicación de escritorio que unifica el catálogo legal de 9 plataformas de streaming en España combinando un backend en Python con interfaz web embebida mediante puente RPC asíncrono en pywebview.',
          en: 'Desktop app unifying legal catalog availability across 9 streaming services in Spain, pairing a Python backend with an embedded web UI through an asynchronous pywebview RPC bridge.',
        },
      },
      {
        heading: { es: 'Deep Linking & Caché', en: 'Deep Linking & Indexed Cache' },
        text: {
          es: 'Caché local indexada de más de 200.000 entradas sobre TMDb/JustWatch y resolvedor determinista de protocolos URI nativos (nflx://, primevideo://) con lanzamiento en menos de 250 ms y fallback web.',
          en: 'Indexed local cache of 200k+ TMDb/JustWatch titles plus deterministic native URI protocol resolution (nflx://, primevideo://) launching under 250 ms with clean web fallback.',
        },
      },
      {
        heading: { es: 'Distribución & Ingeniería', en: 'Packaging & Engineering' },
        text: {
          es: 'Pipeline de compilación a binario ejecutable (.exe) con PyInstaller e instalador asistido, aplicando arquitectura limpia junto a experiencia en TypeScript, C# (.NET/Godot 60 FPS), Bash, PowerShell y Rust.',
          en: 'Standalone Windows binary packaging (.exe) with PyInstaller and custom installer wizard, built on clean architecture alongside TypeScript, C# (.NET/Godot 60 FPS), Bash, PowerShell and Rust.',
        },
      },
      {
        heading: { es: 'Liderazgo y operativa real', en: 'Leadership & Real Operations' },
        text: {
          es: 'Estudiante de Ingeniería Informática (UNED) con más de 8 años liderando equipos bajo alta exigencia: serenidad ante incidencias críticas, priorización y entrega fiable.',
          en: 'Computer Engineering undergraduate (UNED) with 8+ years leading high-pressure teams: calm incident handling, clear prioritization and reliable delivery.',
        },
      },
    ],
    metrics: [
      { label: { es: 'Cobertura', en: 'Coverage' }, value: '9 Plataformas' },
      { label: { es: 'Deep Link', en: 'Deep Link' }, value: '< 250 ms' },
    ],
    tags: ['OmniStream', 'Python pywebview', 'Native URIs', 'PyInstaller'],
    photos: [
      {
        src: './media/omnistream-logo.png',
        alt: { es: 'Logotipo oficial transparente de OmniStream', en: 'Official transparent OmniStream logo' },
        caption: { es: 'OmniStream · Identidad y arquitectura híbrida', en: 'OmniStream · Hybrid desktop identity' },
        fit: 'contain',
      },
      {
        src: './media/omnistream-catalog.png',
        alt: { es: 'Catálogo principal de OmniStream en ejecución', en: 'OmniStream main catalog running' },
        caption: { es: 'OmniStream · Catálogo unificado y filtros en vivo', en: 'OmniStream · Unified catalog & live filters' },
        fit: 'cover',
      },
    ],
  },
  {
    id: 'layer-ai',
    layerIndex: 4,
    side: 'left',
    window: {
      enterStart: 0.65,
      peakStart: 0.65,
      peakEnd: 0.78,
      exitEnd: 0.78,
    },
    focusProgress: 0.7,
    keyFrame: 184,
    shortLabel: {
      es: '05 · IA CUANTITATIVA',
      en: '05 · QUANT AI / ML',
    },
    layerTag: {
      es: 'CAPA 05 · ENTRENAMIENTO IA & VECTORIZACIÓN',
      en: 'LAYER 05 · AI TRAINING & VECTORIZATION',
    },
    title: {
      es: 'BotCripto IA · Algoritmos matemáticos y Machine Learning',
      en: 'BotCripto AI · Mathematical Algorithms & Machine Learning',
    },
    storyBlocks: [
      {
        heading: { es: 'Vectorización & Feature Engineering', en: 'Vectorization & Feature Engineering' },
        text: {
          es: 'Motor de entrenamiento en Python (NumPy, Pandas y Scikit-Learn) basado en cálculo matricial vectorizado sobre millones de registros OHLCV, extrayendo más de 45 variables matemáticas por vela: momentum multiescala, volatilidad realizada y entropía de volumen.',
          en: 'Python ML training engine (NumPy, Pandas, Scikit-Learn) powered by vectorized matrix math across millions of OHLCV ticks, extracting 45+ mathematical features per bar: multiscale momentum, realized volatility and volume entropy.',
        },
      },
      {
        heading: { es: 'Entrenamiento Walk-Forward', en: 'Walk-Forward Training' },
        text: {
          es: 'Modelos predictivos supervisados y clasificadores de regímenes entrenados con validación cruzada temporal Walk-Forward estrictamente fuera de muestra para erradicar el overfitting y el sesgo de anticipación (look-ahead bias).',
          en: 'Supervised predictive models and market-regime classifiers trained with strict out-of-sample Walk-Forward temporal cross-validation to eliminate overfitting and look-ahead bias.',
        },
      },
      {
        heading: { es: 'Gestión de aciertos y riesgo', en: 'Hit-Rate & Risk Mathematics' },
        text: {
          es: 'Optimización de hiperparámetros centrada en gestión estadística de aciertos, control estricto de drawdown, maximización de ratios Sharpe/Sortino y modelado realista de slippage y comisiones.',
          en: 'Hyperparameter optimization focused on statistical hit-rate management, strict drawdown caps, Sharpe/Sortino maximization and realistic slippage and fee modeling.',
        },
      },
      {
        heading: { es: 'Ejecución en tiempo real', en: 'Real-Time Execution Pipeline' },
        text: {
          es: 'Arquitectura concurrente Python + Node.js conectada por WebSockets con buffers tipados, reconexión exponencial, terminal de señales en vivo y dashboard de auditoría de rendimiento.',
          en: 'Concurrent Python + Node.js pipeline over WebSockets with typed buffers, exponential backoff, live signal terminal and performance analytics dashboard.',
        },
      },
    ],
    metrics: [
      { label: { es: 'Features IA', en: 'AI Features' }, value: '+45 Vectorizadas' },
      { label: { es: 'Validación', en: 'Validation' }, value: 'Walk-Forward · 2.41' },
    ],
    tags: ['NumPy · Pandas', 'Scikit-Learn', 'Walk-Forward ML', 'WebSockets'],
    photos: [
      {
        src: './media/botcripto-terminal.png',
        alt: { es: 'Terminal en tiempo real de BotCripto IA', en: 'BotCripto AI real-time trading terminal' },
        caption: { es: 'BotCripto IA · Terminal de inferencia y señales en vivo', en: 'BotCripto AI · Live inference & signal terminal' },
        fit: 'cover',
      },
      {
        src: './media/botcripto-dashboard.png',
        alt: { es: 'Dashboard de métricas, tasa de aciertos y riesgo en BotCripto IA', en: 'BotCripto AI hit-rate, metrics and risk dashboard' },
        caption: { es: 'BotCripto IA · Dashboard de aciertos, curva y riesgo', en: 'BotCripto AI · Hit-rate, equity & risk dashboard' },
        fit: 'cover',
      },
    ],
  },
];

export const ROOM_ZONE_LABELS: Record<string, Record<Locale, string>> = {
  intro: { es: 'ESCRITORIO PC', en: 'MAIN DESK' },
  'layer-hardware': { es: 'TALLER PCB', en: 'PCB WORKSHOP' },
  'layer-systems': { es: 'RACK HOMELAB', en: 'HOMELAB RACK' },
  'layer-security': { es: 'PUESTO SOC', en: 'SOC STATION' },
  'layer-software': { es: 'ESTACIÓN DEV', en: 'DEV STATION' },
  'layer-ai': { es: 'NODO IA LOCAL', en: 'LOCAL AI NODE' },
  'scene-blog': { es: 'BIBLIOTECA', en: 'LIBRARY' },
  'scene-track': { es: 'ESTUDIO', en: 'STUDIO WALL' },
  'scene-contact': { es: 'VENTANAL', en: 'SUNSET WINDOW' },
};

export const UI_COPY: Record<Locale, Record<string, string>> = {
  es: {
    'nav.projects': 'Proyectos',
    'nav.blog': 'Blog',
    'nav.track': 'Trayectoria',
    'nav.contact': 'Contacto',
    'intro.eyebrow': 'CARTA DE PRESENTACIÓN · SISTEMAS, CIBERSEGURIDAD & HARDWARE',
    'intro.titleLine1': 'Arquitectura completa,',
    'intro.titleLine2': 'del silicio al software.',
    'intro.p1':
      'Hola, soy Hamza El Fathi Sofyani. Me dedico a investigar la causa raíz de los problemas técnicos en lugar de aplicar parches temporales. Combino formación en Sistemas Microinformáticos y Redes (SMR), el Grado en Ingeniería Informática (UNED) y 540 h de especialización en Ciberseguridad (Cisco CyberOps Associate), además de experiencia bajo normas ISO 27001 e ISO 9001.',
    'intro.p2':
      'Respaldo mi perfil con mi propio HomeLab diario, herramientas open source desarrolladas desde cero (HFS-Sentry, AriaOS), sistemas embebidos con hardware propio (iQsense 2.0) y más de 8 años liderando equipos y operaciones bajo alta exigencia.',
    'intro.availPill': 'Incorporación inmediata',
    'intro.ctaContact': 'Contactar →',
    'intro.ctaCv': 'Descargar CV (PDF)',
    'intro.scrollCue': 'SCROLL PARA ACERCARTE A LA PANTALLA →',
    'blog.eyebrow': '06 · BLOG & WRITE-UPS DE LABORATORIO',
    'blog.title': 'Notas técnicas de HomeLab, hardening y arquitectura',
    'blog.subtitle':
      'Decisiones de diseño, comandos reales y aprendizajes prácticos de mis entornos de pruebas y herramientas propias.',
    'track.eyebrow': '07 · TRAYECTORIA, CERTIFICACIONES & STACK',
    'track.title': 'Base técnica sólida y más de 8 años liderando operaciones',
    'contact.eyebrow': '08 · CONTACTO DIRECTO & DOCUMENTACIÓN',
    'contact.title': '¿Hablamos sobre tu equipo o proyecto?',
    'contact.subtitle':
      'Disponible para incorporación inmediata en puestos de Sistemas IT, Ciberseguridad Defensiva, Infraestructura/Cloud, Python y Hardware.',
    'contact.nameLabel': 'Tu nombre',
    'contact.emailLabel': 'Tu correo',
    'contact.subjectLabel': 'Asunto',
    'contact.messageLabel': 'Mensaje',
    'contact.formHint': 'Abre tu cliente de correo pre-rellenado y copia el texto listo al portapapeles.',
    'contact.submitBtn': 'Enviar mensaje →',
    'footer.coverLetter': 'Carta (PDF)',
  },
  en: {
    'nav.projects': 'Projects',
    'nav.blog': 'Blog',
    'nav.track': 'Background',
    'nav.contact': 'Contact',
    'intro.eyebrow': 'COVER LETTER · SYSTEMS, CYBERSECURITY & HARDWARE',
    'intro.titleLine1': 'Full-stack engineering,',
    'intro.titleLine2': 'from silicon to software.',
    'intro.p1':
      'Hi, I am Hamza El Fathi Sofyani. I focus on root-cause engineering rather than quick workarounds. I combine a Systems & Networks background (SMR), a Computer Engineering degree in progress (UNED) and 540 h of Cybersecurity specialization (Cisco CyberOps Associate), alongside practical ISO 27001 and ISO 9001 compliance experience.',
    'intro.p2':
      'I back my profile with a daily virtualized & Raspberry Pi HomeLab, open-source tooling built from scratch (HFS-Sentry, AriaOS), embedded hardware systems (iQsense 2.0) and 8+ years leading teams and operations under pressure.',
    'intro.availPill': 'Available immediately',
    'intro.ctaContact': 'Get in touch →',
    'intro.ctaCv': 'Download CV (PDF)',
    'intro.scrollCue': 'SCROLL TO ZOOM INTO THE SCREEN →',
    'blog.eyebrow': '06 · TECHNICAL BLOG & LAB WRITE-UPS',
    'blog.title': 'Engineering notes on HomeLab, hardening & architecture',
    'blog.subtitle':
      'Architecture trade-offs, real commands and practical lessons from my test labs and open-source tooling.',
    'track.eyebrow': '07 · PROFILE, CERTIFICATIONS & STACK',
    'track.title': 'Strong technical foundation backed by 8+ years leading operations',
    'contact.eyebrow': '08 · DIRECT CONTACT & DOCUMENTS',
    'contact.title': 'Let’s talk about your team or project',
    'contact.subtitle':
      'Available immediately for IT Systems, Defensive Cybersecurity, Infrastructure/Cloud, Python automation and Hardware roles.',
    'contact.nameLabel': 'Your name',
    'contact.emailLabel': 'Your email',
    'contact.subjectLabel': 'Subject',
    'contact.messageLabel': 'Message',
    'contact.formHint': 'Opens a pre-filled email draft and copies your message to the clipboard.',
    'contact.submitBtn': 'Send message →',
    'footer.coverLetter': 'Cover Letter (PDF)',
  },
};
