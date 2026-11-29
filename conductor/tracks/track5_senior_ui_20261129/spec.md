# Specification: Track 5 — Senior UI

## Overview
Build the accessible React + Vite + CSS (vanilla CSS / CSS Modules, no Tailwind CSS) PWA single-page application designed for Indian senior citizens (55+) and first-time smartphone users.

## Functional Requirements
1. **Accessibility & Design System:**
   - All body and interactive text `>= 20px`, high contrast, calm non-blaming copy, one main action per screen.
   - No language selector pills on Home.
2. **Core Screens (`react-router-dom`, `lucide-react`):**
   - **Home:** One giant mic button to start a live call, plus simple navigation to secondary screens.
   - **Live Call:** Active voice session UI with live transcript, detected-language badge, noise/retry states, and fallback to `POST /api/v1/analyze` if live voice fails.
   - **Verdict:** Red (`HIGH`), Amber (`MEDIUM`), or Green (`LOW` — *"no warning signs found, but I cannot be sure"*), 3-sentence explanation, 3 safety steps (hang up, send no money or OTP, call 1930), and explicit opt-in button to alert a guardian via WhatsApp.
   - **Check a Message:** Upload screenshot, audio recording, or paste text/link to `POST /api/v1/analyze`.
   - **My Family:** Guardian setup and explicit consent toggle.
   - **History:** Past transcripts and verdicts (never raw audio).
3. **Offline Support (PWA):**
   - Offline card displaying the three universal safety rules, read aloud via browser Web Speech API (`speechSynthesis`).

## Acceptance Criteria
- All 6 screens are implemented, navigable, and meet `>= 20px` high-contrast standards.
- Noise, network failure, and retry states degrade gracefully to `POST /api/v1/analyze` or the offline card.
- Offline card reads the three universal rules aloud using `window.speechSynthesis`.
- PWA manifest and service worker support offline fallback.
