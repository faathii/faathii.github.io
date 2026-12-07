import type { Locale } from './stageChapters';

export interface BlogArticle {
  id: string;
  date: string;
  readTime: Record<Locale, string>;
  tag: Record<Locale, string>;
  title: Record<Locale, string>;
  excerpt: Record<Locale, string>;
  paragraphs: Record<Locale, string[]>;
  codeSnippet?: {
    title: string;
    code: string;
  };
}

export interface TimelineEntry {
  period: string;
  role: Record<Locale, string>;
  org: string;
  summary: Record<Locale, string>;
}

export interface StackGroup {
  title: Record<Locale, string>;
  items: string[];
}

export const CONTACT_PROFILE = {
  name: 'Hamza El Fathi Sofyani',
  portrait: './media/hamza-portrait.jpg',
  email: 'hamzaelfathisofyani@gmail.com',
  phone: '+34 609 38 64 12',
  phoneHref: 'tel:+34609386412',
  location: {
    es: 'Ávila / Madrid, España · Remoto / Híbrido',
    en: 'Ávila / Madrid, Spain · Remote / Hybrid',
  },
  availability: {
    es: 'Disponibilidad inmediata',
    en: 'Available immediately',
  },
  github: 'https://github.com/faathii',
  linkedin: 'https://www.linkedin.com/in/hamzaelfathi/',
  cvPdf: './docs/Curriculum_Hamza_El_Fathi_Sofyani.pdf',
  coverLetterPdf: './docs/Carta_Presentacion_Hamza_Tech_General.pdf',
};

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    id: 'fim-sha256-hardening',
    date: '2026 · LAB NOTE 01',
    readTime: { es: '3 min lectura', en: '3 min read' },
    tag: { es: 'CIBERSEGURIDAD · FIM', en: 'CYBERSECURITY · FIM' },
    title: {
      es: 'Por qué una línea base SHA-256 nunca debe vivir sin firma en el mismo host',
      en: 'Why a SHA-256 FIM baseline should never sit unsigned on the same host',
    },
    excerpt: {
      es: 'Si un atacante logra root, puede alterar un archivo crítico y recalcular su hash local. Así se diseña un IntegrityGuard resistente en producción y en laboratorio.',
      en: 'If an attacker gains root, they can alter a critical file and recalculate its local hash. Here is how to harden an IntegrityGuard workflow.',
    },
    paragraphs: {
      es: [
        'Al construir IntegrityGuard dentro de HFS-Sentry apareció la pregunta clásica de arquitectura defensiva: si la línea base de hashes SHA-256 reside en el mismo servidor monitorizado, un atacante con privilegios de root puede modificar /etc/ssh/sshd_config y regenerar la baseline para ocultar su huella.',
        'La solución profesional aplica separación de planos: el host vigilado solo calcula y emite, mientras la línea base firmada (HMAC o GPG) vive fuera del host en almacenamiento solo-anexable (WORM/S3 Object Lock) o en un servidor colector aislado que realiza pull por SSH con clave restringida.',
        'Como defensa en profundidad en laboratorio, incluso en una sola máquina conviene marcar la línea base como inmutable con chattr +i, reenviar las alertas en tiempo real hacia un syslog/SIEM remoto (como Wazuh) y contrastar el manifiesto desde un host de auditoría externo.',
      ],
      en: [
        'While building IntegrityGuard inside HFS-Sentry, the classic defensive architecture question came up: if the SHA-256 baseline sits on the monitored host itself, an attacker with root privileges can modify /etc/ssh/sshd_config and regenerate the baseline to cover their tracks.',
        'The production-grade fix enforces plane separation: the monitored host only computes, while the signed baseline (HMAC/GPG) lives off-host on append-only/WORM storage or an isolated collector server pulling over a restricted SSH key.',
        'As defense in depth in a single-host lab, marking the manifest immutable with chattr +i, forwarding alerts immediately to a remote syslog/SIEM (such as Wazuh) and verifying hashes from an external audit node closes the gap.',
      ],
    },
    codeSnippet: {
      title: 'hardening-fim-check.sh',
      code: `# Verificar integridad desde un nodo auditor externo (pull, sin escribir en el host)
ssh -i ~/.ssh/fim_audit_ro audit@10.20.0.14 \\
  "sha256sum /etc/ssh/sshd_config /etc/passwd /etc/sudoers" \\
  | diff -u /srv/fim-baselines/prod-web-01.sha256 -`,
    },
  },
  {
    id: 'homelab-hardening-drills',
    date: '2026 · LAB NOTE 02',
    readTime: { es: '4 min lectura', en: '4 min read' },
    tag: { es: 'HOMELAB · SISTEMAS', en: 'HOMELAB · SYSTEMS' },
    title: {
      es: 'Mi HomeLab diario: segmentación, bastionado y simulacros reales de recuperación',
      en: 'My daily HomeLab: network segmentation, hardening and real recovery drills',
    },
    excerpt: {
      es: 'Un backup sin prueba de restauración es solo una suposición. Cómo estructuro mi laboratorio virtualizado (Windows Server + Linux + Raspberry Pi) para aprender rompiendo y recuperando.',
      en: 'An untested backup is just an assumption. How I structure my virtualized lab (Windows Server + Linux + Raspberry Pi) to learn by breaking and recovering.',
    },
    paragraphs: {
      es: [
        'En mi HomeLab combino máquinas virtuales Windows Server (Active Directory, DNS, DHCP, GPOs) y nodos Linux (Debian, Ubuntu, Kali y Arch) junto con hardware físico Raspberry Pi. El objetivo no es solo levantar servicios, sino aplicar un ciclo completo de operación y defensa.',
        'Cada laboratorio incluye segmentación básica de subredes, reglas explícitas en ufw/nftables con política deny-by-default, captura de tráfico con Wireshark y escaneos controlados con Nmap para verificar exactamente qué puertos y banners quedan expuestos.',
        'Siguiendo la disciplina de ISO 27001 e ISO 9001, documento cambios, ejecuto simulacros de restauración desde snapshots/copias externas y valido tiempos de recuperación antes de dar un servicio por estable.',
      ],
      en: [
        'My HomeLab combines Windows Server VMs (Active Directory, DNS, DHCP, GPOs) and Linux nodes (Debian, Ubuntu, Kali and Arch) alongside physical Raspberry Pi hardware. The goal is not merely spinning up services, but running a full operational and defensive lifecycle.',
        'Each exercise includes subnet segmentation, explicit ufw/nftables deny-by-default rules, Wireshark packet captures and controlled Nmap scans to verify exact exposed ports and banners.',
        'Following ISO 27001 and ISO 9001 discipline, I document changes, run restore drills from off-host snapshots/backups and verify recovery behavior before considering any setup stable.',
      ],
    },
    codeSnippet: {
      title: 'nftables-baseline.conf',
      code: `table inet filter {
  chain input {
    type filter hook input priority 0; policy drop;
    ct state established,related accept
    iif "lo" accept
    ip saddr 10.20.0.0/24 tcp dport 22 ct state new limit rate 4/minute accept
  }
}`,
    },
  },
  {
    id: 'ariaos-polkit-security-tiers',
    date: '2026 · LAB NOTE 03',
    readTime: { es: '3 min lectura', en: '3 min read' },
    tag: { es: 'LINUX · RUST · IA LOCAL', en: 'LINUX · RUST · LOCAL AI' },
    title: {
      es: 'Principio de mínimo privilegio para agentes locales: Polkit en 3 niveles en AriaOS',
      en: 'Least privilege for local AI agents: 3-tier Polkit boundaries in AriaOS',
    },
    excerpt: {
      es: 'Darle una shell con root a un LLM es una mala idea. Cómo clasificamos cada acción en read, write y privileged detrás de un daemon Rust tipado.',
      en: 'Giving an LLM a root shell is a recipe for disaster. How we classify every action into read, write and privileged behind a typed Rust daemon.',
    },
    paragraphs: {
      es: [
        'Al diseñar AriaOS (Arch Linux + Ollama local + 39 conectores JSON-RPC), el requisito número uno fue evitar que el modelo de lenguaje ejecutara comandos arbitrarios de bash sin control.',
        'Separamos el plano cognitivo del plano de ejecución: el modelo solo puede solicitar operaciones tipadas contra conectores declarativos, y el daemon en Rust (aria-daemon) clasifica cada petición en 3 niveles: read (consulta sin efectos), write (cambios reversibles con registro) y privileged (elevación explícita mediada por Polkit con confirmación humana).',
        'Esta arquitectura garantiza trazabilidad completa, cero dependencias de la nube y un comportamiento predecible incluso si el modelo genera una respuesta inesperada.',
      ],
      en: [
        'When architecting AriaOS (Arch Linux + local Ollama + 39 JSON-RPC connectors), rule number one was preventing the language model from executing arbitrary unchecked bash commands.',
        'We separated the cognitive plane from the execution plane: the model can only request typed operations against declarative connectors, while the Rust daemon (aria-daemon) enforces 3 tiers: read (side-effect free), write (logged reversible mutations) and privileged (explicit Polkit elevation requiring human approval).',
        'This guarantees full auditability, zero cloud lock-in and predictable boundaries even if the model hallucinates.',
      ],
    },
  },
];

export const CERTIFICATIONS_DATA = [
  {
    id: 'cisco-cyberops',
    image: './media/cisco-cyberops.png',
    title: 'Cisco CyberOps Associate',
    issuer: 'Cisco Networking Academy · 540 h Especialización',
    detail: {
      es: 'Monitorización SOC, análisis de intrusiones, criptografía, respuesta a incidentes y defensa de red.',
      en: 'SOC monitoring, intrusion analysis, cryptography, incident response and network defense.',
    },
  },
  {
    id: 'cisco-intro',
    image: './media/cisco-intro.png',
    title: 'Cisco Introduction to Cybersecurity',
    issuer: 'Cisco Networking Academy',
    detail: {
      es: 'Fundamentos de protección de infraestructuras, amenazas modernas y seguridad organizativa.',
      en: 'Foundations of infrastructure defense, threat landscape and organizational security.',
    },
  },
];

export const TIMELINE_DATA: TimelineEntry[] = [
  {
    period: '2025 — Actualidad',
    role: {
      es: 'Grado en Ingeniería Informática',
      en: 'B.Sc. in Computer Engineering',
    },
    org: 'UNED · Universidad Nacional de Educación a Distancia',
    summary: {
      es: 'Fundamentos de arquitectura de computadores, programación orientada a objetos, estructuras de datos, redes y sistemas operativos.',
      en: 'Computer architecture, object-oriented programming, data structures, networking and operating systems.',
    },
  },
  {
    period: '540 h · Certificado',
    role: {
      es: 'Especialización en Ciberseguridad & Estándares ISO 27001 / 9001',
      en: 'Cybersecurity Specialization & ISO 27001 / 9001 Standards',
    },
    org: 'Cisco CyberOps Associate · Experiencia SGSI / Calidad',
    summary: {
      es: 'Análisis forense, hardening, gestión de vulnerabilidades, recopilación de evidencias para auditorías, control de riesgos y mejora continua.',
      en: 'Forensics, system hardening, vulnerability tracking, audit evidence collection, risk management and continuous improvement.',
    },
  },
  {
    period: 'Titulado',
    role: {
      es: 'CFGM Sistemas Microinformáticos y Redes (SMR)',
      en: 'Vocational Degree in Microcomputer Systems & Networks (SMR)',
    },
    org: 'IES Alonso de Madrigal',
    summary: {
      es: 'Administración de sistemas Windows y Linux, montaje y diagnóstico hardware, redes locales TCP/IP, servicios DNS/DHCP y seguridad informática.',
      en: 'Windows & Linux administration, hardware diagnostics, local TCP/IP networking, DNS/DHCP services and IT security.',
    },
  },
  {
    period: '8+ años',
    role: {
      es: 'Liderazgo de Equipos y Operaciones de Alta Exigencia',
      en: 'Team Leadership & High-Pressure Operations',
    },
    org: 'Zena Alsea',
    summary: {
      es: 'Dirección de operativa diaria, resolución serena bajo presión, priorización de incidencias, coordinación de personas y cumplimiento de estándares de calidad.',
      en: 'Daily operational leadership, calm decision-making under pressure, incident prioritization, people coordination and quality compliance.',
    },
  },
];

export const STACK_GROUPS: StackGroup[] = [
  {
    title: { es: 'Sistemas & Cloud', en: 'Systems & Cloud' },
    items: ['Windows Server & AD', 'Linux (Arch / Debian / Kali)', 'Microsoft 365 & Entra ID', 'Virtualización & HomeLab', 'Docker & Git', 'Backups & Hardening'],
  },
  {
    title: { es: 'Ciberseguridad & Redes', en: 'Cybersecurity & Networks' },
    items: ['Cisco CyberOps Associate', 'ISO 27001 & ISO 9001', 'TCP/IP · VLAN · DNS · VPN', 'ufw / nftables / iptables', 'Nmap · Wireshark · OWASP', 'Log Triage & FIM SHA-256'],
  },
  {
    title: { es: 'Software & Automatización', en: 'Software & Automation' },
    items: ['Python 3 (Stdlib / ML)', 'PowerShell & Bash', 'TypeScript & HTML/CSS', 'C# (.NET / Godot)', 'Rust (Daemons / IPC)', 'JSON-RPC & REST APIs'],
  },
  {
    title: { es: 'Hardware, PCB & Edge AI', en: 'Hardware, PCB & Edge AI' },
    items: ['Raspberry Pi 5 / Linux', 'KiCad PCB (2 Capas / SMD)', 'Blender & FreeCAD Python', 'Inferencia Edge AI (<18ms)', 'systemd Daemons', 'Prototipado 3D & CNC'],
  },
];
