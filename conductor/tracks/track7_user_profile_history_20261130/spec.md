# Specification: Track 7 — User Profile, Per-User History & Guardian Management

## Overview
Provide a dedicated user profile experience (`/profile` + header profile badge) where seniors manage their own profile details and family guardians, and scope all `scam_reports` and `/history` records per user in PostgreSQL.

## Functional Requirements
1. **Dedicated Profile Page (`/profile` + Header Badge):**
   - Backend: Add `PATCH /api/v1/users/{user_id}` to update name, phone, and fallback `preferred_language`.
   - Frontend: Dedicated `/profile` page (and header active-profile pill) to view/edit details, switch between saved users, or create a new profile.
2. **Complete Family Guardian Management:**
   - Link guardian management under `/profile` (and `/family` alias), wire **Delete Guardian** (`DELETE /api/v1/guardians/{id}`), and display **Sent Alert History** (`GET /api/v1/alerts?user_id=...`).
3. **User-Wise Transcript & Verdict Storage:**
   - Pass active `user_id` (`getActiveUserId()`) from `LiveCallPage` and `CheckMessagePage` to `POST /api/v1/analyze` so `scam_reports` (transcript + verdict only, never raw audio) are linked to that user.
4. **User-Filtered History (`/history`):**
   - Update `GET /api/v1/reports?user_id=...` and `HistoryPage` to display only the active user's past checks with red/amber/green verdict styling and tap-to-reopen in `/verdict`.

## Acceptance Criteria
- Users can create, switch, and edit their profile via `/profile` and `PATCH /api/v1/users/{user_id}`.
- Guardians can be added, consent-toggled, and deleted per user, with sent alert history visible.
- `scam_reports` and `/history` filter cleanly by `user_id` and never store raw audio.
