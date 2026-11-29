# Product Definition — ScamShield AI

**ScamShield AI** is a voice-first web app that protects Indian senior citizens and first-time smartphone users from phone and message scams (digital arrest, fake KYC, OTP theft, UPI and courier fraud).

## Users
Adults 55+, low digital literacy, speaking Telugu, Hindi, Tamil, Kannada, English and mixed speech (Tenglish, Hinglish, Tanglish). A guardian (family member) is a passive second user who only receives alerts.

## Core Experience
One giant mic button. The person talks to a voice agent in their own language. The agent detects the language itself (no language buttons) and switches if the person switches. It asks at most two short follow-ups, explains in three short sentences, gives three safety steps (hang up, send no money or OTP, call 1930), and offers a family alert.

## Rules That Never Change
- Never declare anything "safe". Lowest verdict is "no warning signs found, but I cannot be sure".
- A guardian is contacted only after the person clearly says yes (spoken or tapped).
- Store transcripts and verdicts only. Never store raw audio.
- Calm, never blaming tone. Text is 20px or larger, high contrast, one main action per screen.

## Screens (Single-Page App)
- Home (mic)
- Live Call
- Verdict (red/amber/green)
- Check a Message (upload screenshot, recording or link)
- My Family (guardian setup and consent)
- History
- Pilot dashboard

## Success Metric
In a 50-senior pilot, at least 80% hang up and refuse payment after the verdict; verdict within 5 seconds of the person finishing; guardian alert opened within 2 minutes.

## Architectural Notes (Changes from Initial Design)
1. **Live voice, not record-then-upload:** The primary flow uses the Gemini Live API. The upload endpoint stays as Track 2 (fallback and Check a Message).
2. **No language pills:** The agent detects language itself; `users.preferred_language` is kept only as a fallback default.
3. **Consent before alerts:** Alerts require explicit user confirmation (spoken or tapped).
4. **No "SAFE" verdict:** Lowest risk level is `LOW` with "no warning signs found, but I cannot be sure".
5. **Security & privacy:** Ephemeral tokens, session resumption, `check_reputation` and `send_guardian_alert` tools, `alerts` table, consent flag, and strict prohibition against storing raw audio.
6. **WhatsApp first:** WhatsApp click-to-send (`wa.me`) is the primary alert path; Telegram is optional.
