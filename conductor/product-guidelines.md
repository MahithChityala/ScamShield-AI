# Product Guidelines — ScamShield AI

## Voice, Tone & Messaging
- **Calm and Reassuring:** Never blame, scold, or alarm the user. Use short, clear sentences.
- **No False Certainty:** Never declare any call, message, or link "safe". The lowest risk verdict (`LOW`) must always state: *"no warning signs found, but I cannot be sure"*.
- **Concise Explanations:** Limit agent explanations to three short sentences and provide three clear safety steps: hang up, send no money or OTP, and call 1930.
- **Language & Code-Mixing:** Automatically detect and respond in the user's spoken language (Telugu, Hindi, Tamil, Kannada, English, and mixed speech such as Tenglish, Hinglish, Tanglish) without requiring manual language selection.

## Visual & Accessibility Standards
- **Typography:** Body and interactive text must be `20px` or larger.
- **Contrast:** High-contrast color palette suitable for users 55+ and low-vision accessibility.
- **Simplicity:** One main action per screen; avoid cluttered navigation or dense forms.
- **Verdict Signaling:** Clear color coding (`red` = HIGH, `amber` = MEDIUM, `green` = LOW) paired with unambiguous text and spoken output.

## Privacy & Consent
- **Explicit Guardian Consent:** Never contact or alert a guardian unless the user has explicitly consented (spoken or tapped) and the guardian consent flag is enabled.
- **Zero Raw Audio Storage:** Store only transcripts, detected language, and verdicts. Never persist raw audio recordings.
