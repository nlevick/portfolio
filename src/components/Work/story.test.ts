import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { assembleHtml } from '../../../scripts/assemble-html';

vi.mock('../Hero/entrance', () => ({ playEntrance: async () => {} }));

const CARD_SCROLL = 1700;
let listeners: AbortController;

beforeEach(() => {
  vi.resetModules();
  listeners = new AbortController();
  for (const target of [window, document]) {
    const addListener = target.addEventListener.bind(target);
    vi.spyOn(target, 'addEventListener').mockImplementation(
      (type: string, listener: EventListenerOrEventListenerObject) =>
        addListener(type, listener, { signal: listeners.signal })
    );
  }
  document.documentElement.innerHTML = assembleHtml();
  window.history.pushState(null, '', window.location.pathname);
  Element.prototype.scrollIntoView = vi.fn();
  HTMLImageElement.prototype.decode = () => new Promise(() => {});
  HTMLMediaElement.prototype.pause = vi.fn();
  vi.stubGlobal('scrollTo', ({ top }: ScrollToOptions) =>
    vi.stubGlobal('scrollY', top)
  );
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(prefers-reduced-motion: reduce)',
    addEventListener() {},
  }));
  for (const name of ['ResizeObserver', 'IntersectionObserver'])
    vi.stubGlobal(
      name,
      class {
        observe() {}
      }
    );
});

function turnMotionOn() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query !== '(prefers-reduced-motion: reduce)',
    addEventListener() {},
  }));
  Element.prototype.animate = () =>
    ({
      addEventListener() {},
      updatePlaybackRate() {},
      play() {},
    }) as unknown as Animation;
}

afterEach(() => {
  listeners.abort();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const find = <T extends HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;

const findCard = () => find<HTMLAnchorElement>('.card a[href="#button"]');

const pressMouse = (target: HTMLElement) => {
  target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
  target.click();
};

async function startPage(hash: string) {
  window.history.pushState(null, '', hash);
  await import('../../main');
  await vi.dynamicImportSettled();
}

function expectOpen() {
  expect(find('.story-layer').hidden).toBe(false);
  expect(find('.story-layer').hasAttribute('inert')).toBe(false);
  expect(find('.story-layer h3').textContent).toBe('A single button');
  expect(document.activeElement).toBe(find('.story-layer h3'));
  expect(find('main').hasAttribute('inert')).toBe(true);
  expect(window.location.hash).toBe('#button');
}

function expectClosedAtCard() {
  expect(find('.story-layer').hidden).toBe(true);
  expect(find('main').hasAttribute('inert')).toBe(false);
  expect(window.location.hash).toBe('#work');
  expect(document.activeElement).toBe(findCard());
}

async function openFromCard() {
  await startPage('#work');
  vi.stubGlobal('scrollY', CARD_SCROLL);
  findCard().click();
  await vi.waitFor(expectOpen);
  vi.stubGlobal('scrollY', 0);
}

test.each([
  ['Close', () => find('.story-close').click()],
  ['Back', () => window.history.back()],
  [
    'Escape',
    () =>
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })),
  ],
  ['a click on the layer edge', () => pressMouse(find('.story-scroll'))],
])(
  '%s returns to the card, and going back again does not reopen the story',
  async (_, close) => {
    await openFromCard();
    const goBack = vi.spyOn(window.history, 'back');

    pressMouse(find('.story-layer .words'));
    expect(goBack).not.toHaveBeenCalled();

    close();
    await vi.waitFor(expectClosedAtCard);
    expect(window.scrollY).toBe(CARD_SCROLL);

    window.history.back();
    await vi.waitFor(() => expect(window.location.hash).toBe(''));
    expect(find('.story-layer').hidden).toBe(true);
  }
);

test('a story opened from its address closes without leaving the site', async () => {
  await startPage('#button');
  await vi.waitFor(expectOpen);
  const goBack = vi.spyOn(window.history, 'back');

  find('.story-close').click();

  expectClosedAtCard();
  expect(goBack).not.toHaveBeenCalled();
});

test('a header link goes from the story to its section, and Back returns to the card', async () => {
  await openFromCard();

  find('.site-nav a[href="#process"]').click();
  await vi.waitFor(() => expect(window.location.hash).toBe('#process'));
  expect(find('.story-layer').hidden).toBe(true);
  expect(document.activeElement).toBe(find('#process'));

  window.history.back();
  await vi.waitFor(expectClosedAtCard);
  expect(window.scrollY).toBe(CARD_SCROLL);
});

test('a story opens from its card when its border never loads', async () => {
  turnMotionOn();
  await startPage('#work');

  find('.card a[href="#panning"]').click();
  await vi.waitFor(() =>
    expect(document.activeElement).toBe(find('.story-layer h3'))
  );
  expect(find('.story-layer').hidden).toBe(false);
  expect(find('.story-layer .study').id).toBe('panning');
});
