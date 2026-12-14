import { expect, test } from 'vitest';
import { assembleHtml } from './scripts/assemble-html';

const page = new DOMParser().parseFromString(assembleHtml(), 'text/html');

test('the main landmark orders Home, Work, Process, and About and the header links to each', () => {
  expect(page.querySelectorAll('main')).toHaveLength(1);
  const sections = Array.from(page.querySelectorAll('main > section'), (section) => section.id);
  expect(sections).toEqual(['top', 'work', 'process', 'about']);

  const sectionLinks = Array.from(page.querySelectorAll('.masthead a'), (link) => link.getAttribute('href'));
  expect(sectionLinks).toEqual(['./', '#work', '#process', '#about']);
});

test('project and social links go to their published destinations', () => {
  const destinations = (selector: string) =>
    Array.from(page.querySelectorAll<HTMLAnchorElement>(selector), (link) => link.href);

  expect(destinations('#pathology-viewer a')).toEqual([
    'https://github.com/nlevick/pathology-viewer-demo',
  ]);
  expect(destinations('#deckgl a')).toEqual([
    'https://nlevick.github.io/osd-deckgl-prototype/',
    'https://github.com/nlevick/osd-deckgl-prototype',
  ]);
  expect(destinations('#stock-dashboard a')).toEqual([
    'https://nlevick.github.io/stock-dashboard/',
    'https://github.com/nlevick/stock-dashboard',
  ]);
  expect(destinations('footer a')).toEqual([
    'https://github.com/nlevick',
    'https://linkedin.com/in/nathan-levick',
    'https://codepen.io/nlevick',
  ]);
});

test('Work presents one inline workflow and comparison before the dashboard', () => {
  expect(Array.from(page.querySelectorAll('#work article'), article => article.id).slice(0, 4))
    .toEqual(['pathology-viewer', 'panning', 'deckgl', 'stock-dashboard']);
  const workflow = page.querySelector<HTMLVideoElement>('#pathology-viewer video')!;
  expect(workflow.controls && workflow.playsInline).toBe(true);
  expect(workflow.autoplay).toBe(false);
  expect(workflow.getAttribute('poster')).toBe('/media/pathology-poster.webp');
  expect(workflow.getAttribute('src')).toBe('/media/pathology-workflow.webm');
  expect(page.querySelectorAll('video')).toHaveLength(3);
  expect(page.querySelectorAll('#panning .comparison video')).toHaveLength(2);
  expect(page.querySelector('#open-workflow, #open-process-case, .video-dialog, #process-case-dialog')).toBeNull();
});

test('the dashboard shows reusable controls and links to their narrow container story', () => {
  const story = page.querySelectorAll('a[href*="/storybook/"]');
  expect(story).toHaveLength(1);
  expect(story[0].getAttribute('href')).toBe(
    'https://nlevick.github.io/stock-dashboard/storybook/?path=/story/patterns-chartcontrols--narrow-container'
  );
  expect(Array.from(page.querySelectorAll('details > summary'), el => el.textContent))
    .toEqual(['Penpot design', 'Penpot design']);
  expect(Array.from(page.querySelectorAll('#controls img'), img => img.getAttribute('alt')))
    .toEqual(['Collapsed Line icon', '1W missing selection styles', 'Line icon at 18px', '1W selected']);
});

test('the inline SPY results link to the dashboard and method with no replay dialog', () => {
  expect(Array.from(page.querySelectorAll('#replay a'), a => a.getAttribute('href'))).toEqual([
    'https://nlevick.github.io/stock-dashboard/',
    'https://github.com/nlevick/stock-dashboard#simulated-live',
  ]);
  expect(Array.from(page.querySelectorAll('#replay tr'), row =>
    Array.from(row.children, cell => cell.textContent?.trim()))).toEqual([
    ['SPY', 'Per trade', 'Per refresh'],
    ['Trades received', '12,000', '12,000'],
    ['Update requests', '12,000', '361'],
    ['React commits', '12,000', '361'],
    ['Latency (p95)', '0.7 ms', '17.0 ms'],
  ]);
  expect(page.querySelectorAll('dialog')).toHaveLength(1);
  expect(page.querySelector('#stock-dashboard dialog')).toBeTruthy();
  expect(page.querySelector('#replay [aria-haspopup]')).toBeNull();
});
