# Implementation Plan: Track 5 — Senior UI

## Phase 1: React + Vite + CSS PWA Shell & Accessibility Theme
- [ ] Task: Write failing tests for routing, theme typography/contrast tokens, and offline speech card
  - [ ] Set up Vitest + React Testing Library in `frontend/`
  - [ ] Write tests for routes and offline card `speechSynthesis` trigger
- [ ] Task: Scaffold `frontend/` with Vite, React, CSS custom properties/modules (no Tailwind CSS), `react-router-dom`, `lucide-react`, and PWA config
  - [ ] Configure `20px+` base typography and high-contrast color tokens
  - [ ] Implement Offline Card component with Web Speech API read-aloud
- [ ] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase 2: Senior Screens (Home, Live Call, Verdict, Check a Message, My Family, History)
- [ ] Task: Write failing component tests for all 6 screens and noise/retry/consent flows
  - [ ] Test Verdict never displays "SAFE" and requires explicit tap/voice consent before guardian alert
  - [ ] Test Live Call noise/retry fallback and Check a Message submission
- [ ] Task: Implement Home, Live Call, Verdict, Check a Message, My Family, and History pages
  - [ ] Wire Live Call to Track 3 WebSocket + Track 2 fallback
  - [ ] Wire Check a Message to `POST /api/v1/analyze`, My Family to Track 4 Guardian CRUD, and History to `scam_reports`
- [ ] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)
