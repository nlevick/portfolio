# T15 — Portfolio walkthrough

Use Node 24. Run `npm ci`, `npm run typecheck`, `npm test`, `npm run build` and
`npm run preview`. Open http://localhost:4173/portfolio/ signed out in Chrome.
Use the bundled media and the public SPY demo. Compare against the full review
wireframe at the same inner viewport size, excluding its toolbar.

1. At 1440 × 900 and 390 × 844, hard reload with cache disabled. Expect the
   name and links in the first paint, with no jump when the fonts or script
   arrive. Expect local Inter and Barlow Condensed, intact icons and media,
   and no console or network errors. Expect the waves to frame the stars and
   the name to stay clear of the sweep. The stars drift with no flash when they
   start. Pause and resume them. With reduced motion enabled, reload and check
   that they are still, their control hidden and the navigation usable. On a
   phone, scroll slowly and check that the name scrolls away and fades, the stars
   drift up at different speeds, and the first project rises over them.
   The buttons fade out in place, then return at the top and bottom of the page.
   On a computer, scroll slowly and check that the view dives past the name into
   the dark, and that the first project's waves and text come in from it as you
   scroll. The buttons fade out at the first scroll, a clear stretch of only
   stars follows the name, and the buttons return near the section. Stop at any
   point and check that the view holds still. Scroll back up and check that it
   plays in reverse, with the same view at the same scroll position. Make the
   window taller at the first project and check that it stays fully shown.
   From the opening, choose Process and About. Each dives straight to
   its section. The home mark and Back both fade the page out and return to the
   opening. With reduced motion, each jump is instant. Reach the first project,
   Trade replay and About by scrolling, then use the Work and About links from
   other sections. Each time, the coral glow fades in, spreads, then settles
   smaller. No glow shows over the opening on the way back.
2. Scroll both ways through Home, Work, Process and About. Expect a wave at
   each change between near-black and teal, a coral glow only against
   near-black, readable contrast and no hard seams. Expect no wave behind text.
   Check 320, 820, 1024 and 1366px widths, 568 × 320 landscape and 200% zoom.
   Expect no horizontal page scroll or cropped headings. The center stays
   square, THE PROBLEM stays white and centered, and connectors align with
   the eight descriptions on wide screens. Disable JavaScript and reload to
   check that the descriptions, posters and dashboard image remain readable.
3. Re-enable JavaScript. Tab and Shift+Tab through links, videos, buttons, and
   summaries. Check for rounded focus rings on project links and both Penpot
   summaries. All rings must clear both fixed edges. Use Enter and Space on
   buttons. Interrupt a navigation jump, reverse scroll direction in the dark, then open
   and refresh #top, #process, #work and #about directly. Scroll partway through
   a section, then check that Back, Forward and refresh return to that spot with
   no long scroll. Check the compact home mark and one current link per section,
   none at Home. Recheck after media loads and after opening disclosures. At page
   end About must be current.
4. Verify the viewer precedes the dashboard. Play the inline workflow,
   pause it, drag its progress line, and replay it. Open it full screen and
   leave with Escape. Inspect text alternatives and static gestures before
   playing the comparison. In a visible tab, check both clips together.
   The mouse lights during 1.00–1.80, 2.10–2.90, 3.20–3.90 and 4.40–5.10s.
   Space flashes for 0.38s at 0.64 and 5.43s with the second clip highlighted
   between taps. Pause freezes cues, resume stays synchronized and replay
   resets both. Block either comparison WebM before loading, check the retry
   message, unblock it and retry. Open Workflow, Prototype and Code.
5. Open the dashboard screenshot by keyboard. Scroll the full image at phone
   width and close with Escape, then repeat using Close. Focus returns to the
   thumbnail. Compare Line and 1W before and after, dark and light Candles,
   and mouse and touch at equal widths. Expand each Penpot design independently.
   Check image sharpness and About alignment after resizing and expanding.
6. Signed out, open Demo, Code and Method. Demo should open History and
   Method should open the Simulated live section. Open Storybook and wait
   for the History story to finish with Line and 1W selected. On a phone,
   inspect the toolbar and inline replay table. Verify 12,000 trades per
   pass, 12,000 versus 361 requests and commits, 0.7 versus 17.0 ms p95
   and the timing caveat. Choose Replay. Expect SPY in Simulated live
   with Compare ready. Select Compare and keep the tab visible for about
   13 seconds. Expect six matching candles. Device timings can differ.
7. Check that About is centered with left-aligned copy. The first paragraph
   ends with “exploring data.” Scroll to the bottom and check that © 2026
   appears once, centered just above the fixed links and clear of the fade.
   Hover, tab and tap GitHub, LinkedIn and CodePen throughout the page. Verify
   destinations, 34px icons, 44px targets and safe-area clearance. On hover,
   icons brighten and keep their size. After a tap, no hover color stays.
   LinkedIn may require sign-in.
8. Review the full diff and preview before merging. After publication verify
   the Pages revision and repeat navigation, playback and project link checks
   signed out at https://nlevick.github.io/portfolio/.
