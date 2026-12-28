export const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));

export const ease = (from: number, to: number, value: number) => {
  const part = clamp((value - from) / (to - from));
  return part * part * (3 - 2 * part);
};
