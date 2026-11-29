# Implementation Plan: Track 4 — Guardian Alerts

## Phase 1: Guardian CRUD & Consent Enforcement
- [ ] Task: Write failing tests for Guardian CRUD endpoints and consent flag validation
  - [ ] Test create/list/update/delete guardian with `consent` boolean
  - [ ] Test that alert generation fails when `consent` is false
- [ ] Task: Implement Guardian schemas, service, and controller endpoints
  - [ ] Implement `schemas/guardian.py` and `services/guardian_service.py`
  - [ ] Implement `controllers/guardian_controller.py`
- [ ] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase 2: WhatsApp Service & Alert History
- [ ] Task: Write failing tests for `whatsapp_service.py` and `alerts` persistence
  - [ ] Test `wa.me` URL formatting and URL encoding
  - [ ] Test alert creation endpoint logs into `alerts` only when user/guardian consent is verified
- [ ] Task: Implement `services/whatsapp_service.py` and alert controller
  - [ ] Implement swappable single-function alert dispatcher in `whatsapp_service.py`
  - [ ] Implement `controllers/alert_controller.py` and `schemas/alert.py`
- [ ] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)
