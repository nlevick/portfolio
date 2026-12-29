import { clamp, ease } from '../../easing';
import type { Place } from '../Header/header';

const DARK = 0.55;
const LEFT_BEHIND = 0.75;
const NAME_GONE = 0.28;
const RISE_NAME_GONE = 0.45;
const DIMMING = 0.42;
const DIMMED = 0.78;
const ARRIVAL_TIME = 1400;
const TRIP_TIME = 1400;
const DIVE_TIME = 900;
const LEAVING = 0.3;
const CATCH_UP_TIME = 120;
const SETTLED = 0.0005;

type Trip = {
  isHome: boolean;
  isFirst: boolean;
  from: number;
  to: number;
  began: number;
  landedAt?: number;
  land: () => void;
};

export const measureRise = (part: number) => ({
  nameOpacity: 1 - ease(0.25, 1, part / RISE_NAME_GONE),
  opened: part ** 1.15,
});

export function createPassage(startScroll: number) {
  let part = clamp(startScroll);
  let landed = 1;
  let shown: number | undefined;
  let trip: Trip | undefined;

  const cancelTrip = () => {
    trip = undefined;
    landed = 1;
    shown = undefined;
  };

  const landTrip = () => {
    if (trip && trip.landedAt === undefined) trip.land();
    cancelTrip();
  };

  const startTrip = (
    now: number,
    target: 'home' | 'first' | 'later',
    to: number,
    land: () => void
  ) => {
    trip = {
      isHome: target === 'home',
      isFirst: target === 'first',
      from: part,
      to,
      began: now,
      land,
    };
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
      shown = undefined;
      trip.land();
    }
    part = trip.to + (DARK - trip.to) * (1 - back) ** 3;
    if (back === 1) cancelTrip();
  };

  const stepOut = (trip: Trip, now: number) => {
    if (trip.landedAt === undefined) {
      const dived = clamp((now - trip.began) / DIVE_TIME);
      part = trip.from + (DARK - trip.from) * dived ** 1.5;
      if (dived < 1 && part < DARK) return;
      trip.landedAt = now;
      trip.from = part;
      trip.land();
    }
    const progress = clamp((now - trip.landedAt) / ARRIVAL_TIME);
    if (trip.isFirst) part = trip.from + (trip.to - trip.from) * progress;
    else {
      part = 1;
      landed = progress;
      shown = ease(0.15, 0.5, landed);
    }
    if (progress === 1) cancelTrip();
  };

  const followScroll = (step: number, scroll: number) => {
    const goal = clamp(scroll);
    const gap = goal - part;
    part =
      Math.abs(gap) > SETTLED
        ? goal - gap * Math.exp((-step * 1000) / CATCH_UP_TIME)
        : goal;
  };

  const stepPassage = (now: number, step: number, scroll: number) => {
    if (trip?.isHome) stepHome(trip, now);
    else if (trip) stepOut(trip, now);
    else followScroll(step, scroll);
  };

  const isOnTrip = () => !!trip;

  const isArriving = () => landed < 1;

  const isSettled = (scroll: number) => !trip && part === clamp(scroll);

  const choosePlace = (): Place | undefined => {
    if (part < 0.02 && (!trip || trip.isHome)) return 'opening';
    return !trip?.isHome && part > (1 + DARK) / 2 && landed > 0.5
      ? 'page'
      : undefined;
  };

  const readView = () => {
    const gone = clamp(part / NAME_GONE);
    const arrived = clamp((part - DARK) / (1 - DARK));
    return {
      travel: Math.min(1.1, part / DARK) * LEFT_BEHIND,
      nameSize: 3.4 ** gone,
      nameOpacity: 1 - ease(0.55, 1, gone),
      veil: DIMMED * ease(DIMMING, DARK, part),
      floor: ease(0, 0.5, arrived),
      arrived,
      landed,
      shown,
      isCovered: arrived === 1 && !trip,
    };
  };

  return {
    cancelTrip,
    landTrip,
    startTrip,
    stepPassage,
    isOnTrip,
    isArriving,
    isSettled,
    choosePlace,
    readView,
  };
}

export type Passage = ReturnType<typeof createPassage>;
export type PassageView = ReturnType<Passage['readView']>;
