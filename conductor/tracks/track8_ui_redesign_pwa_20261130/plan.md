# Implementation Plan: Track 8 — Senior UI Redesign & PWA Polish

## Phase 1: Design System, Navigation & PWA Icons
- [x] Task: Write failing tests for simplified nav, footer Pilot link, and Home greeting + 1930 button
  - [x] Test active user greeting, online/offline badge, and `tel:1930` link on Home
- [x] Task: Redesign `theme.css` (vanilla CSS), simplify `App.tsx` nav/footer, enhance `HomePage.tsx`, and add PWA icons
  - [x] Update `styles/theme.css`, `App.tsx`, `pages/HomePage.tsx`, `public/manifest.webmanifest`
- [x] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase 2: Verdict Screen Enhancements
- [x] Task: Write failing tests for Verdict indicators, guardian selector, `tel:1930`, and outcome buttons
  - [x] Test selecting among multiple consented guardians and clicking outcome buttons
- [x] Task: Update `VerdictPage.tsx` with `scam_category`, `indicators[]`, guardian selector, `Call 1930`, and outcome buttons
  - [x] Update `pages/VerdictPage.tsx` and verify `npm test && npm run build`
- [x] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)
