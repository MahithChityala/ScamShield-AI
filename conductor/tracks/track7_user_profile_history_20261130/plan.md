# Implementation Plan: Track 7 — User Profile, Per-User History & Guardian Management

## Phase 1: Backend User Update & Per-User Reports Filtering
- [ ] Task: Write failing tests for `PATCH /api/v1/users/{id}` and `GET /api/v1/reports?user_id=...`
  - [ ] Test updating user name, phone, and `preferred_language`
  - [ ] Test filtering `scam_reports` by `user_id`
- [ ] Task: Implement `UserUpdate` schema, `PATCH /api/v1/users/{id}`, and `user_id` filter on `GET /api/v1/reports`
  - [ ] Update `schemas/user.py` and `controllers/user_controller.py`
  - [ ] Update `controllers/analyze_controller.py` (`GET /api/v1/reports`)
- [ ] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase 2: Frontend `/profile`, Guardian Delete/Alerts, and User-Scoped History
- [ ] Task: Write failing tests for `/profile`, guardian deletion, alert history, and user-filtered `/history`
  - [ ] Test profile edit, guardian delete, and `user_id` passed in `LiveCallPage` / `CheckMessagePage`
- [ ] Task: Implement `/profile` page, header profile badge, guardian delete + alert history, and scoped `/history`
  - [ ] Update `services/api.ts`, `pages/MyFamilyPage.tsx` / `ProfilePage.tsx`, `LiveCallPage.tsx`, `CheckMessagePage.tsx`, `HistoryPage.tsx`
- [ ] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)
