import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { assembleHtml } from '../../../scripts/assemble-html';
import { initProcessComparison } from './process-comparison';

const page = new DOMParser().parseFromString(assembleHtml(), 'text/html');

beforeEach(() => {
  document.body.replaceChildren(
    page.getElementById('process')!.cloneNode(true),
    page.getElementById('process-case-dialog')!.cloneNode(true),
  );
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

function setupComparison() {
  const opener = document.querySelector<HTMLButtonElement>('#open-process-case')!;
  const dialog = document.querySelector<HTMLDialogElement>('#process-case-dialog')!;
  const comparison = dialog.querySelector<HTMLElement>('.comparison')!;
  Object.defineProperty(dialog, 'showModal', {
    value: () => {
      dialog.open = true;
      dialog.querySelector<HTMLButtonElement>('[autofocus]')!.focus();
    },
  });
  const button = comparison.querySelector<HTMLButtonElement>('.comparison-play')!;
  const progress = comparison.querySelector('progress')!;
  const status = comparison.querySelector('[role="status"]')!;
  const videos = [...comparison.querySelectorAll('video')];
  const playback = videos.map((video) => {
    vi.spyOn(video, 'ended', 'get').mockImplementation(() => video.currentTime >= progress.max);
    vi.spyOn(video, 'load').mockImplementation(() => { video.currentTime = 0; });
    return {
      readiness: vi.spyOn(video, 'readyState', 'get').mockReturnValue(HTMLMediaElement.HAVE_FUTURE_DATA),
      play: vi.spyOn(video, 'play').mockResolvedValue(undefined),
      pause: vi.spyOn(video, 'pause').mockImplementation(() => {}),
    };
  });
  initProcessComparison();
  opener.click();

  return { opener, dialog, comparison, button, progress, status, videos, playback };
}

const nextFrame = () => vi.advanceTimersByTimeAsync(17);
const label = (button: HTMLButtonElement) => button.getAttribute('aria-label');

test('the Case Study button opens the timeline and closing pauses playback and restores focus', async () => {
  const { opener, dialog, button, playback } = setupComparison();
  expect(dialog.open).toBe(true);
  expect(document.activeElement).toBe(dialog.querySelector('[autofocus]'));

  button.click();
  await nextFrame();
  expect(label(button)).toBe('Pause both videos');

  dialog.open = false;
  dialog.dispatchEvent(new Event('close'));
  for (const { pause } of playback) expect(pause).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(opener);

  opener.click();
  expect(dialog.open).toBe(true);
  expect(label(button)).toBe('Resume both videos');
  for (const { play } of playback) expect(play).toHaveBeenCalledOnce();
});

test('one control plays, pauses, resumes, and replays both clips', async () => {
  const { comparison, button, progress, videos, playback } = setupComparison();
  expect(label(button)).toBe('Play both videos');
  expect(videos.every((video) => !video.hasAttribute('src'))).toBe(true);

  playback[1].readiness.mockReturnValue(HTMLMediaElement.HAVE_NOTHING);
  button.click();
  expect(label(button)).toBe('Pause both videos');
  for (const { play } of playback) expect(play).not.toHaveBeenCalled();
  playback[1].readiness.mockReturnValue(HTMLMediaElement.HAVE_FUTURE_DATA);
  videos[1].dispatchEvent(new Event('canplay'));
  await nextFrame();
  expect(label(button)).toBe('Pause both videos');
  for (const [index, video] of videos.entries()) {
    expect(video.getAttribute('src')).toBe(video.dataset.source);
    expect(playback[index].play).toHaveBeenCalledOnce();
  }

  button.click();
  expect(label(button)).toBe('Resume both videos');
  for (const { pause } of playback) expect(pause).toHaveBeenCalledOnce();

  button.click();
  await nextFrame();
  expect(label(button)).toBe('Pause both videos');
  for (const { play } of playback) expect(play).toHaveBeenCalledTimes(2);

  videos.forEach((video) => { video.currentTime = progress.max; });
  await nextFrame();
  expect(label(button)).toBe('Replay both videos');
  expect(progress.value).toBe(progress.max);

  button.click();
  expect(videos.map((video) => video.currentTime)).toEqual([0, 0]);
  expect(progress.value).toBe(0);
  expect(comparison.hasAttribute('data-drag-held')).toBe(false);
  expect(comparison.hasAttribute('data-space-tap')).toBe(false);
  expect(comparison.hasAttribute('data-drag-free-active')).toBe(false);
  for (const { play } of playback) expect(play).toHaveBeenCalledTimes(3);
});

test('a failed start or media error stops the pair and allows retry', async () => {
  const { comparison, button, progress, status, videos, playback } = setupComparison();
  playback[1].play.mockRejectedValueOnce(new Error('Clip unavailable'));

  button.click();
  await nextFrame();
  expect(label(button)).toBe('Play both videos');
  expect(status.textContent).toContain('could not play');
  for (const { pause } of playback) expect(pause).toHaveBeenCalledOnce();

  button.click();
  await nextFrame();
  expect(label(button)).toBe('Pause both videos');
  expect(status.textContent).toBe('');

  videos.forEach((video) => { video.currentTime = 1; });
  await nextFrame();
  expect(comparison.hasAttribute('data-drag-held')).toBe(true);
  videos[0].dispatchEvent(new Event('error'));
  expect(label(button)).toBe('Play both videos');
  expect(status.textContent).toContain('could not play');
  expect(progress.value).toBe(0);
  expect(comparison.hasAttribute('data-drag-held')).toBe(false);
  expect(videos.every((video) => !video.hasAttribute('src'))).toBe(true);
  for (const { pause } of playback) expect(pause).toHaveBeenCalledTimes(2);
});

test.each(['fulfills', 'rejects'] as const)('a canceled start that %s cannot interrupt later playback', async (result) => {
  const { button, progress, status, videos, playback } = setupComparison();
  let settleStart!: () => void;
  playback[1].play.mockReturnValueOnce(new Promise<void>((resolve, reject) => {
    settleStart = result === 'fulfills'
      ? resolve
      : () => reject(new DOMException('Playback was canceled', 'AbortError'));
  }));

  button.click();
  button.click();
  expect(label(button)).toBe('Resume both videos');
  for (const { pause } of playback) expect(pause).toHaveBeenCalledOnce();
  videos.forEach((video) => { video.currentTime = 0.8; });
  await nextFrame();
  expect(progress.value).toBe(0);

  button.click();
  await nextFrame();
  settleStart();
  await nextFrame();
  expect(label(button)).toBe('Pause both videos');
  expect(status.textContent).toBe('');
  expect(progress.value).toBe(0.8);

  button.click();
  expect(label(button)).toBe('Resume both videos');
  videos.forEach((video) => { video.currentTime = 1.2; });
  await nextFrame();
  expect(progress.value).toBe(0.8);
});

test('progress and the Space cues follow the shared playback clock', async () => {
  const { comparison, button, progress, videos } = setupComparison();
  const [drag, dragFree] = videos;
  button.click();

  for (const [time, tapping, active] of [
    [0.63, false, false],
    [0.64, true, true],
    [1.02, false, true],
    [5.42, false, true],
    [5.43, true, false],
    [5.81, false, false],
  ] as const) {
    drag.currentTime = time + 0.2;
    dragFree.currentTime = time;
    await nextFrame();
    expect(drag.currentTime).toBe(time);
    expect(progress.value).toBe(time);
    expect(comparison.hasAttribute('data-space-tap')).toBe(tapping);
    expect(comparison.hasAttribute('data-drag-free-active')).toBe(active);
  }
});

test('the left button presses and releases with each drag in its own clip', async () => {
  const { comparison, button, videos } = setupComparison();
  const [drag, dragFree] = videos;
  expect(comparison.hasAttribute('data-drag-held')).toBe(false);
  button.click();

  for (const [time, held] of [
    [0.99, false],
    [1, true],
    [1.79, true],
    [1.8, false],
    [2.1, true],
    [2.9, false],
    [3.2, true],
    [3.9, false],
    [4.4, true],
    [5.1, false],
  ] as const) {
    drag.currentTime = time;
    dragFree.currentTime = time - 0.05;
    await nextFrame();
    expect(comparison.hasAttribute('data-drag-held')).toBe(held);
  }
});
