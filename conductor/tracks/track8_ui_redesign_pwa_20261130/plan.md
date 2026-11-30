# Implementation Plan: Track 8 — Senior UI Redesign & PWA Polish

## Phase 1: Design System, Navigation & PWA Icons
- [ ] Task: Write failing tests for simplified nav, footer Pilot link, and Home greeting + 1930 button
  - [ ] Test active user greeting, online/offline badge, and `tel:1930` link on Home
- [ ] Task: Redesign `theme.css` (vanilla CSS), simplify `App.tsx` nav/footer, enhance `HomePage.tsx`, and add PWA icons
  - [ ] Update `styles/theme.css`, `App.tsx`, `pages/HomePage.tsx`, `public/manifest.webmanifest`
- [ ] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase 2: Verdict Screen Enhancements
- [ ] Task: Write failing tests for Verdict indicators, guardian selector, `tel:1930`, and outcome buttons
  - [ ] Test selecting among multiple consented guardians and clicking outcome buttons
- [ ] Task: Update `VerdictPage.tsx` with `scam_category`, `indicators[]`, guardian selector, `Call 1930`, and outcome buttons
  - [ ] Update `pages/VerdictPage.tsx` and verify `npm test && npm run build`
- [ ] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)
