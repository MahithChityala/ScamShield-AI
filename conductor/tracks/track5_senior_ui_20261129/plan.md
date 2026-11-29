# Implementation Plan: Track 5 — Senior UI

## Phase 1: React + Vite + CSS PWA Shell & Accessibility Theme
- [x] Task: Write failing tests for routing, theme typography/contrast tokens, and offline speech card
  - [x] Set up Vitest + React Testing Library in `frontend/`
  - [x] Write tests for routes and offline card `speechSynthesis` trigger
- [x] Task: Scaffold `frontend/` with Vite, React, CSS custom properties/modules (no Tailwind CSS), `react-router-dom`, `lucide-react`, and PWA config
  - [x] Configure `20px+` base typography and high-contrast color tokens
  - [x] Implement Offline Card component with Web Speech API read-aloud
- [x] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase: Review Fixes
- [x] Task: Apply review suggestions bc79571

## Phase 2: Senior Screens (Home, Live Call, Verdict, Check a Message, My Family, History)
- [x] Task: Write failing component tests for all 6 screens and noise/retry/consent flows
  - [x] Test Verdict never displays "SAFE" and requires explicit tap/voice consent before guardian alert
  - [x] Test Live Call noise/retry fallback and Check a Message submission
- [x] Task: Implement Home, Live Call, Verdict, Check a Message, My Family, and History pages
  - [x] Wire Live Call to Track 3 WebSocket + Track 2 fallback
  - [x] Wire Check a Message to `POST /api/v1/analyze`, My Family to Track 4 Guardian CRUD, and History to `scam_reports`
- [x] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase: Review Fixes
- [x] Task: Apply review suggestions bc79571
