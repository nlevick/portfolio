export type Place = 'opening' | 'page';

// --controls-fade in Header.css has to match, or the controls move before they have faded.
const CONTROLS_FADE = 160;

export function initHeader() {
  const root = document.documentElement;
  const masthead = document.querySelector<HTMLElement>('.masthead');
  const compactName =
    masthead?.querySelector<HTMLAnchorElement>('.compact-name');
  const nav = masthead?.querySelector<HTMLElement>('.site-nav');
  const navLinks = nav?.querySelectorAll<HTMLAnchorElement>('a');
  const hero = document.getElementById('top');
  const work = document.getElementById('work');
  const process = document.getElementById('process');
  const about = document.getElementById('about');

  if (
    !masthead ||
    !compactName ||
    !nav ||
    !navLinks?.length ||
    !hero ||
    !work ||
    !process ||
    !about
  )
    return;

  const sections = [about, process];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeSection: string | undefined;
  let requestedSection: string | undefined;
  let requestedPlace: Place | undefined;
  let hiddenAt = -Infinity;
  let frame = 0;
  let timer = 0;

  const placeCurrentMarker = () => {
    const link = nav.querySelector<HTMLAnchorElement>('[aria-current]');
    if (link)
      nav.style.setProperty(
        '--current-link-center',
        `${link.offsetLeft + link.offsetWidth / 2}px`
      );
  };

  const setActiveSection = (section: string) => {
    if (activeSection === section) return;

    for (const link of navLinks) {
      if (link.hash === section) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    activeSection = section;
    placeCurrentMarker();
  };

  const hideControls = () => {
    if (root.hasAttribute('data-controls-hidden')) return;
    if (document.activeElement === compactName)
      navLinks[0].focus({ preventScroll: true });
    compactName.setAttribute('inert', '');
    root.setAttribute('data-controls-hidden', '');
    hiddenAt = performance.now();
  };

  const showControls = (place: Place) => {
    root.dataset.place = place;
    root.removeAttribute('data-controls-hidden');
    compactName.toggleAttribute('inert', place !== 'page');
  };

  const moveControls = (place: Place | undefined) => {
    if (place === requestedPlace) return;
    requestedPlace = place;
    clearTimeout(timer);

    const isMoving =
      root.dataset.place !== undefined && root.dataset.place !== place;
    if (isMoving) hideControls();
    if (!place) return;

    const wait = hiddenAt + CONTROLS_FADE - performance.now();
    if (!isMoving || reducedMotion.matches || wait <= 0) showControls(place);
    else timer = window.setTimeout(showControls, wait, place);
  };

  const renderScrollState = () => {
    const scroll = window.scrollY;
    const heroHeight = hero.offsetHeight;
    const sectionOffset = masthead.offsetHeight + 2;
    const { scrollHeight, clientHeight } = root;
    const atPageEnd = scroll > 0 && scroll >= scrollHeight - clientHeight - 1;

    if (!root.hasAttribute('data-dive')) {
      if (scroll <= heroHeight * 0.02) moveControls('opening');
      else
        moveControls(
          work.getBoundingClientRect().top <= heroHeight * 0.2
            ? 'page'
            : undefined
        );
    }

    const current = atPageEnd
      ? about
      : (sections.find(
          (section) => section.getBoundingClientRect().top <= sectionOffset
        ) ?? (requestedPlace === 'page' ? work : undefined));
    const section = current ? `#${current.id}` : '';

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

  const sectionObserver = new ResizeObserver(scheduleRender);
  for (const section of [work, ...sections]) sectionObserver.observe(section);
  const linkObserver = new ResizeObserver(placeCurrentMarker);
  for (const link of navLinks)
    linkObserver.observe(link, { box: 'border-box' });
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
  renderScrollState();

  return {
    requestSection(section: string) {
      requestedSection = section;
      setActiveSection(section);
    },
    placeControls(place: Place | undefined) {
      if (place === requestedPlace) return;
      moveControls(place);
      scheduleRender();
    },
  };
}
