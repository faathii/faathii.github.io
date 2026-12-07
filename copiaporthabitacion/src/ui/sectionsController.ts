import type { Locale } from '../data/stageChapters';
import {
  BLOG_ARTICLES,
  CERTIFICATIONS_DATA,
  CONTACT_PROFILE,
  STACK_GROUPS,
  TIMELINE_DATA,
  type BlogArticle,
} from '../data/portfolioContent';

function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Elemento DOM no encontrado: #${id}`);
  return el as T;
}

/**
 * Controla las secciones inferiores del portfolio:
 * 01. Blog / Write-ups técnicos con lector modal
 * 02. Trayectoria, retrato, certificaciones oficiales Cisco y matriz de stack
 * 03. Contacto directo, copia de email, descargas PDF y formulario funcional
 */
export class SectionsController {
  private locale: Locale = 'es';
  private openArticle: BlogArticle | null = null;
  private readonly onModalToggle?: (isOpen: boolean) => void;

  private readonly blogGridEl = getEl<HTMLElement>('blog-grid');
  private readonly profileCardEl = getEl<HTMLElement>('profile-card');
  private readonly timelineListEl = getEl<HTMLElement>('timeline-list');
  private readonly stackGridEl = getEl<HTMLElement>('stack-grid');
  private readonly contactPanelEl = getEl<HTMLElement>('contact-panel');
  private readonly contactFormEl = getEl<HTMLFormElement>('contact-form');
  private readonly contactStatusEl = getEl<HTMLElement>('contact-form-status');

  private readonly articleModal = getEl<HTMLElement>('article-modal');
  private readonly articleMeta = getEl<HTMLElement>('article-modal-meta');
  private readonly articleTitle = getEl<HTMLElement>('article-modal-title');
  private readonly articleBody = getEl<HTMLElement>('article-modal-body');
  private readonly articleClose = getEl<HTMLButtonElement>('article-modal-close');

  constructor(options?: { onModalToggle?: (isOpen: boolean) => void }) {
    this.onModalToggle = options?.onModalToggle;
    this.bindArticleModal();
    this.bindContactForm();
    this.renderAll();
  }

  public setLocale(locale: Locale): void {
    this.locale = locale;
    this.renderAll();

    if (this.openArticle) {
      this.paintArticleModal(this.openArticle);
    }
  }

  private renderAll(): void {
    this.renderBlog();
    this.renderTrackRecord();
    this.renderContactPanel();
    this.updateFormPlaceholders();
  }

  private renderBlog(): void {
    this.blogGridEl.innerHTML = '';
    const readCta = this.locale === 'es' ? 'Leer nota completa →' : 'Read full note →';

    for (const article of BLOG_ARTICLES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'blog-card';
      btn.innerHTML = `
        <div class="blog-card__meta">
          <span class="blog-card__tag">${article.tag[this.locale]}</span>
          <span>${article.readTime[this.locale]}</span>
        </div>
        <h3 class="blog-card__title">${article.title[this.locale]}</h3>
        <p class="blog-card__excerpt">${article.excerpt[this.locale]}</p>
        <span class="blog-card__cta">${readCta}</span>
      `;
      btn.addEventListener('click', () => this.openArticleModal(article));
      this.blogGridEl.appendChild(btn);
    }
  }

  private renderTrackRecord(): void {
    const bio =
      this.locale === 'es'
        ? 'Profesional orientado a investigar la causa raíz, combinar administración de sistemas/redes con ciberseguridad defensiva y construir herramientas limpias en Python, Rust y hardware real.'
        : 'Root-cause driven technologist combining systems/network administration with defensive cybersecurity and from-scratch tooling in Python, Rust and real hardware.';

    const isoBadgeTitle = 'ISO 27001 & ISO 9001';
    const isoBadgeIssuer =
      this.locale === 'es'
        ? 'Gestión de riesgos, evidencias de auditoría y mejora continua'
        : 'Risk management, audit evidence & continuous improvement';

    this.profileCardEl.innerHTML = `
      <div class="profile-card__top">
        <img
          class="profile-portrait"
          src="${CONTACT_PROFILE.portrait}"
          alt="${CONTACT_PROFILE.name}"
          loading="lazy"
          decoding="async"
        />
        <div>
          <h3 class="profile-card__name">${CONTACT_PROFILE.name}</h3>
          <p class="profile-card__role">SMR · UNED · Cisco CyberOps</p>
        </div>
      </div>

      <p class="profile-card__bio">${bio}</p>

      <div class="certs-list">
        ${CERTIFICATIONS_DATA.map(
          (c) => `
          <div class="cert-item">
            <img class="cert-item__badge" src="${c.image}" alt="${c.title}" loading="lazy" decoding="async" />
            <div>
              <div class="cert-item__title">${c.title}</div>
              <div class="cert-item__issuer">${c.issuer}</div>
            </div>
          </div>
        `,
        ).join('')}
        <div class="cert-item">
          <div class="cert-item__badge" style="display:grid;place-items:center;border:1px solid rgba(249,115,22,0.45);border-radius:10px;font-family:var(--font-mono);font-size:0.7rem;color:var(--accent);font-weight:600;">ISO</div>
          <div>
            <div class="cert-item__title">${isoBadgeTitle}</div>
            <div class="cert-item__issuer">${isoBadgeIssuer}</div>
          </div>
        </div>
      </div>
    `;

    this.timelineListEl.innerHTML = TIMELINE_DATA.map(
      (item) => `
      <li class="timeline-item">
        <div class="timeline-item__top">
          <h3 class="timeline-item__role">${item.role[this.locale]}</h3>
          <span class="timeline-item__period">${item.period}</span>
        </div>
        <div class="timeline-item__org">${item.org}</div>
        <p class="timeline-item__summary">${item.summary[this.locale]}</p>
      </li>
    `,
    ).join('');

    this.stackGridEl.innerHTML = STACK_GROUPS.map(
      (group) => `
      <div class="stack-card">
        <h3>${group.title[this.locale]}</h3>
        <p class="stack-card__inline">${group.items.join(' · ')}</p>
      </div>
    `,
    ).join('');
  }

  private renderContactPanel(): void {
    const t =
      this.locale === 'es'
        ? {
            emailLabel: 'Email directo',
            phoneLabel: 'Teléfono',
            locLabel: 'Ubicación & Modalidad',
            copy: 'Copiar',
            copied: 'Copiado ✓',
            cvBtn: 'Descargar CV (PDF)',
            letterBtn: 'Carta Presentación (PDF)',
          }
        : {
            emailLabel: 'Direct Email',
            phoneLabel: 'Phone',
            locLabel: 'Location & Modality',
            copy: 'Copy',
            copied: 'Copied ✓',
            cvBtn: 'Download Resume (PDF)',
            letterBtn: 'Cover Letter (PDF)',
          };

    this.contactPanelEl.innerHTML = `
      <div class="contact-panel__head">
        <img
          class="contact-avatar"
          src="${CONTACT_PROFILE.portrait}"
          alt="${CONTACT_PROFILE.name}"
          loading="lazy"
          decoding="async"
        />
        <div>
          <h3 class="profile-card__name">${CONTACT_PROFILE.name}</h3>
          <span class="availability-pill">${CONTACT_PROFILE.availability[this.locale]}</span>
        </div>
      </div>

      <div class="contact-rows">
        <div class="contact-row">
          <div>
            <span class="contact-row__label">${t.emailLabel}</span>
            <a class="contact-row__value" href="mailto:${CONTACT_PROFILE.email}">${CONTACT_PROFILE.email}</a>
          </div>
          <button type="button" class="copy-btn" id="copy-email-btn">${t.copy}</button>
        </div>

        <div class="contact-row">
          <div>
            <span class="contact-row__label">${t.phoneLabel}</span>
            <a class="contact-row__value" href="${CONTACT_PROFILE.phoneHref}">${CONTACT_PROFILE.phone}</a>
          </div>
        </div>

        <div class="contact-row">
          <div>
            <span class="contact-row__label">${t.locLabel}</span>
            <span class="contact-row__value">${CONTACT_PROFILE.location[this.locale]}</span>
          </div>
        </div>
      </div>

      <div class="contact-downloads">
        <a class="btn-accent" href="${CONTACT_PROFILE.cvPdf}" download="Curriculum_Hamza_El_Fathi_Sofyani.pdf">
          ${t.cvBtn}
        </a>
        <a class="btn-subtle" href="${CONTACT_PROFILE.coverLetterPdf}" download="Carta_Presentacion_Hamza_Tech_General.pdf">
          ${t.letterBtn}
        </a>
      </div>

      <div class="contact-socials">
        <a class="btn-subtle" href="${CONTACT_PROFILE.github}" target="_blank" rel="noopener noreferrer">
          GitHub ↗
        </a>
        <a class="btn-subtle" href="${CONTACT_PROFILE.linkedin}" target="_blank" rel="noopener noreferrer">
          LinkedIn ↗
        </a>
      </div>
    `;

    const copyBtn = document.getElementById('copy-email-btn');
    copyBtn?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(CONTACT_PROFILE.email);
        copyBtn.textContent = t.copied;
        copyBtn.classList.add('is-copied');
        window.setTimeout(() => {
          copyBtn.textContent = t.copy;
          copyBtn.classList.remove('is-copied');
        }, 2200);
      } catch {
        window.location.href = `mailto:${CONTACT_PROFILE.email}`;
      }
    });
  }

  private updateFormPlaceholders(): void {
    const nameIn = document.getElementById('contact-name') as HTMLInputElement | null;
    const emailIn = document.getElementById('contact-email') as HTMLInputElement | null;
    const subjIn = document.getElementById('contact-subject') as HTMLInputElement | null;
    const msgIn = document.getElementById('contact-message') as HTMLTextAreaElement | null;

    if (this.locale === 'es') {
      if (nameIn) nameIn.placeholder = 'Laura Martínez';
      if (emailIn) emailIn.placeholder = 'laura@empresa.com';
      if (subjIn) subjIn.placeholder = 'Oportunidad en Sistemas / Ciberseguridad';
      if (msgIn) msgIn.placeholder = 'Cuéntame sobre el equipo, el puesto o el reto técnico...';
    } else {
      if (nameIn) nameIn.placeholder = 'Alex Morgan';
      if (emailIn) emailIn.placeholder = 'alex@company.com';
      if (subjIn) subjIn.placeholder = 'Systems / Cybersecurity Opportunity';
      if (msgIn) msgIn.placeholder = 'Tell me about the team, role or engineering challenge...';
    }
  }

  private bindContactForm(): void {
    this.contactFormEl.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!this.contactFormEl.checkValidity()) {
        this.contactFormEl.reportValidity();
        return;
      }

      const data = new FormData(this.contactFormEl);
      const name = String(data.get('name') ?? '').trim();
      const email = String(data.get('email') ?? '').trim();
      const subject = String(data.get('subject') ?? '').trim();
      const message = String(data.get('message') ?? '').trim();

      const formattedBody = `${message}\n\n---\n${name} (${email})`;
      const mailto = `mailto:${CONTACT_PROFILE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(formattedBody)}`;

      try {
        await navigator.clipboard.writeText(`Para: ${CONTACT_PROFILE.email}\nAsunto: ${subject}\n\n${formattedBody}`);
      } catch {
        // Clipboard opcional si el navegador restringe permisos
      }

      this.contactStatusEl.hidden = false;
      this.contactStatusEl.textContent =
        this.locale === 'es'
          ? 'Borrador abierto en tu cliente de correo y mensaje copiado al portapapeles. ¡Gracias por contactar!'
          : 'Pre-filled draft opened in your email client and copied to clipboard. Thanks for reaching out!';

      window.location.href = mailto;
      this.contactFormEl.reset();
    });
  }

  private bindArticleModal(): void {
    this.articleClose.addEventListener('click', () => this.closeArticleModal());
    this.articleModal.addEventListener('click', (e) => {
      if (e.target === this.articleModal) this.closeArticleModal();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeArticleModal();
    });
  }

  private openArticleModal(article: BlogArticle): void {
    this.openArticle = article;
    this.paintArticleModal(article);
    this.articleModal.hidden = false;
    this.onModalToggle?.(true);
    this.articleClose.focus();
  }

  private paintArticleModal(article: BlogArticle): void {
    this.articleMeta.textContent = `${article.date} · ${article.tag[this.locale]} · ${article.readTime[this.locale]}`;
    this.articleTitle.textContent = article.title[this.locale];
    this.articleClose.textContent = this.locale === 'es' ? 'ESC · Cerrar' : 'ESC · Close';

    const paragraphsHtml = article.paragraphs[this.locale].map((p) => `<p>${p}</p>`).join('');
    const codeHtml = article.codeSnippet
      ? `
        <div class="article-code">
          <div class="article-code__bar">${article.codeSnippet.title}</div>
          <pre><code>${article.codeSnippet.code.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></pre>
        </div>
      `
      : '';

    this.articleBody.innerHTML = paragraphsHtml + codeHtml;
  }

  private closeArticleModal(): void {
    if (this.articleModal.hidden) return;
    this.articleModal.hidden = true;
    this.openArticle = null;
    this.onModalToggle?.(false);
  }
}
