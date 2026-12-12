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

## T3 — Reading and actions

Inspect the three Work cards and Drag-Free Panning at 320 and 390 CSS pixels
wide, then at 200% desktop zoom. Text and actions wrap without horizontal
page scrolling. On phones, actions span the row below the copy and preview.
Check in DevTools that each action is at least 44 CSS pixels tall. Previews
retain their proportions. Hover and tab through the cards. The decorative
top highlight is gone and the focus outline is visible. Confirm the Process
copy reads “a user interaction” and the last About line clears the footer.

## T4 — Navigation, focus and social links

Use Tab, Shift+Tab and Enter on desktop and at 320 px wide. Visit Work,
Process and About. Check the current destination is distinct and the compact
navigation fits. Open the viewer and case study with Enter, then close each
with Escape. Focus returns to the trigger and the outline remains visible
above the footer. Check the fixed footer throughout the page. Hover and tap
GitHub, LinkedIn and CodePen to verify feedback and the correct destinations.
These should be the only footer links.
