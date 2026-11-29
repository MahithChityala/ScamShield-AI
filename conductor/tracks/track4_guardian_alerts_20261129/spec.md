# Specification: Track 4 — Guardian Alerts

## Overview
Implement Guardian CRUD with explicit consent tracking and `whatsapp_service.py` to generate WhatsApp click-to-send (`wa.me`) alert links, logging all alert dispatches in the `alerts` table.

## Functional Requirements
1. **Guardian CRUD:**
   - Create, read, update, and delete guardian contacts linked to a user.
   - Store an explicit `consent` flag per guardian; enforce that no alert can be sent or generated without consent.
2. **WhatsApp Alert Service (`whatsapp_service.py`):**
   - Build `https://wa.me/<number>?text=<url-encoded message>` links containing a calm, clear scam summary and safety context.
   - Keep alert dispatch behind a single service function so paid WhatsApp Business API (or optional Telegram bot) can be swapped in later.
3. **Alert History (`alerts` table):**
   - Record every triggered alert with timestamp, user/guardian IDs, report/verdict reference, and delivery channel.
   - Reject any alert request where consent is false or missing.

## Acceptance Criteria
- Guardian CRUD endpoints work end-to-end and persist `consent` state.
- `whatsapp_service.py` generates valid `wa.me` URLs with properly encoded message payloads.
- Attempting to send an alert without consent is rejected (HTTP 403/400) and not logged as sent.
- Consented alerts are logged in `alerts`.
