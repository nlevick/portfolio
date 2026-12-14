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
