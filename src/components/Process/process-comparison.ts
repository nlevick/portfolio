const playbackControls = {
  idle: { label: 'Play both videos', icon: 'play' },
  buffering: { label: 'Pause both videos', icon: 'pause' },
  playing: { label: 'Pause both videos', icon: 'pause' },
  paused: { label: 'Resume both videos', icon: 'play' },
  ended: { label: 'Replay both videos', icon: 'replay' },
} as const;

type PlaybackState = keyof typeof playbackControls;

// Seconds where the mouse click highlight is visible in the edited clip.
const dragHoldIntervals = [
  [1, 1.8],
  [2.1, 2.9],
  [3.2, 3.9],
  [4.4, 5.1],
];
const spaceOn = 0.64;
const spaceOff = 5.43;
const keycapHighlightDuration = 0.38;
const syncTolerance = 0.11;

export function initProcessComparison() {
  const opener = document.querySelector<HTMLButtonElement>('#open-process-case');
  const dialog = document.querySelector<HTMLDialogElement>('#process-case-dialog');
  if (!opener || !dialog || typeof dialog.showModal !== 'function') return;

  const comparison = dialog.querySelector<HTMLElement>('.comparison');
  const controls = comparison?.querySelector<HTMLElement>('.comparison-controls');
  const button = controls?.querySelector<HTMLButtonElement>('.comparison-play');
  const progress = controls?.querySelector('progress');
  const status = comparison?.querySelector<HTMLElement>('.comparison-status');
  const videos = Array.from(comparison?.querySelectorAll<HTMLVideoElement>('video[data-source]') ?? []);
  const [drag, dragFree] = videos;

  if (!comparison || !controls || !button || !progress || !status || !drag || !dragFree) return;

  const icons = button.querySelectorAll<SVGElement>('[data-icon]');
  let state: PlaybackState = 'idle';
  let playbackRequest = 0;
  let frame: number | undefined;

  const setState = (next: PlaybackState) => {
    state = next;
    const { label, icon } = playbackControls[next];
    button.setAttribute('aria-label', label);
    button.title = label;
    for (const element of icons) {
      element.toggleAttribute('hidden', element.dataset.icon !== icon);
    }
  };

  const updateProgress = (time: number, dragTime = time) => {
    progress.value = time;
    const holding = dragHoldIntervals.some(([start, end]) => dragTime >= start && dragTime < end);
    comparison.toggleAttribute('data-drag-held', holding);
    const tapping = (time >= spaceOn && time < spaceOn + keycapHighlightDuration)
      || (time >= spaceOff && time < spaceOff + keycapHighlightDuration);
    comparison.toggleAttribute('data-space-tap', tapping);
    comparison.toggleAttribute('data-drag-free-active', time >= spaceOn && time < spaceOff);
  };

  const stop = (next: PlaybackState) => {
    playbackRequest += 1;
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    for (const video of videos) video.pause();
    setState(next);
  };

  const advance = () => {
    if (drag.ended && dragFree.ended) {
      updateProgress(progress.max);
      stop('ended');
      return;
    }

    const time = Math.min(drag.currentTime, dragFree.currentTime);
    const leading = drag.currentTime > dragFree.currentTime ? drag : dragFree;
    if (!leading.ended && !leading.seeking && leading.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA
        && leading.currentTime - time > syncTolerance) {
      leading.currentTime = time;
    }
    updateProgress(time, drag.currentTime);
    frame = requestAnimationFrame(advance);
  };

  const playbackFailed = () => {
    stop('idle');
    for (const video of videos) {
      video.removeAttribute('src');
      video.load();
    }
    updateProgress(0);
    status.textContent = 'The comparison could not play. Try pressing play again.';
  };

  const playWhenReady = async () => {
    if (state !== 'buffering' || videos.some((video) =>
      !video.ended && video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA
    )) return;

    const request = ++playbackRequest;
    setState('playing');
    try {
      await Promise.all(videos.map((video) => video.ended ? undefined : video.play()));
      if (request === playbackRequest) advance();
    } catch {
      if (request === playbackRequest) playbackFailed();
    }
  };

  for (const video of videos) {
    video.addEventListener('canplay', playWhenReady);
    video.addEventListener('error', playbackFailed);
  }

  button.addEventListener('click', () => {
    if (state === 'buffering' || state === 'playing') {
      stop('paused');
      return;
    }

    status.textContent = '';
    if (state === 'ended') {
      for (const video of videos) video.currentTime = 0;
      updateProgress(0);
    }

    setState('buffering');
    for (const video of videos) {
      if (!video.hasAttribute('src') && video.dataset.source) {
        video.preload = 'auto';
        video.src = video.dataset.source;
      }
    }
    void playWhenReady();
  });

  opener.addEventListener('click', () => {
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    if (state === 'playing' || state === 'buffering') stop('paused');
    opener.focus({ preventScroll: true });
  });

  controls.hidden = false;
  opener.disabled = false;
}
