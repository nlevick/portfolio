import { afterEach, expect, test, vi } from 'vitest';
import { initProjectVideo } from './project-video';

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

test('opening the preview requests playback and closing pauses it and restores focus', () => {
  document.body.innerHTML = `
    <button id="open-workflow" disabled>Play pathology viewer clip</button>
    <dialog class="video-dialog">
      <button>Close</button>
      <video></video>
    </dialog>
  `;
  const poster = document.querySelector<HTMLButtonElement>('#open-workflow')!;
  const dialog = document.querySelector<HTMLDialogElement>('dialog')!;
  const video = dialog.querySelector('video')!;
  Object.defineProperty(dialog, 'showModal', {
    value: () => {
      dialog.open = true;
      dialog.querySelector('button')!.focus();
    },
  });
  const play = vi.spyOn(video, 'play').mockResolvedValue(undefined);
  const pause = vi.spyOn(video, 'pause').mockImplementation(() => {});

  initProjectVideo();
  poster.click();
  expect(dialog.open).toBe(true);
  expect(play).toHaveBeenCalledOnce();

  dialog.open = false;
  dialog.dispatchEvent(new Event('close'));
  expect(pause).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(poster);
});
