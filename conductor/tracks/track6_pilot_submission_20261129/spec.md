# Specification: Track 6 — Pilot and Submission

## Overview
Add pilot telemetry logging into `pilot_logs`, build the `/pilot` dashboard to track the 50-senior pilot success metrics, and produce the final five-heading hackathon submission document.

## Functional Requirements
1. **Pilot Telemetry (`pilot_logs`):**
   - Log key pilot events: session start, verdict latency (target `< 5s`), user action after verdict (hung up / refused payment — target `>= 80%`), guardian alert opened timestamp (target `< 2 min`), and language detected.
   - Expose backend endpoints to record and aggregate pilot metrics.
2. **Pilot Dashboard (`/pilot`):**
   - Frontend `/pilot` route displaying aggregate pilot KPIs: hang-up/refusal rate, median/p95 verdict latency, guardian alert open time, and language breakdown.
3. **Final Hackathon Document:**
   - Create the final five-heading hackathon submission document summarizing problem, solution, architecture, pilot metrics/validation, and next steps.

## Acceptance Criteria
- Telemetry events persist cleanly in `pilot_logs` without storing raw audio.
- `/pilot` dashboard renders live aggregated metrics from the backend.
- Final five-heading hackathon document is complete and accurate against the implemented system.
