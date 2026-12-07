/**
 * Tarun.K Portfolio - Modern Top-to-Bottom Page Transition & Content Swap
 * Light-grey overlay slides down, displays destination heading, then lifts upward.
 */

document.addEventListener('DOMContentLoaded', () => {
  const introScreen = document.getElementById('welcomeIntroScreen');
  const skipBtn = document.getElementById('introSkipBtn');
  const progressBar = document.getElementById('introProgressBar');
  const transitionOverlay = document.getElementById('pageTransitionOverlay') || document.getElementById('pageShiftWrapper');
  const transitionHeading = document.getElementById('transitionHeading');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- 1. Welcome Intro: "TARUN.K" ---
  if (introScreen) {
    const urlParams = new URLSearchParams(window.location.search);
    const forceIntro = urlParams.has('intro') || urlParams.has('replay');
    const hasSeenIntro = !forceIntro && sessionStorage.getItem('tarun_intro_seen');

    if (hasSeenIntro || prefersReducedMotion) {
      introScreen.classList.add('hide-intro');
      introScreen.style.display = 'none';
      document.body.classList.add('intro-complete');
    } else {
      if (progressBar) {
        setTimeout(() => { progressBar.style.width = '100%'; }, 50);
      }

      // Reveal "TARUN.K" + "DESIGN. DEVELOP. DEPLOY." directly with slide-up & fade-in
      setTimeout(() => {
        introScreen.classList.add('intro-active-2');
      }, 250);

      // Smooth dissolve into homepage at 2400ms
      setTimeout(() => {
        finishIntro();
      }, 2400);

      // Absolute safety failsafe: ensure intro NEVER blocks the page under any circumstance
      setTimeout(() => {
        if (!introScreen.classList.contains('hide-intro')) {
          finishIntro();
        }
      }, 3600);

      // Skip handlers
      if (skipBtn) {
        skipBtn.addEventListener('click', (e) => {
          e.preventDefault();
          finishIntro();
        });
      }

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !introScreen.classList.contains('hide-intro')) {
          finishIntro();
        }
      });
    }

    function finishIntro() {
      sessionStorage.setItem('tarun_intro_seen', 'true');
      if (document.activeElement && introScreen.contains(document.activeElement) && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      introScreen.classList.add('intro-fade-out');
      setTimeout(() => {
        introScreen.classList.add('hide-intro');
        introScreen.style.display = 'none';
        document.body.classList.add('intro-complete');
      }, 700);
    }
  }

  // --- 2. Replay Intro Button ---
  const replayBtn = document.getElementById('replayIntroBtn');
  if (replayBtn) {
    replayBtn.addEventListener('click', (e) => {
      e.preventDefault();
      sessionStorage.removeItem('tarun_intro_seen');
      window.location.reload();
    });
  }

  // --- 3. Modern Top-to-Bottom Page Transition with Dynamic Heading Reveal ---
  let isNavigating = false;
  let shapeGridAnimationId = null;

  function getDestinationHeading(url) {
    const cleanPath = url.split(/[?#]/)[0].toLowerCase();
    const filename = cleanPath.split('/').pop() || 'index.html';

    if (!filename || filename === 'index.html' || filename === '') {
      return { text: 'HOME.', isHome: true };
    } else if (filename.includes('project')) {
      return { text: 'PROJECTS.', isHome: false };
    } else if (filename.includes('expert')) {
      return { text: 'EXPERTISE.', isHome: false };
    } else if (filename.includes('contact')) {
      return { text: 'CONTACT.', isHome: false };
    } else if (filename.includes('about')) {
      return { text: 'ABOUT.', isHome: false };
    }

    const fallback = filename.replace(/\.html$/i, '').toUpperCase();
    return { text: fallback ? `${fallback}.` : 'HOME.', isHome: false };
  }

  function updateNavActiveStates(targetUrl) {
    const targetPath = targetUrl.split(/[?#]/)[0].split('/').pop() || 'index.html';
    const isTargetHome = targetPath === 'index.html' || targetPath === '';

    document.querySelectorAll('.nav-link, .ember-desktop-nav__item, .mobile-nav-item, .pill-nav__row, .pill-nav__item').forEach(link => {
      const href = link.getAttribute('href');
      if (!href) return;
      const linkPath = href.split(/[?#]/)[0].split('/').pop() || 'index.html';
      const isLinkHome = linkPath === 'index.html' || linkPath === '';

      if (linkPath === targetPath || (isTargetHome && isLinkHome)) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      }
    });

    if (window.__resetDesktopPill) {
      window.__resetDesktopPill();
    }
  }

  function ensureOverlayLayers(overlay) {
    if (!overlay) return;
    if (!overlay.querySelector('.transition-layer-white')) {
      const whiteLayer = document.createElement('div');
      whiteLayer.className = 'transition-layer-white';
      whiteLayer.setAttribute('aria-hidden', 'true');
      overlay.prepend(whiteLayer);
    }
    const headingWrap = overlay.querySelector('.transition-heading-wrap');
    if (headingWrap && !overlay.querySelector('.transition-layer-main')) {
      const mainLayer = document.createElement('div');
      mainLayer.className = 'transition-layer-main';
      headingWrap.parentNode.insertBefore(mainLayer, headingWrap);
      mainLayer.appendChild(headingWrap);
    }
  }

  async function performSmoothPageShift(targetUrl, pushHistory = true) {
    if (isNavigating) return;
    isNavigating = true;

    const overlay = document.getElementById('pageTransitionOverlay') || document.getElementById('pageShiftWrapper');
    const heading = document.getElementById('transitionHeading');
    ensureOverlayLayers(overlay);

    // If reduced motion is preferred or overlay missing, perform instant content swap without animation delays
    if (!overlay || prefersReducedMotion) {
      try {
        const res = await fetch(targetUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const htmlText = await res.text();
        const parser = new DOMParser();
        const newDoc = parser.parseFromString(htmlText, 'text/html');

        const currentPageContent = document.getElementById('pageContent');
        const newPageContent = newDoc.getElementById('pageContent');
        if (currentPageContent && newPageContent) {
          currentPageContent.innerHTML = newPageContent.innerHTML;
        }

        const currentHeader = document.querySelector('header');
        const newHeader = newDoc.querySelector('header');
        if (currentHeader && newHeader) {
          currentHeader.innerHTML = newHeader.innerHTML;
        }

        if (newDoc.title) document.title = newDoc.title;
        document.body.className = newDoc.body.className;

        updateNavActiveStates(targetUrl);
        if (pushHistory) history.pushState({ url: targetUrl }, '', targetUrl);
        window.scrollTo(0, 0);
        initializePageBehaviors();
      } catch (err) {
        window.location.href = targetUrl;
      } finally {
        isNavigating = false;
      }
      return;
    }

    try {
      // 1. Concurrent HTML fetch in background
      const fetchPromise = fetch(targetUrl).then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      });

      // 2. Configure destination heading
      const headingInfo = getDestinationHeading(targetUrl);
      if (heading) {
        heading.textContent = headingInfo.text;
      }

      // Reset overlay state
      overlay.classList.remove('slide-up', 'heading-visible', 'heading-exit', 'no-transition');
      overlay.classList.add('is-active', 'slide-down');

      // 3. Trigger signature blur-scale fade entrance as overlay slides down
      setTimeout(() => {
        if (isNavigating) {
          overlay.classList.add('heading-visible');
        }
      }, 220);

      // 4. Wait for white overlay to completely cover screen (850ms) and for HTML fetch to complete
      const [htmlText] = await Promise.all([
        fetchPromise,
        new Promise(r => setTimeout(r, 850))
      ]);

      const parser = new DOMParser();
      const newDoc = parser.parseFromString(htmlText, 'text/html');

      // 5. Swap DOM behind the white curtain
      const currentPageContent = document.getElementById('pageContent');
      const newPageContent = newDoc.getElementById('pageContent');
      if (currentPageContent && newPageContent) {
        currentPageContent.innerHTML = newPageContent.innerHTML;
      } else {
        const currentMain = document.querySelector('main');
        const newMain = newDoc.querySelector('main');
        if (currentMain && newMain) {
          currentMain.innerHTML = newMain.innerHTML;
          if (newMain.id) currentMain.id = newMain.id;
        }
      }

      // Update Header so brand accents, logo colors & active links match
      const currentHeader = document.querySelector('header');
      const newHeader = newDoc.querySelector('header');
      if (currentHeader && newHeader) {
        currentHeader.innerHTML = newHeader.innerHTML;
      }

      // Update page title
      if (newDoc.title) {
        document.title = newDoc.title;
      }

      // Update body theme classes
      document.body.className = newDoc.body.className;

      // Update active navigation state
      updateNavActiveStates(targetUrl);

      // Update browser history URL
      if (pushHistory) {
        history.pushState({ url: targetUrl }, '', targetUrl);
      }
      window.scrollTo(0, 0);

      // Re-initialize dynamic page behaviors
      initializePageBehaviors();

      // 6. Hold while destination heading is prominently displayed (~650ms)
      await new Promise(r => setTimeout(r, 650));

      // 7. Animate heading out and animate white overlay UPWARD to reveal destination page (~850ms)
      overlay.classList.add('heading-exit');
      overlay.classList.remove('slide-down');
      overlay.classList.add('slide-up');

      // 8. After overlay has animated upward off screen, finalize and unlock navigation
      setTimeout(() => {
        overlay.classList.remove('is-active', 'slide-up', 'heading-visible', 'heading-exit');
        isNavigating = false;
      }, 850);

    } catch (err) {
      console.warn('Navigation fallback due to fetch error:', err);
      window.location.href = targetUrl;
    }
  }

  // Intercept navigation clicks
  function attachLinkInterceptors() {
    const internalLinks = document.querySelectorAll('a[href$=".html"], a[href^="./"], a[href^="/"], a.nav-link, a.ember-desktop-nav__item, a.brand-logo, a.btn, .home-actions a, .btn-solid-white, .btn-ghost-white');
    internalLinks.forEach(link => {
      link.removeEventListener('click', handleLinkClick);
      link.addEventListener('click', handleLinkClick);
    });
  }

  function handleLinkClick(e) {
    const href = this.getAttribute('href');
    if (!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('#') || this.getAttribute('target') === '_blank' || href.endsWith('.pdf')) {
      return;
    }

    const targetBase = href.split(/[?#]/)[0].replace(/^\.\//, '');
    const currentBase = (window.location.pathname.split('/').pop() || 'index.html').replace(/^\.\//, '');
    if (targetBase === currentBase && targetBase !== '') {
      return; // Already on this page
    }

    e.preventDefault();

    // Close PillNav if open
    const pillNav = document.getElementById('pillNav');
    const pillToggle = document.getElementById('pillNavToggle');
    if (pillNav) pillNav.removeAttribute('data-open');
    if (pillToggle) pillToggle.setAttribute('aria-expanded', 'false');

    // Close legacy mobile nav if open
    const mobileNav = document.getElementById('mobileNavOverlay');
    const mobileToggle = document.getElementById('mobileToggle');
    if (mobileNav && mobileNav.classList.contains('active')) {
      mobileNav.classList.remove('active');
      if (mobileToggle) {
        mobileToggle.classList.remove('active');
        mobileToggle.setAttribute('aria-expanded', 'false');
      }
      document.body.style.overflow = '';
    }

    performSmoothPageShift(href, true);
  }

  attachLinkInterceptors();

  // Handle browser Back / Forward buttons
  window.addEventListener('popstate', () => {
    const targetUrl = window.location.pathname.split('/').pop() || 'index.html';
    performSmoothPageShift(targetUrl, false);
  });

  // --- 4. PillNav Menu Navigation (React Bits PillNav) ---
  function bindMobileMenu() {
    const pillNav = document.getElementById('pillNav');
    const pillToggle = document.getElementById('pillNavToggle');

    function closePillMenu() {
      if (pillNav) {
        pillNav.removeAttribute('data-open');
      }
      if (pillToggle) {
        pillToggle.setAttribute('aria-expanded', 'false');
      }
    }

    if (pillToggle && pillNav) {
      pillToggle.onclick = (e) => {
        e.stopPropagation();
        const isOpen = pillNav.hasAttribute('data-open');
        if (isOpen) {
          pillNav.removeAttribute('data-open');
          pillToggle.setAttribute('aria-expanded', 'false');
        } else {
          pillNav.setAttribute('data-open', '');
          pillToggle.setAttribute('aria-expanded', 'true');
        }
      };

      pillNav.querySelectorAll('.pill-nav__row').forEach(row => {
        row.addEventListener('click', closePillMenu);
      });

      document.addEventListener('click', (e) => {
        if (!pillNav.contains(e.target)) {
          closePillMenu();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          closePillMenu();
        }
      });
    }

    // Mobile Toggle and Overlay Sheet
    const mobToggle = document.getElementById('mobileToggle');
    const mobNav = document.getElementById('mobileNavOverlay');
    if (mobToggle && mobNav) {
      function closeMobileNav() {
        mobNav.classList.remove('active');
        mobToggle.classList.remove('active');
        mobToggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }

      mobToggle.onclick = (e) => {
        e.stopPropagation();
        const isOpen = mobNav.classList.toggle('active');
        mobToggle.classList.toggle('active');
        mobToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        document.body.style.overflow = isOpen ? 'hidden' : '';
      };

      mobNav.querySelectorAll('a').forEach(a => {
        a.addEventListener('click', closeMobileNav);
      });

      mobNav.onclick = (e) => {
        if (e.target === mobNav) closeMobileNav();
      };

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeMobileNav();
      });
    }
  }

  bindMobileMenu();

  // --- 5. Desktop & Tablet Navbar: Ember PillNav (ReactBits-style circle roll + spring dot) ---
  let desktopPillCleanup = null;
  let lastEmberDotX = null;
  let hasPlayedEmberMount = false;

  function initDesktopEmberPillNav(isTransition = false) {
    if (desktopPillCleanup) {
      desktopPillCleanup();
      desktopPillCleanup = null;
    }

    const nav = document.getElementById('emberDesktopNav');
    if (!nav) return;

    const bar = nav.querySelector('.ember-desktop-nav__bar');
    const list = nav.querySelector('.ember-desktop-nav__list');
    const dot = nav.querySelector('.ember-desktop-nav__dot');
    const slots = Array.from(nav.querySelectorAll('.ember-desktop-nav__slot'));
    if (!list || !slots.length) return;

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function measure() {
      slots.forEach(slot => {
        const item = slot.querySelector('.ember-desktop-nav__item');
        if (!item) return;
        const w = item.offsetWidth;
        const h = item.offsetHeight;
        if (w > 0 && h > 0) {
          const fillDiameter = Math.ceil(2 * Math.sqrt((w / 2) * (w / 2) + h * h)) + 4;
          item.style.setProperty('--pn-fill', `${fillDiameter}px`);
        }
      });
    }

    function getActiveSlot() {
      const activeItem = nav.querySelector('.ember-desktop-nav__item.active');
      return activeItem ? activeItem.closest('.ember-desktop-nav__slot') : slots[0];
    }

    function getSlotCenter(slot) {
      if (!slot || slot.offsetWidth <= 0) return null;
      return slot.offsetLeft + slot.offsetWidth / 2;
    }

    function syncDotLit() {
      const activeSlot = getActiveSlot();
      if (activeSlot && activeSlot.hasAttribute('data-hover')) {
        nav.setAttribute('data-dot-lit', '');
      } else {
        nav.removeAttribute('data-dot-lit');
      }
    }

    // 240Hz sub-stepped spring state for the active-route indicator dot
    let dotX = lastEmberDotX;
    let dotV = 0;
    let targetX = getSlotCenter(getActiveSlot());
    let rafId = 0;
    let lastTs = 0;

    const SPRING_K = 360;
    const SPRING_BOUNCE = 0.3;
    const SPRING_C = 2 * (1 - 0.5 * SPRING_BOUNCE) * Math.sqrt(SPRING_K);
    const FIXED_STEP = 1 / 240;

    function applyDot(x, velocity) {
      if (!dot || x === null || Number.isNaN(x)) return;
      const stretch = 1 + Math.min(2.2, Math.abs(velocity) / 700);
      dot.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scaleX(${stretch.toFixed(3)})`;
      dot.style.opacity = '1';
      lastEmberDotX = x;
    }

    function stepSpring(ts) {
      if (targetX === null) {
        rafId = 0;
        return;
      }
      if (!lastTs) lastTs = ts;
      let dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;

      if (dotX === null) {
        dotX = targetX;
        dotV = 0;
        applyDot(dotX, 0);
        rafId = 0;
        return;
      }

      while (dt > 0) {
        const h = Math.min(FIXED_STEP, dt);
        const accel = -SPRING_K * (dotX - targetX) - SPRING_C * dotV;
        dotV += accel * h;
        dotX += dotV * h;
        dt -= h;
      }

      if (Math.abs(dotX - targetX) < 0.08 && Math.abs(dotV) < 0.8) {
        dotX = targetX;
        dotV = 0;
        applyDot(dotX, 0);
        rafId = 0;
        lastTs = 0;
        return;
      }

      applyDot(dotX, dotV);
      rafId = requestAnimationFrame(stepSpring);
    }

    function retargetDot(immediate = false) {
      const nextTarget = getSlotCenter(getActiveSlot());
      if (nextTarget === null) {
        if (dot) dot.style.opacity = '0';
        targetX = null;
        return;
      }
      targetX = nextTarget;

      if (immediate || prefersReducedMotion || dotX === null) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        dotX = targetX;
        dotV = 0;
        lastTs = 0;
        applyDot(dotX, 0);
        return;
      }

      if (!rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(stepSpring);
      }
    }

    measure();
    syncDotLit();
    retargetDot(!isTransition);

    if (!hasPlayedEmberMount && !isTransition && !prefersReducedMotion && bar && typeof bar.animate === 'function') {
      hasPlayedEmberMount = true;
      bar.animate(
        [
          { clipPath: 'inset(0 50% 0 50% round 999px)', opacity: 0.4 },
          { clipPath: 'inset(0 0% 0 0% round 999px)', opacity: 1 }
        ],
        { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }
      );
    } else {
      hasPlayedEmberMount = true;
    }

    const slotListeners = [];
    slots.forEach(slot => {
      const onEnter = (e) => {
        if (e && e.pointerType === 'touch') return;
        slot.setAttribute('data-hover', '');
        syncDotLit();
      };
      const onLeave = (e) => {
        if (e && e.pointerType === 'touch') return;
        slot.removeAttribute('data-hover');
        syncDotLit();
      };
      slot.addEventListener('pointerenter', onEnter);
      slot.addEventListener('pointerleave', onLeave);
      slot.addEventListener('focusin', onEnter);
      slot.addEventListener('focusout', onLeave);
      slotListeners.push({ slot, onEnter, onLeave });
    });

    const onListLeave = () => {
      slots.forEach(s => s.removeAttribute('data-hover'));
      syncDotLit();
    };
    list.addEventListener('pointerleave', onListLeave);

    const onResize = () => {
      measure();
      retargetDot(true);
    };
    window.addEventListener('resize', onResize, { passive: true });

    let ro = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(() => {
        const hadZeroTarget = targetX === null;
        measure();
        retargetDot(hadZeroTarget || !rafId);
      });
      ro.observe(list);
      slots.forEach(s => ro.observe(s));
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!document.body.contains(nav)) return;
        measure();
        retargetDot(!rafId);
      }).catch(() => {});
    }

    window.__resetDesktopPill = () => {
      slots.forEach(s => s.removeAttribute('data-hover'));
      measure();
      syncDotLit();
      retargetDot(prefersReducedMotion);
    };

    desktopPillCleanup = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (ro) ro.disconnect();
      window.removeEventListener('resize', onResize);
      list.removeEventListener('pointerleave', onListLeave);
      slotListeners.forEach(({ slot, onEnter, onLeave }) => {
        slot.removeEventListener('pointerenter', onEnter);
        slot.removeEventListener('pointerleave', onLeave);
        slot.removeEventListener('focusin', onEnter);
        slot.removeEventListener('focusout', onLeave);
      });
    };
  }

  initDesktopEmberPillNav(false);

  // --- 6. Page-Specific Dynamic Re-initialization ---
  function initializePageBehaviors() {
    attachLinkInterceptors();
    bindMobileMenu();
    initDesktopEmberPillNav(true);

    // Initialize ShapeGrid if on home page
    const canvas = document.getElementById('shapegrid-canvas');
    if (canvas) {
      initShapeGrid(canvas);
    } else if (shapeGridAnimationId) {
      cancelAnimationFrame(shapeGridAnimationId);
      shapeGridAnimationId = null;
    }

    // Initialize Project Modal & Filters if on projects page
    if (typeof window.initProjectBehaviors === 'function') {
      window.initProjectBehaviors();
    }

    // Initialize Contact form if on contact page
    if (typeof window.initExpertiseBehaviors === 'function') { window.initExpertiseBehaviors(); }

    if (typeof window.initResumeBehaviors === 'function') { window.initResumeBehaviors(); }

    if (typeof window.initContactBehaviors === 'function') {
      window.initContactBehaviors();
    }
  }

  // --- 6. ShapeGrid Canvas Animation (From Reference Website) ---
  function initShapeGrid(canvas) {
    if (shapeGridAnimationId) {
      cancelAnimationFrame(shapeGridAnimationId);
      shapeGridAnimationId = null;
    }

    const ctx = canvas.getContext('2d');
    let gridOffset = 0;
    const speed = 0.35;
    let squareSize = window.innerWidth < 768 ? 50 : 75;
    const borderColor = 'rgba(255, 255, 255, 0.055)';

    function resize() {
      if (!canvas || !canvas.parentElement) return;
      const dpr = window.devicePixelRatio || 1;
      squareSize = window.innerWidth < 768 ? 50 : 75;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', resize);
    resize();

    function animate() {
      if (!document.getElementById('shapegrid-canvas')) {
        shapeGridAnimationId = null;
        return; // Halt animation loop if canvas is no longer on screen
      }

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      gridOffset += speed;
      if (gridOffset >= squareSize) gridOffset = 0;

      const cols = Math.ceil(window.innerWidth / squareSize) + 2;
      const rows = Math.ceil(window.innerHeight / squareSize) + 2;

      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1;

      for (let i = -1; i < cols; i++) {
        for (let j = -1; j < rows; j++) {
          const x = i * squareSize + gridOffset;
          const y = j * squareSize;
          ctx.strokeRect(x, y, squareSize, squareSize);
        }
      }

      // Radial Vignette
      const gradient = ctx.createRadialGradient(
        window.innerWidth / 2, window.innerHeight / 2, 0,
        window.innerWidth / 2, window.innerHeight / 2, Math.sqrt(window.innerWidth ** 2 + window.innerHeight ** 2) / 2
      );
      gradient.addColorStop(0, 'rgba(4, 5, 8, 0.2)');
      gradient.addColorStop(1, 'rgba(4, 5, 8, 0.85)');

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

      shapeGridAnimationId = requestAnimationFrame(animate);
    }

    animate();
  }

  // --- 7. Secret GTA-Style Cheat Code Listener for Admin Portal ---
  function initCheatCodePortal() {
    if (window.__cheatCodePortalBound) return;
    window.__cheatCodePortalBound = true;

    const CHEAT_CODE = 'opensesame';
    const RESET_TIMEOUT_MS = 5000;
    let buffer = '';
    let lastKeyTime = 0;

    function getAdminUrl() {
      const { protocol, hostname, port } = window.location;
      if ((hostname === 'localhost' || hostname === '127.0.0.1') && port === '3000') {
        return `${protocol}//${hostname}:3001/`;
      }
      if (port === '8000') {
        return '/admin/';
      }
      return '/admin-portal/';
    }

    function showCheatBanner(adminUrl, openedWindow) {
      const existing = document.getElementById('cheatActivatedHud');
      if (existing) existing.remove();

      const banner = document.createElement('div');
      banner.id = 'cheatActivatedHud';
      banner.setAttribute('role', 'status');
      banner.style.cssText = [
        'position:fixed',
        'top:20px',
        'left:20px',
        'z-index:99999',
        'background:rgba(10,12,18,0.94)',
        'color:#f8fafc',
        'border:1px solid rgba(16,185,129,0.55)',
        'border-left:4px solid #10b981',
        'border-radius:8px',
        'padding:12px 16px',
        'font-family:"JetBrains Mono","Plus Jakarta Sans",monospace',
        'font-size:12px',
        'letter-spacing:0.06em',
        'box-shadow:0 16px 40px rgba(0,0,0,0.55)',
        'backdrop-filter:blur(10px)',
        'display:flex',
        'flex-direction:column',
        'gap:4px',
        'transition:opacity 0.25s ease'
      ].join(';');

      const title = document.createElement('div');
      title.style.cssText = 'color:#10b981;font-weight:700;text-transform:uppercase;';
      title.textContent = 'Cheat Activated';

      const sub = document.createElement('div');
      sub.style.cssText = 'color:#cbd5e1;font-size:11px;display:flex;gap:8px;align-items:center;';
      const msg = document.createElement('span');
      msg.textContent = 'Opening Admin Portal in new tab...';
      const link = document.createElement('a');
      link.href = adminUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Open';
      link.style.cssText = 'color:#a855f7;text-decoration:underline;font-weight:600;';
      sub.appendChild(msg);
      sub.appendChild(link);

      banner.appendChild(title);
      banner.appendChild(sub);
      document.body.appendChild(banner);

      setTimeout(() => {
        banner.style.opacity = '0';
        setTimeout(() => banner.remove(), 300);
      }, openedWindow ? 2200 : 3500);
    }

    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const target = e.target;
      const tag = target && target.tagName ? target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (target && target.isContentEditable)) {
        return;
      }

      if (e.key === 'Escape') {
        buffer = '';
        return;
      }

      if (!e.key || e.key.length !== 1) return;

      const now = Date.now();
      if (now - lastKeyTime > RESET_TIMEOUT_MS) {
        buffer = '';
      }
      lastKeyTime = now;

      buffer = (buffer + e.key.toLowerCase()).slice(-CHEAT_CODE.length);
      if (buffer === CHEAT_CODE) {
        buffer = '';
        const adminUrl = getAdminUrl();
        const win = window.open(adminUrl, '_blank');
        if (win) {
          try { win.opener = null; } catch (_) {}
        }
        showCheatBanner(adminUrl, Boolean(win));
      }
    }, true);
  }

  initCheatCodePortal();

  // Initial execution of ShapeGrid if canvas present on initial load
  const homeCanvas = document.getElementById('shapegrid-canvas');
  if (homeCanvas) {
    initShapeGrid(homeCanvas);
  }
});
