# Implementation Plan: Track 4 — Guardian Alerts

## Phase 1: Guardian CRUD & Consent Enforcement
- [x] Task: Write failing tests for Guardian CRUD endpoints and consent flag validation
  - [x] Test create/list/update/delete guardian with `consent` boolean
  - [x] Test that alert generation fails when `consent` is false
- [x] Task: Implement Guardian schemas, service, and controller endpoints
  - [x] Implement `schemas/guardian.py` and `services/guardian_service.py`
  - [x] Implement `controllers/guardian_controller.py`
- [x] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase: Review Fixes
- [x] Task: Apply review suggestions 6727973

## Phase 2: WhatsApp Service & Alert History
- [x] Task: Write failing tests for `whatsapp_service.py` and `alerts` persistence
  - [x] Test `wa.me` URL formatting and URL encoding
  - [x] Test alert creation endpoint logs into `alerts` only when user/guardian consent is verified
- [x] Task: Implement `services/whatsapp_service.py` and alert controller
  - [x] Implement swappable single-function alert dispatcher in `whatsapp_service.py`
  - [x] Implement `controllers/alert_controller.py` and `schemas/alert.py`
- [x] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase: Review Fixes
- [x] Task: Apply review suggestions 6727973
