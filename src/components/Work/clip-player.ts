import { showButtonState } from './button-state';

type PhoneVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

function initClipPlayer(player: HTMLElement) {
  const video = player.querySelector<PhoneVideo>('video');
  const button = player.querySelector<HTMLButtonElement>('.clip-play');
  const seek = player.querySelector<HTMLInputElement>('.clip-seek');
  const fullScreen =
    player.querySelector<HTMLButtonElement>('.clip-full-screen');
  const status = player.querySelector<HTMLElement>('.clip-status');

  if (!video || !button || !seek || !fullScreen || !status) return;

  let frame = 0;

  const showTime = () => {
    const length = Number(seek.max);
    seek.value = String(video.currentTime);
    seek.style.setProperty(
      '--played',
      String(Math.min(1, video.currentTime / length))
    );
    seek.setAttribute(
      'aria-valuetext',
      `${Math.round(video.currentTime)} of ${Math.round(length)} seconds`
    );
  };

  const followVideo = () => {
    showTime();
    frame = requestAnimationFrame(followVideo);
  };

  const showState = () => {
    cancelAnimationFrame(frame);
    showTime();
    if (video.ended) showButtonState(button, 'Replay', 'replay');
    else if (video.paused) showButtonState(button, 'Play', 'play');
    else {
      showButtonState(button, 'Pause', 'pause');
      followVideo();
    }
  };

  const togglePlayback = () => {
    if (!video.paused) {
      video.pause();
      return;
    }
    status.textContent = '';
    if (video.error) video.load();
    video.play().catch(() => {});
  };

  const toggleFullScreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (document.fullscreenEnabled) void player.requestFullscreen();
    else video.webkitEnterFullscreen?.();
  };

  // On iPhone, webkitEnterFullscreen throws until the video's metadata has loaded.
  const showFullScreen = () => {
    const canEnterOnPhone =
      !!video.webkitEnterFullscreen && video.readyState > 0;
    fullScreen.hidden = !document.fullscreenEnabled && !canEnterOnPhone;
  };

  for (const type of ['play', 'pause', 'ended', 'seeked'])
    video.addEventListener(type, showState);
  video.addEventListener('loadedmetadata', () => {
    if (Number.isFinite(video.duration)) seek.max = String(video.duration);
    showTime();
    showFullScreen();
  });
  video.addEventListener('error', () => {
    video.pause();
    showState();
    status.textContent = 'The video could not play. Try pressing play again.';
  });
  video.addEventListener('click', togglePlayback);
  button.addEventListener('click', togglePlayback);
  seek.addEventListener('input', () => {
    video.preload = 'auto';
    video.currentTime = Number(seek.value);
    showTime();
  });
  fullScreen.addEventListener('click', toggleFullScreen);
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement === player)
      showButtonState(fullScreen, 'Exit full screen', 'close');
    else showButtonState(fullScreen, 'Full screen', 'full-screen');
  });

  showFullScreen();
  video.controls = false;
}

export function initClipPlayers() {
  for (const player of document.querySelectorAll<HTMLElement>('.clip-player'))
    initClipPlayer(player);
}
