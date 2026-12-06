/**
 * Tarun.K Portfolio - Dynamic Resume Preview & PDF Link Integration
 * Fetches active resume configuration from FastAPI CMS with static fallback
 */

function initResumeBehaviors() {
  const viewportLink = document.querySelector('.resume-document-viewport');
  if (!viewportLink) return;

  const API_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? (window.location.port === '8000' ? '' : 'http://localhost:8000')
    : '';

  const resolveUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    if (url.startsWith('/uploads/')) return `${API_URL}${url}`;
    return url;
  };

  fetch(`${API_URL}/api/v1/resume`, { cache: 'no-store' })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((cfg) => {
      if (!cfg || !cfg.resume_url) return;

      const resolvedPdf = resolveUrl(cfg.resume_url);
      viewportLink.setAttribute('href', resolvedPdf);

      const resolvedPreview = resolveUrl(cfg.preview_image_url);
      const currentImg = viewportLink.querySelector('.resume-img-preview');
      const currentIframe = viewportLink.querySelector('.resume-pdf-preview');
      const scrim = viewportLink.querySelector('.resume-overlay-scrim');

      if (resolvedPreview) {
        if (currentIframe) currentIframe.remove();
        if (currentImg) {
          currentImg.src = resolvedPreview;
        } else {
          const img = document.createElement('img');
          img.src = resolvedPreview;
          img.alt = 'Tarun K Resume Preview';
          img.className = 'resume-img-preview';
          img.loading = 'lazy';
          viewportLink.insertBefore(img, scrim || null);
        }
      } else {
        if (currentImg) currentImg.remove();
        const iframeSrc = `${resolvedPdf}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`;
        if (currentIframe) {
          currentIframe.src = iframeSrc;
        } else {
          const iframe = document.createElement('iframe');
          iframe.src = iframeSrc;
          iframe.title = cfg.file_name || 'Resume Preview';
          iframe.className = 'resume-pdf-preview';
          iframe.loading = 'lazy';
          viewportLink.insertBefore(iframe, scrim || null);
        }
      }
    })
    .catch(() => {
      console.info('[Portfolio CMS] Using baseline static resume fallback (backend API offline or unreachable).');
    });
}

window.initResumeBehaviors = initResumeBehaviors;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initResumeBehaviors);
} else {
  initResumeBehaviors();
}
