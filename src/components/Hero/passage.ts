import type { Place } from '../Header/header';

const DARK = 0.55;
const LANDING = DARK + 0.02;
const WAITING = DARK - 0.03;
const LEFT_BEHIND = 0.75;
const NAME_GONE = 0.45;
const DIMMED = 0.78;
const ARRIVAL_TIME = 1400;
const TRIP_TIME = 1400;
const LEAVING = 0.3;
const REST_BEFORE_ARRIVAL = 250;
export const CATCH_UP_TIME = 40;
const RETURN_CATCH_UP_TIME = 120;
const RETURN_START = 0.9;
const NAME_BACK = 0.38;
const SETTLED = 0.0005;

type Trip = {
  isHome: boolean;
  isFirst: boolean;
  from: number;
  began: number;
  landedAt?: number;
  land: () => void;
};

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));

export const ease = (from: number, to: number, value: number) => {
  const part = clamp((value - from) / (to - from));
  return part * part * (3 - 2 * part);
};

const easeTrip = (part: number) => (part < 0.5 ? 4 * part ** 3 : 1 - (2 - 2 * part) ** 3 / 2);

export const measureRise = (part: number) => ({
  nameOpacity: 1 - ease(0.25, 1, part / NAME_GONE),
  opened: part ** 1.15,
});

export function createPassage(startScroll: number) {
  let part = clamp(startScroll);
  let arrived = startScroll >= LANDING ? 1 : 0;
  let landed = 1;
  let shown: number | undefined;
  let isWanted = arrived === 1;
  let deepest = isWanted ? part : undefined;
  let movedAt = 0;
  let trip: Trip | undefined;

  const findGoal = (scroll: number) => {
    const reached = clamp(scroll);
    if (deepest === undefined) return reached;

    const start = RETURN_START * deepest;
    return reached >= start ? Math.max(DARK, reached) : (reached / start) * NAME_BACK;
  };

  const holdPlace = (scroll: number) => {
    if (isWanted && !trip && scroll >= DARK) deepest = clamp(scroll);
  };

  const cancelTrip = () => {
    trip = undefined;
    landed = 1;
    shown = undefined;
  };

  const startTrip = (now: number, target: 'home' | 'first' | 'later', land: () => void) => {
    deepest = undefined;
    trip = { isHome: target === 'home', isFirst: target === 'first', from: part, began: now, land };
  };

  const stepHome = (trip: Trip, now: number) => {
    const progress = clamp((now - trip.began) / TRIP_TIME);
    const back = clamp((progress - LEAVING) / (1 - LEAVING));

    if (!back) {
      part = 1;
      shown = 1 - ease(0, LEAVING, progress);
      return;
    }
    if (trip.landedAt === undefined) {
      trip.landedAt = now;
      arrived = 0;
      isWanted = false;
      shown = undefined;
      trip.land();
    }
    part = LANDING * (1 - back) ** 3;
    if (back === 1) cancelTrip();
  };

  const stepOut = (trip: Trip, now: number) => {
    part = trip.from + (1 - trip.from) * easeTrip(clamp((now - trip.began) / TRIP_TIME));

    if (trip.landedAt === undefined) {
      if (part < LANDING) return;
      trip.landedAt = now;
      trip.land();
      if (trip.isFirst) {
        cancelTrip();
        return;
      }
      arrived = 1;
      isWanted = true;
      deepest = 1;
    }
    landed = clamp((now - trip.landedAt) / ARRIVAL_TIME);
    shown = ease(0.1, 0.8, landed);
    if (landed === 1) cancelTrip();
  };

  const followScroll = (now: number, step: number, scroll: number) => {
    const wanted = findGoal(scroll);
    const goal = Math.max(wanted, arrived > 0.15 ? WAITING : 0);
    const catchUpTime = deepest === undefined ? CATCH_UP_TIME : RETURN_CATCH_UP_TIME;
    const gap = goal - part;
    const isMoving = Math.abs(gap) > SETTLED;
    part = isMoving ? part + gap * (1 - Math.exp((-step * 1000) / catchUpTime)) : goal;
    if (isMoving) movedAt = now;

    if (Math.min(part, wanted) < DARK - 0.02) isWanted = false;
    else if (part >= DARK + 0.1 || now - movedAt > REST_BEFORE_ARRIVAL) isWanted = true;

    const change = step * 1000 * (isWanted ? 1 / ARRIVAL_TIME : -1 / (LEAVING * TRIP_TIME));
    arrived = Math.max(clamp(arrived + change), clamp((scroll - 1) * 2));

    if (isWanted) deepest = Math.max(deepest ?? 0, clamp(scroll));
    else if (!wanted) deepest = undefined;
  };

  const stepPassage = (now: number, step: number, scroll: number) => {
    if (trip?.isHome) stepHome(trip, now);
    else if (trip) stepOut(trip, now);
    else followScroll(now, step, scroll);
  };

  const isSettled = (scroll: number) =>
    !trip && part === findGoal(scroll) && arrived === (part < DARK - 0.02 ? 0 : 1);

  const choosePlace = (scroll: number): Place | undefined => {
    if (trip ? !trip.isHome && landed > 0.5 && arrived === 1 : arrived > 0.5) return 'page';
    if (Math.max(part, trip ? 0 : scroll) < 0.02 && arrived < 0.3) return 'opening';
    return undefined;
  };

  const readView = () => {
    const gone = clamp(part / NAME_GONE);
    return {
      travel: Math.min(1.1, part / DARK) * LEFT_BEHIND,
      nameSize: 3.4 ** gone,
      nameOpacity: 1 - ease(0.55, 1, gone),
      veil: DIMMED * Math.max(ease(DARK * 0.4, DARK, part), ease(0, 0.25, arrived)),
      floor: ease(0.1, 0.8, arrived),
      arrived,
      landed,
      shown,
      isCovered: arrived === 1 && !trip,
    };
  };

  return { cancelTrip, holdPlace, startTrip, stepPassage, isSettled, choosePlace, readView };
}

export type Passage = ReturnType<typeof createPassage>;
export type PassageView = ReturnType<Passage['readView']>;
