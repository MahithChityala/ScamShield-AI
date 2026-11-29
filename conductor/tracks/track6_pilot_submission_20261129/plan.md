# Implementation Plan: Track 6 — Pilot and Submission

## Phase 1: Pilot Telemetry Backend & `/pilot` Dashboard
- [ ] Task: Write failing tests for `pilot_logs` ingestion and metrics aggregation endpoint
  - [ ] Test verdict latency, hang-up rate (>= 80% target), and guardian alert open-time aggregation
- [ ] Task: Implement `pilot_logs` telemetry service, controller, and `/pilot` frontend dashboard
  - [ ] Implement `services/pilot_service.py` and `controllers/pilot_controller.py`
  - [ ] Implement `/pilot` dashboard route in `frontend/`
- [ ] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)

## Phase 2: Final Hackathon Submission Document
- [ ] Task: Draft and verify the five-heading hackathon submission document
  - [ ] Ensure all metrics, architecture details, and demo instructions match the implemented codebase
- [ ] Task: Phase Verification & Checkpoint (Refer to `workflow.md`)
