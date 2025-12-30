/**
 * FEEDBACK WIDGET v1.0 - MIT License
 * Lightweight feedback widget with screenshot & console logs capture.
 *
 * Usage: <script src="feedback-widget.js" data-webhook="URL" data-app="MyApp"></script>
 * Options: data-webhook, data-app, data-project-id, data-color, data-position, data-mode, data-lang
 */
(function() {
  'use strict';

  // Initialize widget instances counter
  if (!window.__FeedbackWidgetInstances) {
    window.__FeedbackWidgetInstances = 0;
    window.__FeedbackWidgetConsoleLoaded = false;
  }
  window.__FeedbackWidgetInstances++;

  // ============================================
  // Configuration
  // ============================================
  const SCRIPT = document.currentScript;
  const CONFIG = {
    webhook: SCRIPT?.getAttribute('data-webhook') || '',
    app: SCRIPT?.getAttribute('data-app') || location.hostname,
    projectId: SCRIPT?.getAttribute('data-project-id') || '',
    color: SCRIPT?.getAttribute('data-color') || '#6366f1',
    position: SCRIPT?.getAttribute('data-position') || 'bottom-right',
    mode: SCRIPT?.getAttribute('data-mode') || 'floating', // floating | tab
    lang: SCRIPT?.getAttribute('data-lang') || 'en',
    logRetention: 30,
    maxLogs: 50
  };

  // ============================================
  // Internationalization (i18n)
  // ============================================
  const i18n = {
    fr: {
      title: 'Feedback',
      titleLabel: 'Titre du problème',
      titlePlaceholder: 'Ex: Le bouton ne fonctionne pas',
      placeholder: 'Décrivez votre retour en détail...',
      screenshot: 'Capture d\'écran',
      screenshotTaking: 'Capture en cours...',
      screenshotDone: 'Capture ajoutée',
      screenshotTooBig: 'Image réduite (taille max)',
      send: 'Envoyer',
      sending: 'Envoi...',
      success: 'Merci pour votre retour !',
      error: 'Erreur, veuillez réessayer',
      errorMessageTooLong: 'Message trop long (max 5000 caractères)',
      errorTitleTooLong: 'Titre trop long (max 200 caractères)',
      close: 'Fermer',
      minimize: 'Réduire',
      hide: 'Masquer le widget',
      logsIncluded: 'Logs console inclus automatiquement',
      openFeedback: 'Ouvrir le formulaire de feedback',
      removeScreenshot: 'Supprimer la capture d\'écran'
    },
    en: {
      title: 'Feedback',
      titleLabel: 'Issue title',
      titlePlaceholder: 'Ex: Button not working',
      placeholder: 'Describe your feedback in detail...',
      screenshot: 'Screenshot',
      screenshotTaking: 'Capturing...',
      screenshotDone: 'Screenshot added',
      screenshotTooBig: 'Image resized (max size)',
      send: 'Send',
      sending: 'Sending...',
      success: 'Thanks for your feedback!',
      error: 'Error, please try again',
      errorMessageTooLong: 'Message too long (max 5000 characters)',
      errorTitleTooLong: 'Title too long (max 200 characters)',
      close: 'Close',
      minimize: 'Minimize',
      hide: 'Hide widget',
      logsIncluded: 'Console logs included automatically',
      openFeedback: 'Open feedback form',
      removeScreenshot: 'Remove screenshot'
    }
  };
  const t = i18n[CONFIG.lang] || i18n.en;

  // ============================================
  // Payload Limits
  // ============================================
  const LIMITS = {
    maxTitleLength: 200,
    maxMessageLength: 5000,
    maxScreenshotSize: 150000, // 150KB base64 - Linear description limit is 250KB
    screenshotQualities: [0.6, 0.4, 0.3, 0.2] // More aggressive compression
  };

  // ============================================
  // Console Logs Capture (shared across instances)
  // ============================================
  if (!window.__FeedbackWidgetConsoleLogs) {
    window.__FeedbackWidgetConsoleLogs = [];
  }
  if (!window.__FeedbackWidgetOriginalConsole) {
    window.__FeedbackWidgetOriginalConsole = {};
  }
  const consoleLogs = window.__FeedbackWidgetConsoleLogs;
  const originalConsole = window.__FeedbackWidgetOriginalConsole;

  function initConsoleCapture() {
    if (window.__FeedbackWidgetConsoleLoaded) return;
    window.__FeedbackWidgetConsoleLoaded = true;

    ['log', 'warn', 'error', 'info', 'debug'].forEach(level => {
      originalConsole[level] = console[level];
      console[level] = function(...args) {
        captureLog(level, args);
        originalConsole[level].apply(console, args);
      };
    });

    window.addEventListener('error', e => {
      captureLog('error', [`[Uncaught] ${e.message} at ${e.filename}:${e.lineno}`]);
    });

    window.addEventListener('unhandledrejection', e => {
      captureLog('error', [`[Promise] ${e.reason}`]);
    });
  }

  function captureLog(level, args) {
    const now = Date.now();
    const cutoff = now - (CONFIG.logRetention * 1000);
    while (consoleLogs.length && consoleLogs[0].ts < cutoff) consoleLogs.shift();
    if (consoleLogs.length >= CONFIG.maxLogs) consoleLogs.shift();

    const msg = args.map(arg => {
      try {
        if (arg instanceof Error) return `${arg.name}: ${arg.message}`;
        if (typeof arg === 'object') return JSON.stringify(arg);
        return String(arg);
      } catch { return '[Unserializable]'; }
    }).join(' ');

    consoleLogs.push({ ts: now, level, msg });
  }

  function getLogs() {
    return consoleLogs.map(l => ({
      time: new Date(l.ts).toISOString(),
      level: l.level,
      message: l.msg
    }));
  }

  // ============================================
  // Screenshot
  // ============================================
  let html2canvasLoaded = false;

  function loadHtml2Canvas() {
    return new Promise((resolve, reject) => {
      if (html2canvasLoaded || window.html2canvas) {
        html2canvasLoaded = true;
        return resolve();
      }
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';
      script.onload = () => { html2canvasLoaded = true; resolve(); };
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  async function takeScreenshot() {
    await loadHtml2Canvas();
    const widgets = document.querySelectorAll('.fw-container');
    widgets.forEach(w => w.style.visibility = 'hidden');

    try {
      const canvas = await window.html2canvas(document.body, {
        logging: false,
        useCORS: true,
        scale: Math.min(window.devicePixelRatio, 2),
        ignoreElements: el => el.classList && el.classList.contains('fw-container')
      });

      // Try different quality levels to stay under size limit
      for (const quality of LIMITS.screenshotQualities) {
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length <= LIMITS.maxScreenshotSize) {
          return { dataUrl, wasResized: quality < LIMITS.screenshotQualities[0] };
        }
      }

      // If still too large, resize canvas progressively
      let resizedCanvas = canvas;
      for (const scale of [0.5, 0.35, 0.25]) {
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = canvas.width * scale;
        tempCanvas.height = canvas.height * scale;
        const ctx = tempCanvas.getContext('2d');
        ctx.drawImage(canvas, 0, 0, tempCanvas.width, tempCanvas.height);

        const dataUrl = tempCanvas.toDataURL('image/jpeg', 0.5);
        if (dataUrl.length <= LIMITS.maxScreenshotSize) {
          return { dataUrl, wasResized: true };
        }
        resizedCanvas = tempCanvas;
      }

      // Return smallest version even if over limit
      return {
        dataUrl: resizedCanvas.toDataURL('image/jpeg', 0.4),
        wasResized: true
      };
    } finally {
      widgets.forEach(w => w.style.visibility = 'visible');
    }
  }

  // ============================================
  // Styles
  // ============================================
  function injectStyles() {
    if (window.__FeedbackWidgetStylesLoaded) return;
    window.__FeedbackWidgetStylesLoaded = true;

    const css = `
.fw-container{--fw-radius:12px;--fw-shadow:0 10px 40px rgba(0,0,0,.15);position:fixed;z-index:2147483647;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:14px;line-height:1.5;color:#1f2937}
.fw-container *,.fw-container *::before,.fw-container *::after{box-sizing:border-box}
.fw-container.fw-dismissed{display:none}
.fw-trigger-wrap{position:relative;display:inline-flex}
.fw-mode-floating .fw-trigger{width:52px;height:52px;border-radius:50%;padding:0}
.fw-mode-tab .fw-trigger{width:auto;height:auto;border-radius:8px 0 0 8px;padding:12px 8px;writing-mode:vertical-rl;text-orientation:mixed;font-size:13px;font-weight:600;color:#fff;gap:8px}
.fw-trigger{background:var(--fw-color);border:none;cursor:pointer;box-shadow:var(--fw-shadow);display:flex;align-items:center;justify-content:center;transition:transform .2s,opacity .2s}
.fw-mode-floating .fw-trigger:hover{transform:scale(1.08)}
.fw-mode-tab .fw-trigger:hover{opacity:.9}
.fw-trigger:active{transform:scale(.95)}
.fw-mode-floating .fw-trigger svg{width:22px;height:22px}
.fw-mode-tab .fw-trigger svg{width:16px;height:16px}
.fw-trigger svg{fill:#fff;flex-shrink:0}
.fw-mode-floating .fw-trigger span{display:none}
.fw-mode-tab .fw-trigger span{display:block}
.fw-trigger.fw-hidden{opacity:0;pointer-events:none;transform:scale(.5)}
.fw-dismiss{position:absolute;top:-8px;right:-8px;width:20px;height:20px;background:#ef4444;border:2px solid #fff;border-radius:50%;cursor:pointer;display:flex;align-items:center;justify-content:center;opacity:0;transform:scale(.5);transition:all .15s;z-index:1}
.fw-trigger-wrap:hover .fw-dismiss{opacity:1;transform:scale(1)}
.fw-dismiss:hover{background:#dc2626;transform:scale(1.1)!important}
.fw-dismiss svg{width:10px;height:10px;stroke:#fff;stroke-width:2.5}
.fw-panel{position:absolute;bottom:64px;width:340px;max-width:calc(100vw - 24px);background:#fff;border-radius:var(--fw-radius);box-shadow:var(--fw-shadow);opacity:0;visibility:hidden;transform:translateY(10px) scale(.95);transition:all .2s ease;overflow:hidden}
.fw-pos-right .fw-panel{right:0}
.fw-pos-left .fw-panel{left:0}
.fw-panel.fw-open{opacity:1;visibility:visible;transform:translateY(0) scale(1)}
@media(max-width:480px){.fw-panel{position:fixed;top:0;left:0;right:0;bottom:0;width:100%;max-width:100%;border-radius:0;transform:translateY(100%)}.fw-panel.fw-open{transform:translateY(0)}}
.fw-header{background:var(--fw-color);color:#fff;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;cursor:move;user-select:none;touch-action:none}
.fw-header h3{margin:0;font-size:15px;font-weight:600;display:flex;align-items:center;gap:8px}
.fw-header-actions{display:flex;gap:4px}
.fw-header-actions button{background:rgba(255,255,255,.2);border:none;width:28px;height:28px;border-radius:6px;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:background .15s}
.fw-header-actions button:hover{background:rgba(255,255,255,.3)}
.fw-header-actions svg{width:16px;height:16px;stroke:#fff;fill:none;stroke-width:2}
.fw-body{padding:16px;max-height:60vh;overflow-y:auto}
@media(max-width:480px){.fw-body{max-height:calc(100vh - 130px)}}
.fw-field-label{display:block;font-size:13px;font-weight:600;color:#374151;margin-bottom:6px}
.fw-title-input{width:100%;padding:10px 12px;border:2px solid #e5e7eb;border-radius:8px;font-family:inherit;font-size:14px;transition:border-color .15s;outline:none}
.fw-title-input:focus{border-color:var(--fw-color)}
.fw-title-input::placeholder{color:#9ca3af}
.fw-title-char-count{font-size:11px;color:#6b7280;text-align:right;margin-top:2px;margin-bottom:8px;min-height:16px}
.fw-title-char-count.fw-warning{color:#f59e0b}
.fw-title-char-count.fw-error{color:#ef4444}
.fw-message{width:100%;min-height:100px;padding:12px;border:2px solid #e5e7eb;border-radius:8px;resize:vertical;font-family:inherit;font-size:14px;transition:border-color .15s;outline:none}
.fw-message:focus{border-color:var(--fw-color)}
.fw-message::placeholder{color:#9ca3af}
.fw-screenshot-btn{width:100%;margin-top:12px;padding:10px 16px;background:#f3f4f6;border:2px dashed #d1d5db;border-radius:8px;cursor:pointer;font-size:13px;color:#6b7280;display:flex;align-items:center;justify-content:center;gap:8px;transition:all .15s}
.fw-screenshot-btn:hover{background:#e5e7eb;border-color:#9ca3af}
.fw-screenshot-btn.fw-has-screenshot{background:#ecfdf5;border-color:#10b981;border-style:solid;color:#059669}
.fw-screenshot-btn.fw-loading{opacity:.7;cursor:wait}
.fw-screenshot-btn svg{width:18px;height:18px;fill:currentColor}
.fw-preview{margin-top:8px;border-radius:6px;overflow:hidden;display:none;position:relative}
.fw-preview.fw-show{display:block}
.fw-preview img{width:100%;display:block;border-radius:6px}
.fw-preview-remove{position:absolute;top:6px;right:6px;width:24px;height:24px;background:rgba(0,0,0,.6);border:none;border-radius:50%;cursor:pointer;display:flex;align-items:center;justify-content:center}
.fw-preview-remove svg{width:12px;height:12px;stroke:#fff;stroke-width:2}
.fw-info{margin-top:12px;padding:8px 10px;background:#f0f9ff;border-radius:6px;font-size:12px;color:#0369a1;display:flex;align-items:center;gap:6px}
.fw-info svg{width:14px;height:14px;stroke:currentColor;flex-shrink:0}
.fw-footer{padding:12px 16px;background:#f9fafb;border-top:1px solid #e5e7eb}
.fw-submit{width:100%;padding:12px 20px;background:var(--fw-color);color:#fff;border:none;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;transition:opacity .15s,transform .1s}
.fw-submit:hover{opacity:.9}
.fw-submit:active{transform:scale(.98)}
.fw-submit:disabled{opacity:.5;cursor:not-allowed;transform:none}
.fw-toast{position:fixed;bottom:100px;left:50%;transform:translateX(-50%) translateY(20px);padding:12px 20px;border-radius:8px;font-size:14px;font-weight:500;opacity:0;visibility:hidden;transition:all .3s;z-index:2147483647;text-align:center;max-width:90vw}
.fw-toast.fw-show{opacity:1;visibility:visible;transform:translateX(-50%) translateY(0)}
.fw-toast.fw-success{background:#10b981;color:#fff}
.fw-toast.fw-error{background:#ef4444;color:#fff}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.fw-char-count{font-size:12px;color:#6b7280;text-align:right;margin-top:4px;min-height:18px}
.fw-char-count.fw-warning{color:#f59e0b}
.fw-char-count.fw-error{color:#ef4444}
    `;
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ============================================
  // HTML Template
  // ============================================
  function createWidget(instanceId) {
    const pos = CONFIG.position.split('-');
    const isTab = CONFIG.mode === 'tab';
    // Tab mode: stick to edge, floating: 20px margin
    const posStyle = isTab
      ? `${pos[0] === 'top' ? 'top:30%' : 'bottom:30%'};${pos[1] === 'left' ? 'left:0' : 'right:0'}`
      : `${pos[0] === 'top' ? 'top:20px' : 'bottom:20px'};${pos[1] === 'left' ? 'left:20px' : 'right:20px'}`;

    const container = document.createElement('div');
    container.id = 'fw-container-' + instanceId;
    const positionSide = pos[1] === 'left' ? 'left' : 'right';
    container.className = 'fw-container fw-mode-' + CONFIG.mode + ' fw-pos-' + positionSide;
    container.style.cssText = posStyle + ';--fw-color:' + CONFIG.color;
    container.innerHTML = `
      <div class="fw-trigger-wrap">
        <button class="fw-trigger" title="${t.title}" aria-label="${t.openFeedback}" aria-haspopup="dialog">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4V4c0-1.1-.9-2-2-2zm0 15.17L18.83 16H4V4h16v13.17zM7 9h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2z"/></svg>
          <span>${t.title}</span>
        </button>
        <button class="fw-dismiss" title="${t.hide}" aria-label="${t.hide}">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="fw-panel" role="dialog" aria-modal="true" aria-labelledby="fw-title-${instanceId}" aria-describedby="fw-info-${instanceId}">
        <div class="fw-header">
          <h3 id="fw-title-${instanceId}"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4V4c0-1.1-.9-2-2-2z"/></svg>${t.title}</h3>
          <div class="fw-header-actions" role="group" aria-label="Actions">
            <button class="fw-minimize" title="${t.minimize}" aria-label="${t.minimize}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 13H5v-2h14v2z" fill="currentColor" stroke="none"/></svg></button>
            <button class="fw-close" title="${t.close}" aria-label="${t.close}"><svg viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
          </div>
        </div>
        <div class="fw-body">
          <label for="fw-title-input-${instanceId}" class="fw-field-label">${t.titleLabel}</label>
          <input type="text" class="fw-title-input" id="fw-title-input-${instanceId}" placeholder="${t.titlePlaceholder}" aria-required="true" maxlength="${LIMITS.maxTitleLength}">
          <div class="fw-title-char-count" aria-live="polite" aria-atomic="true"></div>

          <label for="fw-message-${instanceId}" class="fw-field-label" style="margin-top: 16px;">${t.placeholder.split('...')[0]}</label>
          <textarea class="fw-message" id="fw-message-${instanceId}" placeholder="${t.placeholder}" aria-required="true" maxlength="${LIMITS.maxMessageLength}"></textarea>
          <div class="fw-char-count" aria-live="polite" aria-atomic="true"></div>
          <button class="fw-screenshot-btn" type="button" aria-describedby="fw-preview-status-${instanceId}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>
            <span>${t.screenshot}</span>
          </button>
          <span id="fw-preview-status-${instanceId}" class="fw-preview-status sr-only" aria-live="polite"></span>
          <div class="fw-preview" role="group" aria-label="Screenshot preview">
            <img class="fw-preview-img" src="" alt="Screenshot preview">
            <button class="fw-preview-remove" type="button" aria-label="${t.removeScreenshot}"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
          </div>
          <div class="fw-info" id="fw-info-${instanceId}" role="note">
            <svg viewBox="0 0 24 24" fill="none" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
            <span>${t.logsIncluded}</span>
          </div>
        </div>
        <div class="fw-footer">
          <button class="fw-submit" type="button">${t.send}</button>
        </div>
      </div>
      <div class="fw-toast" role="alert" aria-live="assertive" aria-atomic="true"></div>
    `;
    document.body.appendChild(container);
    return container;
  }

  // ============================================
  // Widget Class
  // ============================================
  class FeedbackWidget {
    constructor() {
      this.screenshot = null;
      this.isOpen = false;
      this.isDragging = false;
      this.dragOffset = { x: 0, y: 0 };

      injectStyles();
      this.container = createWidget(window.__FeedbackWidgetInstances);
      this.cacheElements();
      this.bindEvents();
    }

    cacheElements() {
      const $ = (sel) => this.container.querySelector(sel);
      this.triggerWrap = $('.fw-trigger-wrap');
      this.trigger = $('.fw-trigger');
      this.dismissBtn = $('.fw-dismiss');
      this.panel = $('.fw-panel');
      this.header = $('.fw-header');
      this.closeBtn = $('.fw-close');
      this.minimizeBtn = $('.fw-minimize');
      this.titleInput = $('.fw-title-input');
      this.titleCharCount = $('.fw-title-char-count');
      this.message = $('.fw-message');
      this.charCount = $('.fw-char-count');
      this.screenshotBtn = $('.fw-screenshot-btn');
      this.previewStatus = $('.fw-preview-status');
      this.preview = $('.fw-preview');
      this.previewImg = $('.fw-preview-img');
      this.previewRemove = $('.fw-preview-remove');
      this.submitBtn = $('.fw-submit');
      this.toast = $('.fw-toast');
    }

    bindEvents() {
      this.trigger.addEventListener('click', () => this.open());
      this.dismissBtn.addEventListener('click', (e) => { e.stopPropagation(); this.dismiss(); });
      this.closeBtn.addEventListener('click', () => this.close());
      this.minimizeBtn.addEventListener('click', () => this.close());
      this.screenshotBtn.addEventListener('click', () => this.captureScreenshot());
      this.previewRemove.addEventListener('click', () => this.removeScreenshot());
      this.submitBtn.addEventListener('click', () => this.submit());

      // Character count
      this.titleInput.addEventListener('input', () => this.updateTitleCharCount());
      this.message.addEventListener('input', () => this.updateCharCount());

      // Keyboard navigation
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && this.isOpen) this.close();
        // Focus trap
        if (e.key === 'Tab' && this.isOpen) this.handleFocusTrap(e);
      });

      // Drag (desktop)
      this.header.addEventListener('mousedown', e => this.startDrag(e));
      document.addEventListener('mousemove', e => this.drag(e));
      document.addEventListener('mouseup', () => this.endDrag());

      // Drag (mobile)
      this.header.addEventListener('touchstart', e => this.startDrag(e), { passive: false });
      document.addEventListener('touchmove', e => this.drag(e), { passive: false });
      document.addEventListener('touchend', () => this.endDrag());
    }

    open() {
      this.isOpen = true;
      this.panel.classList.add('fw-open');
      this.trigger.classList.add('fw-hidden');
      setTimeout(() => this.titleInput.focus(), 100);
    }

    close() {
      this.isOpen = false;
      this.panel.classList.remove('fw-open');
      this.trigger.classList.remove('fw-hidden');
    }

    dismiss() {
      this.close();
      this.container.classList.add('fw-dismissed');
    }

    async captureScreenshot() {
      if (this.screenshotBtn.classList.contains('fw-loading')) return;

      this.screenshotBtn.classList.add('fw-loading');
      this.screenshotBtn.querySelector('span').textContent = t.screenshotTaking;
      this.previewStatus.textContent = t.screenshotTaking;

      try {
        const result = await takeScreenshot();
        this.screenshot = result.dataUrl;
        this.previewImg.src = this.screenshot;
        this.preview.classList.add('fw-show');
        this.screenshotBtn.classList.add('fw-has-screenshot');

        const statusText = result.wasResized ? t.screenshotTooBig : t.screenshotDone;
        this.screenshotBtn.querySelector('span').textContent = statusText;
        this.previewStatus.textContent = statusText;
      } catch (err) {
        originalConsole.error('[FeedbackWidget] Screenshot error:', err);
        this.showToast(t.error, 'error');
        this.screenshotBtn.querySelector('span').textContent = t.screenshot;
        this.previewStatus.textContent = t.error;
      } finally {
        this.screenshotBtn.classList.remove('fw-loading');
      }
    }

    removeScreenshot() {
      this.screenshot = null;
      this.previewImg.src = '';
      this.preview.classList.remove('fw-show');
      this.screenshotBtn.classList.remove('fw-has-screenshot');
      this.screenshotBtn.querySelector('span').textContent = t.screenshot;
      this.previewStatus.textContent = '';
    }

    updateTitleCharCount() {
      const len = this.titleInput.value.length;
      const max = LIMITS.maxTitleLength;
      const remaining = max - len;

      if (len === 0) {
        this.titleCharCount.textContent = '';
        this.titleCharCount.className = 'fw-title-char-count';
      } else if (remaining <= 0) {
        this.titleCharCount.textContent = `0 / ${max}`;
        this.titleCharCount.className = 'fw-title-char-count fw-error';
      } else if (remaining <= 20) {
        this.titleCharCount.textContent = `${remaining} / ${max}`;
        this.titleCharCount.className = 'fw-title-char-count fw-warning';
      } else {
        this.titleCharCount.textContent = `${len} / ${max}`;
        this.titleCharCount.className = 'fw-title-char-count';
      }
    }

    updateCharCount() {
      const len = this.message.value.length;
      const max = LIMITS.maxMessageLength;
      const remaining = max - len;

      if (len === 0) {
        this.charCount.textContent = '';
        this.charCount.className = 'fw-char-count';
      } else if (remaining <= 0) {
        this.charCount.textContent = `0 / ${max}`;
        this.charCount.className = 'fw-char-count fw-error';
      } else if (remaining <= 500) {
        this.charCount.textContent = `${remaining} / ${max}`;
        this.charCount.className = 'fw-char-count fw-warning';
      } else {
        this.charCount.textContent = `${len} / ${max}`;
        this.charCount.className = 'fw-char-count';
      }
    }

    handleFocusTrap(e) {
      const focusable = this.panel.querySelectorAll(
        'button:not([disabled]), input, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    async submit() {
      const title = this.titleInput.value.trim();
      const message = this.message.value.trim();

      // Validate empty title
      if (!title) {
        this.titleInput.focus();
        this.titleInput.style.borderColor = '#ef4444';
        setTimeout(() => this.titleInput.style.borderColor = '', 2000);
        return;
      }

      // Validate title length
      if (title.length > LIMITS.maxTitleLength) {
        this.showToast(t.errorTitleTooLong, 'error');
        this.titleInput.focus();
        return;
      }

      // Validate empty message
      if (!message) {
        this.message.focus();
        this.message.style.borderColor = '#ef4444';
        setTimeout(() => this.message.style.borderColor = '', 2000);
        return;
      }

      // Validate message length
      if (message.length > LIMITS.maxMessageLength) {
        this.showToast(t.errorMessageTooLong, 'error');
        this.message.focus();
        return;
      }

      this.submitBtn.disabled = true;
      this.submitBtn.textContent = t.sending;

      // Prepare JSON payload with screenshot as base64
      const data = {
        app: CONFIG.app,
        projectId: CONFIG.projectId,
        title,
        description: message,
        logs: getLogs(),
        url: location.href,
        userAgent: navigator.userAgent,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        screen: { width: screen.width, height: screen.height },
        timestamp: new Date().toISOString(),
        language: navigator.language,
        screenshot: this.screenshot || null // data:image/jpeg;base64,... ou null
      };

      try {
        const res = await fetch(CONFIG.webhook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);

        this.showToast(t.success, 'success');
        this.reset();
        setTimeout(() => this.close(), 1500);
      } catch (err) {
        originalConsole.error('[FeedbackWidget] Submit error:', err);
        this.showToast(t.error, 'error');
      } finally {
        this.submitBtn.disabled = false;
        this.submitBtn.textContent = t.send;
      }
    }

    reset() {
      this.titleInput.value = '';
      this.titleCharCount.textContent = '';
      this.titleCharCount.className = 'fw-title-char-count';
      this.message.value = '';
      this.charCount.textContent = '';
      this.charCount.className = 'fw-char-count';
      this.removeScreenshot();
    }

    showToast(msg, type) {
      this.toast.textContent = msg;
      this.toast.className = 'fw-toast fw-show fw-' + type;
      setTimeout(() => this.toast.className = 'fw-toast', 3000);
    }

    startDrag(e) {
      if (window.innerWidth <= 480) return;
      e.preventDefault();
      this.isDragging = true;
      
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const rect = this.container.getBoundingClientRect();
      
      this.dragOffset.x = clientX - rect.left;
      this.dragOffset.y = clientY - rect.top;
      this.container.style.transition = 'none';
    }

    drag(e) {
      if (!this.isDragging) return;
      e.preventDefault();
      
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      
      let x = clientX - this.dragOffset.x;
      let y = clientY - this.dragOffset.y;
      
      const maxX = window.innerWidth - this.container.offsetWidth;
      const maxY = window.innerHeight - this.container.offsetHeight;
      x = Math.max(0, Math.min(x, maxX));
      y = Math.max(0, Math.min(y, maxY));
      
      this.container.style.left = x + 'px';
      this.container.style.top = y + 'px';
      this.container.style.right = 'auto';
      this.container.style.bottom = 'auto';
    }

    endDrag() {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.container.style.transition = '';
    }
  }

  // ============================================
  // Init
  // ============================================
  function init() {
    if (!CONFIG.webhook) {
      console.warn('[FeedbackWidget] No webhook URL. Add data-webhook attribute.');
    }
    initConsoleCapture();
    new FeedbackWidget();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
