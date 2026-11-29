export function initHero() {
  const hero = document.getElementById('top');
  const wave = hero?.querySelector<HTMLElement>('.waterline');
  const waveSvg = wave?.querySelector<SVGSVGElement>(':scope > svg');
  const skyWavePosition = document.getElementById('sky-wave-position');
  const skyGrain = hero?.querySelector<HTMLCanvasElement>('.sky-grain');
  const waveToggle = wave?.querySelector<HTMLButtonElement>('.wave-toggle');

  if (!hero || !wave || !skyWavePosition || !skyGrain || !waveToggle) return;

  const paintSkyGrain = ({ width, height }: DOMRectReadOnly) => {
    if (!width || !height) return;

    const color = getComputedStyle(skyGrain).getPropertyValue('--sky-grain-rgb').trim();
    if (!color) return;

    const context = skyGrain.getContext('2d');
    if (!context) return;

    const scale = Math.min(window.devicePixelRatio, 2);
    skyGrain.width = Math.ceil(width * scale);
    skyGrain.height = Math.ceil(height * scale);
    context.scale(scale, scale);

    const brush = document.createElement('canvas');
    brush.width = brush.height = 24;
    const stamp = brush.getContext('2d');
    if (!stamp) return;

    const gradient = stamp.createRadialGradient(12, 12, 0, 12, 12, 12);
    gradient.addColorStop(0, `rgb(${color})`);
    gradient.addColorStop(0.38, `rgb(${color} / 68%)`);
    gradient.addColorStop(1, `rgb(${color} / 0)`);
    stamp.fillStyle = gradient;
    stamp.fillRect(0, 0, 24, 24);

    let seed = 6947;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const dotCount = Math.round(width * height / 800);
    for (let index = 0; index < dotCount; index++) {
      const x = random() * width;
      const y = random() * height;
      const radius = random() < 0.08 ? 1.85 + random() * 0.8 : 1 + random() * 0.58;
      const verticalRadius = radius * 1.12;
      context.globalAlpha = 0.21 + random() * 0.21;
      context.drawImage(brush, x - radius, y - verticalRadius, radius * 2, verticalRadius * 2);
    }
  };

  const alignSkyToWave = () => {
    const viewBox = waveSvg?.viewBox?.baseVal;
    const heroBox = hero.getBoundingClientRect();
    const waveBox = wave.getBoundingClientRect();
    if (!viewBox?.width || !viewBox.height || !heroBox.height) return;

    // The sky mask uses coordinates normalized to the hero box.
    const scaleX = 1 / viewBox.width;
    const scaleY = waveBox.height / heroBox.height / viewBox.height;
    const left = -viewBox.x * scaleX;
    const top = (waveBox.top - heroBox.top) / heroBox.height - viewBox.y * scaleY;
    skyWavePosition.setAttribute('transform', `matrix(${scaleX} 0 0 ${scaleY} ${left} ${top})`);
  };

  new ResizeObserver(([entry]) => paintSkyGrain(entry.contentRect)).observe(skyGrain);
  const waveObserver = new ResizeObserver(alignSkyToWave);
  waveObserver.observe(wave);
  waveObserver.observe(hero);
  alignSkyToWave();

  waveToggle.addEventListener('click', () => {
    const paused = wave.toggleAttribute('data-paused');
    const label = paused ? 'Play wave' : 'Pause wave';
    waveToggle.setAttribute('aria-label', label);
    waveToggle.title = label;
  });
  waveToggle.hidden = false;
  wave.setAttribute('data-enhanced', '');
}
