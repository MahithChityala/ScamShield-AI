# Specification: Track 8 — Senior UI Redesign & PWA Polish

## Overview
Redesign the frontend into a polished, warm, high-contrast senior-first PWA using vanilla CSS (no Tailwind CSS), simplifying navigation and enhancing Home, Verdict, and installability.

## Functional Requirements
1. **Accessible Design System (`theme.css`, vanilla CSS):**
   - Warm high-contrast palette, `>= 20px` body text, `>= 56px` touch targets, visible focus rings, pulsing mic animation on Home, and clean mobile spacing.
2. **Simplified Senior Navigation:**
   - Keep main nav focused (`Home`, `Check a Message`, `Profile & Family`, `History`) and move `Pilot` to a subtle footer link.
3. **Home & Verdict Enhancements:**
   - **Home:** Active user greeting (*"Hello, Lakshmi Devi"*), online/offline badge, and one-tap **Call 1930** (`tel:1930`) emergency button.
   - **Verdict:** Display `scam_category` and `indicators[]` tags, **Call 1930** button, guardian selector when multiple consented guardians exist, and **"I Hung Up / Refused Payment"** confirmation buttons.
4. **PWA Icons:**
   - Add `192x192` and `512x512` icons in `public/icons/` and reference them in `manifest.webmanifest`.

## Acceptance Criteria
- All screens render cleanly on mobile and desktop with `>= 20px` text and `>= 56px` interactive targets.
- `Pilot` is moved to footer; Home shows user greeting, online/offline state, and `tel:1930`.
- Verdict displays indicators, `tel:1930`, guardian selector, and outcome confirmation buttons.
- `manifest.webmanifest` includes valid `192x192` and `512x512` icons.
