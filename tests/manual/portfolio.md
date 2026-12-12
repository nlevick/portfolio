# Portfolio visual checks

Run `npm run build` and `npm run preview`. Open http://localhost:4173/portfolio/
in Chrome. Compare with the V3 preview at the same inner viewport size,
excluding its toolbar. Confirm Inter loads from the local inter.woff2 file.

## T1 — Waterline and depth

At 1440 × 900, scroll slowly from the wave through Work and Process to About.
The water and fixed footer meet in the same navy with no hard edge. Look for
fine wave lines and angular bands that emerge gradually near Work without
a texture reset. Resize to 390 × 844 and back. At each size, check that the
lower band stays aligned with the About heading and leaves the text legible.

## T2 — Hero and motion

Load at 320 × 640 and 1440 × 900. On first paint, the name, tagline and
navigation should be legible against a softly lit sky. Stars end at the wave.
Pause and resume the wave and check that the lines stop and restart.
Scroll until the navigation settles without overlapping the identity.
Check the controls remain reachable on a short screen (568 × 320).
Reload with reduced motion enabled. The wave should stay still, its toggle
should be hidden and navigation should remain usable.
