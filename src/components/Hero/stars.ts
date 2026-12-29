import { clamp, ease } from '../../easing';

const mix = (from: number, to: number, amount: number) =>
  from + (to - from) * amount;

type Point = [x: number, y: number];
type Scene = {
  size: Point;
  heart: Point;
  orbit: Point;
  unit: number;
  reach: number;
  sweep: [Point, Point, Point, Point];
  thickness: [start: number, middle: number, end: number];
  cluster: Point;
  fade: [start: number, end: number];
  dust: number;
  mid: number;
  bright: number;
  apart: number;
};
type Star = {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  need: number;
  near: number;
  pace: number;
  sway: number;
  carry: number;
  beat: number;
  drift: number;
  beatPhase: number;
  driftPhase: number;
  sprite?: Sprite;
};
type Motion = {
  travel: number;
  lift: number;
  part: number;
  isOnTrip: boolean;
};
type Frame = {
  time: number;
  travel: number;
  lift: number;
  clearing: number;
  spread: number;
};
type Sky = {
  columns: number;
  rows: number;
  base: Float32Array;
  gain: Float32Array;
  sweep: Float32Array;
  heart: Float32Array;
  calm: Float32Array;
};
type Sprite = { canvas: HTMLCanvasElement; half: number };

export type SceneName = 'phone' | 'desktop' | 'wide';

const TAU = 2 * Math.PI;
const WAVE_HEIGHT = 85;
const WAVE_PERIOD = 10;
const WAVE_CARRY = 0.25;
const WAVE_LIGHT = 0.55;
const STAR_SPEED = 6;
const STAR_SWAY = 7;
const CORAL_LAP = 50;
const CORAL_BOB = 24;
const CORAL_NEAR = 0.85;
const CORAL_RISE = 0.2;
const GLOW_RISE = 0.2;
const FIELD_EDGE = 20;

const GRID = 4;
const PAD = 80;
const EDGE = 24;
const GLOW_CELL = 12;
const GROUPS = 10;
const GLOW_REST = 3;
const GLOW_STRENGTH = 1.7;
const SPRITE_SCALE = 3;
const REST_PIXELS = 2;
const TRIP_PIXELS = 1;

// The object-position of .sky in Hero.css has to match, or the stars jump when they start.
const FOCUS_X = 0.69;
const CROP_Y = 0.6;

const scenes: Record<SceneName, Scene> = {
  desktop: {
    size: [1100, 810],
    heart: [760, 262],
    orbit: [180, 70],
    unit: 1,
    reach: 1,
    sweep: [
      [-90, 345],
      [300, 610],
      [640, 90],
      [1190, 235],
    ],
    thickness: [50, 76, 50],
    cluster: [120, 62],
    fade: [455, 545],
    dust: 0.00525,
    mid: 0.0026,
    bright: 60,
    apart: 27,
  },
  wide: {
    size: [1440, 900],
    heart: [1000, 288],
    orbit: [226, 80],
    unit: 1.2,
    reach: 1.2,
    sweep: [
      [-118, 380],
      [393, 672],
      [838, 98],
      [1558, 260],
    ],
    thickness: [56, 86, 57],
    cluster: [148, 70],
    fade: [478, 566],
    dust: 0.00475,
    mid: 0.0023,
    bright: 82,
    apart: 31,
  },
  phone: {
    size: [390, 844],
    heart: [240, 180],
    orbit: [92, 38],
    unit: 0.757,
    reach: 0.56,
    sweep: [
      [-60, 325],
      [115, 405],
      [205, 55],
      [450, 115],
    ],
    thickness: [27, 42, 30],
    cluster: [58, 34],
    fade: [285, 360],
    dust: 0.00425,
    mid: 0.0021,
    bright: 20,
    apart: 24,
  },
};

const pickRandom = (index: number, salt: number) => {
  let hash = (Math.imul(index, 374761393) + Math.imul(salt, 668265263)) | 0;
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
};

const cloudWaves = Array.from({ length: 13 }, (_, index) => {
  const frequency = 1 + index / 2;
  const angle = pickRandom(index, 8) * TAU;
  return {
    x: Math.cos(angle) * frequency,
    y: Math.sin(angle) * frequency,
    phase: pickRandom(index, 9) * TAU,
    weight: 1 / frequency ** 0.7,
  };
});
const cloudTotal =
  cloudWaves.reduce((sum, { weight }) => sum + weight, 0) * 0.62;

function measureCloud({ unit }: Scene, x: number, y: number) {
  let sum = 0;
  for (const wave of cloudWaves) {
    sum +=
      wave.weight *
      Math.sin((wave.x * x + wave.y * y) / unit / 210 + wave.phase);
  }
  return clamp(0.5 + (0.62 * sum) / cloudTotal);
}

function traceSweep({ sweep: [a, b, c, d] }: Scene) {
  return Array.from({ length: 161 }, (_, index): Point => {
    const t = index / 160;
    const u = 1 - t;
    const blend = (axis: 0 | 1) =>
      u ** 3 * a[axis] +
      3 * u * u * t * b[axis] +
      3 * u * t * t * c[axis] +
      t ** 3 * d[axis];
    return [blend(0), blend(1)];
  });
}

function measureThickness(
  { thickness: [start, middle, end] }: Scene,
  along: number
) {
  return along < 0.62
    ? mix(start, middle, ease(0, 0.62, along))
    : mix(middle, end, ease(0.62, 1, along));
}

const tiltCosine = Math.cos(-0.3);
const tiltSine = Math.sin(-0.3);

const measureCrest = ({ size: [width] }: Scene, x: number, time: number) =>
  Math.cos(TAU * (x / width / 1.17 - time / WAVE_PERIOD));

const measureLift = (scene: Scene, x: number, time: number) => {
  const counter = Math.cos(
    TAU * ((x / scene.size[0] / 1.17) * 1.6 + (time / WAVE_PERIOD) * 0.75) + 1.3
  );
  return (
    ((-WAVE_HEIGHT * scene.reach) / 2) *
    (measureCrest(scene, x, time) + 0.28 * counter)
  );
};

function tabulateClouds(
  { unit }: Scene,
  axis: 'x' | 'y',
  start: number,
  count: number
) {
  const sines = new Float64Array(count * cloudWaves.length);
  const cosines = new Float64Array(sines.length);
  for (let at = 0; at < sines.length; at++) {
    const wave = cloudWaves[at % cloudWaves.length];
    const angle =
      (wave[axis] * (start + Math.floor(at / cloudWaves.length) * GRID)) /
      unit /
      210;
    sines[at] = Math.sin(axis === 'x' ? angle + wave.phase : angle);
    cosines[at] = Math.cos(axis === 'x' ? angle + wave.phase : angle);
  }
  return { sines, cosines };
}

function mapSky(scene: Scene, path: Point[]): Sky {
  const {
    size: [width],
    heart,
    cluster,
    fade,
  } = scene;
  const columns = Math.ceil((width + 2 * EDGE) / GRID) + 1;
  const rows = Math.ceil((fade[1] + 2 * PAD) / GRID) + 1;
  const makeGrid = () => new Float32Array(columns * rows);
  const sky: Sky = {
    columns,
    rows,
    base: makeGrid(),
    gain: makeGrid(),
    sweep: makeGrid(),
    heart: makeGrid(),
    calm: makeGrid(),
  };
  const pathX = Float64Array.from(path, ([x]) => x);
  const pathY = Float64Array.from(path, ([, y]) => y);
  const across = tabulateClouds(scene, 'x', -EDGE, columns);
  const down = tabulateClouds(scene, 'y', -PAD, rows);
  const waveCount = cloudWaves.length;

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = column * GRID - EDGE;
      const y = row * GRID - PAD;
      const cell = row * columns + column;

      let nearest = Infinity;
      let nearestIndex = 0;
      const checkPath = (from: number, to: number, step: number) => {
        for (let index = from; index < to; index += step) {
          const distance = (pathX[index] - x) ** 2 + (pathY[index] - y) ** 2;
          if (distance < nearest) {
            nearest = distance;
            nearestIndex = index;
          }
        }
      };
      checkPath(0, path.length, 8);
      checkPath(
        Math.max(0, nearestIndex - 7),
        Math.min(path.length, nearestIndex + 8),
        1
      );
      const along = nearestIndex / 160;
      const edge = y > pathY[nearestIndex] ? 0.72 : 1.35;
      const dx = x - heart[0];
      const dy = y - heart[1];
      const heartX = (dx * tiltCosine + dy * tiltSine) / cluster[0];
      const heartY = (dy * tiltCosine - dx * tiltSine) / cluster[1];
      let cloudSum = 0;
      for (let wave = 0; wave < waveCount; wave++) {
        const a = column * waveCount + wave;
        const b = row * waveCount + wave;
        cloudSum +=
          cloudWaves[wave].weight *
          (across.sines[a] * down.cosines[b] +
            across.cosines[a] * down.sines[b]);
      }
      const cloud = clamp(0.5 + (0.62 * cloudSum) / cloudTotal);

      sky.sweep[cell] = Math.exp(
        -nearest / (measureThickness(scene, along) * edge) ** 2
      );
      sky.heart[cell] = Math.exp(-(heartX ** 2) - heartY ** 2);
      sky.calm[cell] = 1 - 0.93 * ease(fade[0], fade[1], y);
      sky.gain[cell] = (0.16 + 0.5 * cloud) * mix(0.75, 1, along);
      sky.base[cell] = 0.07 + 0.1 * cloud + 0.34 * sky.heart[cell];
    }
  }
  return sky;
}

function makeStar(
  x: number,
  y: number,
  radius: number,
  alpha: number,
  need: number,
  index: number,
  near: number
): Star {
  return {
    x,
    y,
    radius,
    alpha,
    need,
    near,
    pace: (0.12 + 1.5 * near ** 1.5) * (0.75 + 0.5 * pickRandom(index, 400)),
    sway: (0.35 + 0.9 * near) * (0.7 + 0.6 * pickRandom(index, 401)),
    carry: WAVE_CARRY * (0.5 + 0.9 * near + 0.2 * pickRandom(index, 402)),
    beat: 5 + 5 * pickRandom(index, 403),
    drift: 7 + 6 * pickRandom(index, 404),
    beatPhase: pickRandom(index, 405) * TAU,
    driftPhase: pickRandom(index, 406) * TAU,
  };
}

function placeStars(scene: Scene, sky: Sky) {
  const width = scene.size[0] + EDGE;
  const height = scene.fade[1];
  const dust: Star[] = [];
  const bright: Star[] = [];
  const placed: Point[] = [];

  const scatter = (
    share: number,
    salt: number,
    addStar: (x: number, y: number, need: number, index: number) => void
  ) => {
    const count = Math.round(width * height * share * 2);
    for (let index = 0; index < count; index++) {
      addStar(
        pickRandom(index, salt) * width,
        pickRandom(index, salt + 1) * height,
        pickRandom(index, salt + 2),
        index
      );
    }
  };

  scatter(scene.dust, 100, (x, y, need, index) => {
    const size = pickRandom(index, 103) ** 3;
    const near = 0.5 * pickRandom(index, 407) ** 1.4;
    dust.push(
      makeStar(x, y, 0.32 + 0.34 * size, 0.16 + 0.42 * size, need, index, near)
    );
  });
  scatter(scene.mid, 200, (x, y, need, index) => {
    const size = pickRandom(index, 203) ** 2;
    bright.push(
      makeStar(
        x,
        y,
        0.62 + 0.42 * size,
        0.45 + 0.4 * size,
        need,
        index + 20000,
        0.4 + 0.3 * size
      )
    );
  });

  for (
    let index = 0, shown = 0;
    shown < scene.bright * 1.25 && index < 9000;
    index++
  ) {
    const x = pickRandom(index, 300) * width;
    const y = pickRandom(index, 301) * height;
    const row = clamp(Math.round((y + PAD) / GRID), 0, sky.rows - 1);
    const column = clamp(Math.round((x + EDGE / 2) / GRID), 0, sky.columns - 1);
    const cell = row * sky.columns + column;
    if (sky.calm[cell] < 0.5) continue;
    if (
      placed.some(([left, top]) => Math.hypot(left - x, top - y) < scene.apart)
    )
      continue;

    const size = pickRandom(index, 303) ** 2.4;
    shown +=
      (sky.base[cell] + sky.gain[cell] * sky.sweep[cell]) * sky.calm[cell];
    placed.push([x, y]);
    bright.push(
      makeStar(
        x,
        y,
        1 + 1.05 * size,
        0.72 + 0.28 * size,
        pickRandom(index, 302),
        index + 40000,
        0.6 + 0.4 * size
      )
    );
  }
  return { dust, bright };
}

function placeField({ size: [width, height], dust }: Scene) {
  const across = width + EDGE;
  const tall = height + 2 * FIELD_EDGE;
  const count = Math.round(across * tall * dust * 0.34);
  return Array.from({ length: count }, (_, index) => {
    const size = pickRandom(index, 503);
    const near = pickRandom(index, 504);
    const [x, y] = [
      pickRandom(index, 500) * across,
      pickRandom(index, 501) * tall,
    ];
    return index % 9 === 0
      ? makeStar(
          x,
          y,
          0.65 + 1.3 * size ** 3,
          0.6 + 0.4 * size,
          0,
          index + 60000,
          0.45 + 0.55 * near
        )
      : makeStar(
          x,
          y,
          0.35 + 0.35 * size,
          0.2 + 0.4 * size,
          0,
          index + 60000,
          0.5 * near ** 1.4
        );
  });
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  return canvas;
}

function readColor(name: string) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

function parseChannels(color: string) {
  return [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
}

function fadeColor(color: string, alpha: number) {
  return `rgb(${parseChannels(color).join(' ')} / ${alpha})`;
}

function makeSprite(
  radius: number,
  starColor: string,
  haloColor: string
): Sprite {
  const hasHalo = radius > 0.95;
  const half = hasHalo ? radius * 5.5 : radius + 1;
  const canvas = makeCanvas(2 * half * SPRITE_SCALE, 2 * half * SPRITE_SCALE);
  const context = canvas.getContext('2d')!;
  context.scale(SPRITE_SCALE, SPRITE_SCALE);
  if (hasHalo) {
    const halo = context.createRadialGradient(half, half, 0, half, half, half);
    halo.addColorStop(0, fadeColor(haloColor, 0.34));
    halo.addColorStop(0.35, fadeColor(haloColor, 0.09));
    halo.addColorStop(1, fadeColor(haloColor, 0));
    context.fillStyle = halo;
    context.fillRect(0, 0, 2 * half, 2 * half);
  }
  context.beginPath();
  context.arc(half, half, radius, 0, TAU);
  context.fillStyle = starColor;
  context.fill();
  return { canvas, half };
}

const glowStops = [
  [0, 0.2],
  [0.3, 0.15],
  [0.65, 0.06],
  [1, 0],
];

function makeGlow(scene: Scene, path: Point[]) {
  const {
    size: [width, height],
    heart,
    unit,
  } = scene;
  const canvas = makeCanvas(width / GLOW_CELL + 1, height / GLOW_CELL + 1);
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(canvas.width, canvas.height);
  const base = new Float32Array(canvas.width * canvas.height);
  const sum = new Float32Array(base.length);
  const sky = parseChannels(readColor('--bg-primary'));
  const lit = parseChannels(readColor('--sky-glow'));

  for (let cell = 0; cell < base.length; cell++) {
    const x = (cell % canvas.width) * GLOW_CELL - heart[0];
    const y = Math.floor(cell / canvas.width) * GLOW_CELL - heart[1];
    const distance = Math.hypot(x, y) / (640 * unit);
    const next = glowStops.findIndex(([stop]) => stop > distance);
    if (next < 1) continue;
    const [from, fromLight] = glowStops[next - 1];
    const [to, toLight] = glowStops[next];
    base[cell] = mix(fromLight, toLight, ease(from, to, distance));
  }

  const spots = path
    .filter((_, index) => index % 4 === 0)
    .map(([x, y], index) => {
      const along = index / 40;
      return {
        x,
        y,
        radius: measureThickness(scene, along) * 2.5,
        light:
          (0.036 + 0.03 * Math.exp(-(((along - 0.7) / 0.28) ** 2))) *
          (0.7 + 0.6 * measureCloud(scene, x, y)),
      };
    });

  const drawGlow = (time: number) => {
    sum.set(base);
    for (const spot of spots) {
      const x = spot.x / GLOW_CELL;
      const y =
        (spot.y - spot.radius * 0.12 + measureLift(scene, spot.x, time)) /
        GLOW_CELL;
      const radius = spot.radius / GLOW_CELL;
      const light =
        spot.light *
        (1 + 0.45 * WAVE_LIGHT * measureCrest(scene, spot.x, time));
      const lastRow = Math.min(canvas.height - 1, y + radius);
      const lastColumn = Math.min(canvas.width - 1, x + radius);
      for (
        let row = Math.max(0, Math.ceil(y - radius));
        row <= lastRow;
        row++
      ) {
        for (
          let column = Math.max(0, Math.ceil(x - radius));
          column <= lastColumn;
          column++
        ) {
          const inside = 1 - ((column - x) ** 2 + (row - y) ** 2) / radius ** 2;
          if (inside > 0)
            sum[row * canvas.width + column] += light * inside ** 3;
        }
      }
    }
    for (let cell = 0; cell < sum.length; cell++) {
      for (let channel = 0; channel < 3; channel++) {
        image.data[cell * 4 + channel] = mix(
          sky[channel],
          lit[channel],
          GLOW_STRENGTH * sum[cell]
        );
      }
      image.data[cell * 4 + 3] = 255;
    }
    context.putImageData(image, 0, 0);
  };
  return { canvas, drawGlow };
}

export function measureStage(name: SceneName, width: number, height: number) {
  const { size, heart } = scenes[name];
  const scale = Math.max(width / size[0], height / size[1]);
  const left = (width - size[0] * scale) * FOCUS_X;
  const top = (height - size[1] * scale) * CROP_Y;
  return {
    scale,
    left,
    top,
    focus: [left + heart[0] * scale, top + heart[1] * scale] as Point,
  };
}

export function createStars(canvas: HTMLCanvasElement, name: SceneName) {
  const context = canvas.getContext('2d', { alpha: false })!;
  const skyColor = readColor('--bg-primary');
  const starColor = readColor('--star');
  const haloColor = readColor('--star-halo');
  const coralColor = readColor('--glow');
  const falloffColor = readColor('--glow-falloff');
  const coreColor = readColor('--glow-core');
  const scene = scenes[name];
  const {
    size: [sceneWidth, sceneHeight],
    heart,
    orbit,
    unit,
    reach,
  } = scene;
  const path = traceSweep(scene);
  const sky = mapSky(scene, path);
  const { dust, bright } = placeStars(scene, sky);
  const glow = makeGlow(scene, path);

  const sprites = new Map<number, Sprite>();
  const addSprites = (stars: Star[]) => {
    for (const star of stars) {
      const radius = Math.round(star.radius * 12) / 12;
      if (!sprites.has(radius))
        sprites.set(radius, makeSprite(radius, starColor, haloColor));
      star.sprite = sprites.get(radius);
    }
  };
  addSprites(bright);

  const span = sceneWidth + EDGE;
  const lifts = new Float32Array(sky.columns);
  const lights = new Float32Array(sky.columns);
  const middles = new Float32Array(sky.columns);
  for (const [x, y] of path)
    middles.fill(y, clamp(Math.round((x + EDGE) / GRID), 0, sky.columns));
  const nearlyShowing = {
    dust: Array.from({ length: GROUPS }, (): Star[] => []),
    bright: Array.from({ length: GROUPS }, (): Star[] => []),
  };
  const at = { x: 0, y: 0, alpha: 0, lit: 0, showing: 0, size: 1 };
  let width = 0;
  let height = 0;
  let pixels = 1;
  let turn = 0;
  let field: Star[] | undefined;
  let lastTime = Infinity;
  let lastTravel = 0;

  const growFromHeart = (x: number, y: number, growth: number) => {
    at.x = heart[0] + (x - heart[0]) * growth;
    at.y = heart[1] + (y - heart[1]) * growth;
    at.size = Math.min(2.4, growth ** 0.55);
  };

  const placeStar = (
    star: Star,
    { time, travel, lift: rise, clearing, spread }: Frame
  ) => {
    const gone = star.x + STAR_SPEED * reach * time * star.pace;
    const x = gone - span * Math.floor(gone / span) - EDGE / 2;
    const column = Math.round((x + EDGE) / GRID);
    const lift = lifts[column];
    const y = star.y + star.carry * lift;
    const cell =
      clamp(Math.round((y + PAD) / GRID), 0, sky.rows - 1) * sky.columns +
      column;
    const calm = mix(sky.calm[cell], 1, clearing);
    at.alpha = 0;
    at.showing = -Infinity;
    if (star.need > (sky.base[cell] + sky.gain[cell]) * calm + 0.16) return;

    const sweptCell =
      clamp(Math.round((y - lift + PAD) / GRID), 0, sky.rows - 1) *
        sky.columns +
      column;
    const swept = sky.sweep[sweptCell];
    at.showing =
      ((sky.base[cell] + sky.gain[cell] * swept) * calm - star.need + 0.04) /
      0.08;
    if (at.showing <= 0) return;

    const sway = STAR_SWAY * reach * star.sway;
    growFromHeart(
      x + sway * Math.sin((TAU * time) / star.drift + star.driftPhase),
      y + sway * Math.sin((TAU * time) / star.beat + star.beatPhase),
      Math.exp(travel * (0.35 + 1.9 * star.near))
    );
    if (rise)
      at.y +=
        (y - middles[column]) * (spread - 1) * swept -
        rise * (0.08 + 0.5 * star.near);
    at.alpha = Math.min(1, at.showing) * calm * lights[column];
    at.lit = Math.max(swept, sky.heart[cell]);
  };

  const placeFieldStar = (star: Star, { time, lift, clearing }: Frame) => {
    const gone = star.x + STAR_SPEED * reach * time * star.pace;
    const tall = sceneHeight + 2 * FIELD_EDGE;
    const y = star.y - lift * (0.08 + 0.5 * star.near);
    const isBack = y < -FIELD_EDGE;
    at.x = gone - span * Math.floor(gone / span) - EDGE / 2;
    at.y = isBack ? y - tall * Math.floor((y + FIELD_EDGE) / tall) : y;
    at.size = 1;
    at.lit = 0;
    at.alpha = isBack ? 0.75 : ease(...scene.fade, star.y) * clearing;
  };

  const drawDust = (star: Star) => {
    const alpha = at.alpha * (star.alpha + 0.22 * at.lit);
    if (alpha < 0.015) return;
    const side = star.radius * 1.78 * at.size;
    context.globalAlpha = Math.min(1, alpha);
    context.fillRect(at.x - side / 2, at.y - side / 2, side, side);
  };

  const drawBright = (star: Star) => {
    const alpha = at.alpha * star.alpha;
    if (alpha < 0.015) return;
    const half = star.sprite!.half * at.size;
    context.globalAlpha = Math.min(1, alpha);
    context.drawImage(
      star.sprite!.canvas,
      at.x - half,
      at.y - half,
      2 * half,
      2 * half
    );
  };

  const drawField = (frame: Frame) => {
    if (!field) {
      field = placeField(scene);
      addSprites(field.filter((_, index) => index % 9 === 0));
    }
    for (const star of field) {
      placeFieldStar(star, frame);
      if (star.sprite) drawBright(star);
      else drawDust(star);
    }
  };

  const recheckGroup = (
    stars: Star[],
    groups: Star[][],
    group: number,
    frame: Frame
  ) => {
    const list = groups[group];
    list.length = 0;
    for (let index = group; index < stars.length; index += GROUPS) {
      placeStar(stars[index], frame);
      if (at.showing > -1.5) list.push(stars[index]);
    }
  };

  const drawCoral = ({ time, travel, lift }: Frame) => {
    const seen = 1 - ease(0.3375, 0.6375, travel);
    if (!seen) return;

    const angle = 2.15 + (TAU * time) / CORAL_LAP;
    const orbitX = orbit[0] * Math.cos(angle);
    const orbitY = orbit[1] * Math.sin(angle);
    const restX = heart[0] + orbitX * tiltCosine - orbitY * tiltSine;
    const restY =
      heart[1] +
      orbitX * tiltSine +
      orbitY * tiltCosine +
      ((CORAL_BOB * reach) / 2) * Math.sin((TAU * time) / 6);
    const light = 0.75 + 0.2 * measureCrest(scene, restX, time);
    growFromHeart(restX, restY, Math.exp(travel * (0.35 + 1.9 * CORAL_NEAR)));
    const { x, size } = at;
    const y = at.y - lift * CORAL_RISE;
    const radius = (26 + 48 * light) * unit * size;

    const halo = context.createRadialGradient(x, y, 0, x, y, radius);
    halo.addColorStop(0, fadeColor(falloffColor, 0.35 + 0.4 * light));
    halo.addColorStop(0.3, fadeColor(falloffColor, 0.055 + 0.1 * light));
    halo.addColorStop(1, fadeColor(falloffColor, 0));
    context.globalAlpha = seen;
    context.fillStyle = halo;
    context.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
    context.beginPath();
    context.arc(x, y, 4.75 * unit * size, 0, TAU);
    context.fillStyle = coralColor;
    context.fill();
    context.beginPath();
    context.arc(x, y, 2.2 * size, 0, TAU);
    context.fillStyle = fadeColor(coreColor, 0.5 + 0.5 * light);
    context.fill();
  };

  const resizeStars = (nextWidth: number, nextHeight: number) => {
    width = nextWidth;
    height = nextHeight;
  };

  const fitCanvas = (mostPixels: number) => {
    pixels = Math.min(window.devicePixelRatio, mostPixels);
    const canvasWidth = Math.round(width * pixels);
    const canvasHeight = Math.round(height * pixels);
    if (canvas.width !== canvasWidth) canvas.width = canvasWidth;
    if (canvas.height !== canvasHeight) canvas.height = canvasHeight;
  };

  const drawStars = (
    time: number,
    { travel, lift, part, isOnTrip }: Motion
  ) => {
    fitCanvas(isOnTrip ? TRIP_PIXELS : REST_PIXELS);
    const { scale, left, top } = measureStage(name, width, height);
    const frame: Frame = {
      time,
      travel,
      lift: lift / scale,
      clearing: lift ? ease(0.05, 0.4, part) : ease(0.068, 0.545, travel),
      spread: 1 + 0.96 * ease(0, 1, part),
    };

    for (let column = 0; column < sky.columns; column++) {
      const x = column * GRID - EDGE;
      const crest = 0.5 + 0.5 * measureCrest(scene, x, time);
      lifts[column] = measureLift(scene, x, time);
      lights[column] =
        (1 - 0.5 * WAVE_LIGHT + 1.2 * WAVE_LIGHT * crest ** 3) /
        (1 - 0.125 * WAVE_LIGHT);
    }

    const hasJumped = Math.abs(time - lastTime) > 0.2;
    const isDiving = travel !== lastTravel;
    lastTime = time;
    lastTravel = travel;
    turn = (turn + 1) % GROUPS;
    for (let group = 0; group < GROUPS; group++) {
      if (!hasJumped && !lift && group !== turn) continue;
      recheckGroup(dust, nearlyShowing.dust, group, frame);
      recheckGroup(bright, nearlyShowing.bright, group, frame);
    }

    const growth = Math.exp(travel * 0.8);
    const tallness = growth * frame.spread;
    if (hasJumped || !isDiving || turn % GLOW_REST === 0) glow.drawGlow(time);
    context.setTransform(
      scale * pixels,
      0,
      0,
      scale * pixels,
      left * pixels,
      top * pixels
    );
    context.globalAlpha = 1;
    context.fillStyle = skyColor;
    context.fillRect(0, 0, sceneWidth, sceneHeight);
    context.globalAlpha = tallness ** -0.7;
    context.drawImage(
      glow.canvas,
      0,
      0,
      sceneWidth / GLOW_CELL,
      sceneHeight / GLOW_CELL,
      heart[0] * (1 - growth),
      heart[1] * (1 - tallness) - frame.lift * GLOW_RISE,
      sceneWidth * growth,
      sceneHeight * tallness
    );

    context.fillStyle = starColor;
    for (const group of nearlyShowing.dust) {
      for (const star of group) {
        placeStar(star, frame);
        drawDust(star);
      }
    }
    for (const group of nearlyShowing.bright) {
      for (const star of group) {
        placeStar(star, frame);
        drawBright(star);
      }
    }
    if (lift) drawField(frame);
    drawCoral(frame);
  };

  return { resizeStars, drawStars };
}
