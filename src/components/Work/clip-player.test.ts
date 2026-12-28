import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { assembleHtml } from '../../../scripts/assemble-html';
import { initClipPlayers } from './clip-player';

const page = new DOMParser().parseFromString(assembleHtml(), 'text/html');

beforeEach(() => {
  document.body.replaceChildren(page.getElementById('work')!.cloneNode(true));
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

test('the site controls replace the browser controls, then play, pause, seek, and replay', () => {
  const video = document.querySelector<HTMLVideoElement>('.clip-player video')!;
  const button = document.querySelector<HTMLButtonElement>('.clip-play')!;
  const seek = document.querySelector<HTMLInputElement>('.clip-seek')!;
  let isPaused = true;
  let hasEnded = false;
  vi.spyOn(video, 'paused', 'get').mockImplementation(() => isPaused);
  vi.spyOn(video, 'ended', 'get').mockImplementation(() => hasEnded);
  vi.spyOn(video, 'play').mockImplementation(async () => {
    isPaused = false;
    hasEnded = false;
    video.dispatchEvent(new Event('play'));
  });
  vi.spyOn(video, 'pause').mockImplementation(() => {
    isPaused = true;
    video.dispatchEvent(new Event('pause'));
  });
  expect(video.controls).toBe(true);

  initClipPlayers();
  expect(video.controls).toBe(false);

  button.click();
  expect(button.getAttribute('aria-label')).toBe('Pause');
  button.click();
  expect(button.getAttribute('aria-label')).toBe('Play');

  seek.value = '6';
  seek.dispatchEvent(new Event('input'));
  expect(video.currentTime).toBe(6);

  isPaused = true;
  hasEnded = true;
  video.dispatchEvent(new Event('ended'));
  expect(button.getAttribute('aria-label')).toBe('Replay');
  button.click();
  expect(button.getAttribute('aria-label')).toBe('Pause');
});
