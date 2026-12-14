export function initHeader() {
  const masthead = document.querySelector<HTMLElement>('.masthead');
  const identity = masthead?.querySelector<HTMLElement>('.hero-identity');
  const heroName = identity?.querySelector<HTMLElement>('.hero-name');
  const tagline = identity?.querySelector<HTMLElement>('.tagline');
  const compactName = masthead?.querySelector<HTMLAnchorElement>('.compact-name');
  const navLinks = masthead?.querySelectorAll<HTMLAnchorElement>('.site-nav a');
  const hero = document.getElementById('top');
  const work = document.getElementById('work');
  const process = document.getElementById('process');
  const about = document.getElementById('about');
  const marker = document.getElementById('waterline-marker');

  if (!masthead || !identity || !heroName || !tagline || !compactName || !navLinks?.length
      || !hero || !work || !process || !about || !marker) return;

  const sections = [about, work, process];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value: number) => Math.min(1, Math.max(0, value));
  let activeSection: string | undefined;
  let requestedSection: string | undefined;
  let frame = 0;

  const setActiveSection = (section: string) => {
    if (activeSection === section) return;

    for (const link of navLinks) {
      if (link.hash === section) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    activeSection = section;
  };

  const renderScrollState = () => {
    const heroHeight = hero.offsetHeight;
    const headerHeight = masthead.offsetHeight;
    const waveTop = marker.getBoundingClientRect().top;
    const compactAt = Math.min(250, heroHeight * 0.34);
    const reducedMotionCompactAt = 60;
    const navTravel = Math.min(190, heroHeight * 0.24);
    const surfaceRevealStart = headerHeight + 150;
    const surfaceRevealDistance = 270;
    const scroll = window.scrollY;
    const fade = reducedMotion.matches
      ? Number(scroll >= reducedMotionCompactAt)
      : clamp(scroll / compactAt);
    const navProgress = reducedMotion.matches
      ? fade
      : clamp((scroll - compactAt) / navTravel);
    const surfaceReveal = reducedMotion.matches
      ? Number(waveTop <= headerHeight)
      : clamp((surfaceRevealStart - waveTop) / surfaceRevealDistance);
    const sectionOffset = headerHeight + 2;
    const { scrollHeight, clientHeight } = document.documentElement;
    const atPageEnd = scroll > 0 && scroll >= scrollHeight - clientHeight - 1;
    const current = atPageEnd
      ? about
      : sections.find((section) => section.getBoundingClientRect().top <= sectionOffset);
    const section = current ? `#${current.id}` : '';

    masthead.style.setProperty('--hero-visibility', String(1 - fade));
    masthead.style.setProperty('--nav-progress', String(navProgress));
    masthead.style.setProperty('--surface-visibility', String(surfaceReveal));

    const navSettled = navProgress === 1;
    masthead.toggleAttribute('data-nav-settled', navSettled);
    if (!navSettled && document.activeElement === compactName) {
      navLinks[0].focus({ preventScroll: true });
    }
    compactName.toggleAttribute('inert', !navSettled);

    setActiveSection(requestedSection ?? section);
    if (requestedSection === section) requestedSection = undefined;
  };

  const scheduleRender = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      renderScrollState();
    });
  };

  const fitHeroName = () => {
    heroName.style.removeProperty('--name-scale');
    const targetWidth = tagline.getBoundingClientRect().width;
    const nameWidth = heroName.getBoundingClientRect().width;
    if (!targetWidth || !nameWidth) return;

    const fontSize = parseFloat(getComputedStyle(heroName).fontSize);
    heroName.style.setProperty('--name-size', `${fontSize * targetWidth / nameWidth}px`);
    // Browser layout can round the new width even when the font size is proportional.
    heroName.style.setProperty('--name-scale', String(targetWidth / heroName.getBoundingClientRect().width));
  };

  const measureIdentity = () => {
    fitHeroName();
    masthead.style.setProperty('--hero-identity-height', `${identity.offsetHeight}px`);
    scheduleRender();
  };

  const sectionObserver = new ResizeObserver(scheduleRender);
  for (const section of sections) sectionObserver.observe(section);
  new ResizeObserver(measureIdentity).observe(tagline);
  for (const link of [compactName, ...navLinks]) {
    link.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.altKey
          || event.ctrlKey || event.metaKey || event.shiftKey) return;

      if (link === compactName) {
        event.preventDefault();
        const { hash, pathname, search } = window.location;
        if (hash) window.history.pushState(null, '', pathname + search);
        window.scrollTo({ top: 0 });
      }

      requestedSection = link.hash;
      setActiveSection(requestedSection);
    });
  }
  document.addEventListener('scrollend', () => {
    requestedSection = undefined;
    scheduleRender();
  });
  window.addEventListener('scroll', scheduleRender, { passive: true });
  window.addEventListener('resize', scheduleRender);
  window.addEventListener('pageshow', scheduleRender);
  window.addEventListener('hashchange', () => {
    if (window.location.hash !== requestedSection) requestedSection = undefined;
    scheduleRender();
  });
  reducedMotion.addEventListener('change', scheduleRender);
  masthead.setAttribute('data-enhanced', '');
  measureIdentity();
  renderScrollState();
}
