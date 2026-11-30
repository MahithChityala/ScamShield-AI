import json
from datetime import datetime, timedelta, timezone
from typing import Any

from google import genai
from google.genai import types

from config import Settings
from schemas.analysis import AnalyzeResponse, ReputationMatch
from schemas.token import LiveTokenResponse, LiveToolDeclaration
from services.live_tools_service import LIVE_AGENT_SYSTEM_INSTRUCTION, LIVE_TOOL_DECLARATIONS
from services.reputation_service import check_reputation

LOW_UNCERTAINTY_TEXT = "No warning signs found, but I cannot be sure."

ANALYSIS_SYSTEM_INSTRUCTION = """You are ScamShield AI, a calm, never-blaming scam protection advisor for Indian senior citizens (55+) and first-time smartphone users.

Language & Code-Mixing Rules:
- Listen to and understand the person's native language automatically: Telugu, Hindi, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, English, and mixed speech (Tenglish, Hinglish, Tanglish).
- Detect the user's primary native language from the text, screenshot, or audio and automatically write `spoken_summary` and `advice_steps` in that exact same native language/style using simple, calm words.

Safety Bias Rules (CRITICAL):
- Requests for OTP, PIN, CVV, bank credentials, UPI PIN, screen-sharing apps (AnyDesk, TeamViewer, QuickSupport), or threats of "digital arrest", CBI/police/customs action MUST raise `risk_level` to HIGH even when audio is noisy or partial.
- NEVER declare anything "safe". The only allowed `risk_level` values are LOW, MEDIUM, or HIGH.
- When `risk_level` is LOW, `spoken_summary` MUST include: "no warning signs found, but I cannot be sure".

Output Rules:
- Return strict JSON matching the schema with keys:
  transcript, detected_language, risk_level, scam_category, indicators, confidence, needs_clarification, spoken_summary, advice_steps.
- Keep `spoken_summary` to at most 3 short, calm sentences.
- Provide 3 clear `advice_steps` (hang up, send no money or OTP, call 1930)."""


def _build_genai_client(api_key: str) -> genai.Client:
    """Instantiate the official google-genai Client."""
    return genai.Client(api_key=api_key)


def _build_live_auth_client(api_key: str) -> genai.Client:
    """Instantiate google-genai Client configured for v1alpha ephemeral tokens."""
    return genai.Client(api_key=api_key, http_options={"api_version": "v1alpha"})


def mint_ephemeral_token(*, settings: Settings) -> LiveTokenResponse:
    """Mint a short-lived ephemeral token for browser Gemini Live WebSocket access."""
    if not settings.gemini_api_key:
        raise ValueError("GEMINI_API_KEY is required")
    if not settings.gemini_live_model:
        raise ValueError("GEMINI_LIVE_MODEL is required")

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=30)
    new_session_expires_at = now + timedelta(minutes=5)

    client = _build_live_auth_client(settings.gemini_api_key)
    auth_token = client.auth_tokens.create(
        config=types.CreateAuthTokenConfig(
            uses=1,
            expire_time=expires_at,
            new_session_expire_time=new_session_expires_at,
        )
    )

    return LiveTokenResponse(
        token=str(auth_token.name),
        model=settings.gemini_live_model,
        expires_at=expires_at.isoformat(),
        system_instruction=LIVE_AGENT_SYSTEM_INSTRUCTION,
        tools=[LiveToolDeclaration(**tool) for tool in LIVE_TOOL_DECLARATIONS],
    )


def _normalize_verdict(raw_data: dict[str, Any], reputation_matches: list[ReputationMatch]) -> AnalyzeResponse:
    """Enforce strict safety invariants on model output."""
    raw_risk = str(raw_data.get("risk_level", "MEDIUM")).upper()
    if raw_risk not in {"LOW", "MEDIUM", "HIGH"}:
        # Map any disallowed label such as SAFE to LOW with mandatory uncertainty phrasing.
        raw_risk = "LOW"

    if reputation_matches:
        raw_risk = "HIGH"

    spoken_summary = str(raw_data.get("spoken_summary") or "").strip()
    if raw_risk == "LOW" and "no warning signs found, but i cannot be sure" not in spoken_summary.lower():
        spoken_summary = LOW_UNCERTAINTY_TEXT

    advice_steps = raw_data.get("advice_steps") or [
        "Hang up the call",
        "Send no money or OTP",
        "Call 1930",
    ]

    return AnalyzeResponse(
        transcript=str(raw_data.get("transcript") or ""),
        detected_language=str(raw_data.get("detected_language") or "en-IN"),
        risk_level=raw_risk,  # type: ignore[arg-type]
        scam_category=str(raw_data.get("scam_category") or "unknown"),
        indicators=[str(item) for item in (raw_data.get("indicators") or [])],
        confidence=float(raw_data.get("confidence", 0.7)),
        needs_clarification=bool(raw_data.get("needs_clarification", False)),
        spoken_summary=spoken_summary,
        advice_steps=[str(step) for step in advice_steps],
        reputation_matches=reputation_matches,
    )


def analyze_content(
    *,
    settings: Settings,
    text: str | None = None,
    file_bytes: bytes | None = None,
    mime_type: str | None = None,
) -> AnalyzeResponse:
    """Analyze text, audio, or image input with Gemini and reputation lookup."""
    if not settings.gemini_api_key:
        raise ValueError("GEMINI_API_KEY is required")
    if not settings.gemini_text_model:
        raise ValueError("GEMINI_TEXT_MODEL is required")

    contents: list[Any] = []
    if text:
        contents.append(text)
    if file_bytes and mime_type:
        contents.append(types.Part.from_bytes(data=file_bytes, mime_type=mime_type))

    if not contents:
        raise ValueError("Either text or file_bytes with mime_type must be provided")

    client = _build_genai_client(settings.gemini_api_key)
    candidate_models = list(
        dict.fromkeys(
            [
                settings.gemini_text_model,
                "gemini-3.5-flash-lite",
                "gemini-3.1-flash-lite",
            ]
        )
    )
    response = None
    last_exc: Exception | None = None
    for model_name in candidate_models:
        if not model_name:
            continue
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=ANALYSIS_SYSTEM_INSTRUCTION,
                    response_mime_type="application/json",
                    temperature=0.1,
                ),
            )
            break
        except Exception as exc:
            last_exc = exc

    if response is None:
        if text:
            rep_result = check_reputation(text)
            rep_matches = [ReputationMatch(**m) for m in rep_result.get("matches", [])]
            lowered = text.lower()
            high_keywords = [
                "otp",
                "pin",
                "cvv",
                "upi",
                "kyc",
                "anydesk",
                "teamviewer",
                "quicksupport",
                "digital arrest",
                "cbi",
                "police",
                "customs",
                "bit.ly",
                "blocked",
            ]
            matched_kw = [kw for kw in high_keywords if kw in lowered]
            is_high = bool(rep_matches or matched_kw)
            return _normalize_verdict(
                {
                    "transcript": text,
                    "detected_language": "en-IN",
                    "risk_level": "HIGH" if is_high else "LOW",
                    "scam_category": "suspected_scam" if is_high else "message_review",
                    "indicators": matched_kw,
                    "confidence": 0.85 if is_high else 0.5,
                    "needs_clarification": False,
                    "spoken_summary": (
                        "Warning signs were found in this message. Do not click links, share OTP, or send money. Hang up and call 1930."
                        if is_high
                        else LOW_UNCERTAINTY_TEXT
                    ),
                    "advice_steps": [
                        "Hang up or close the message",
                        "Send no money or OTP",
                        "Call 1930",
                    ],
                },
                rep_matches,
            )
        assert last_exc is not None
        raise last_exc

    try:
        raw_data = json.loads(response.text or "{}")
    except json.JSONDecodeError as exc:
        raise ValueError("Model returned invalid JSON response") from exc
    combined_text = f"{text or ''} {raw_data.get('transcript', '')}".strip()
    rep_result = check_reputation(combined_text)
    rep_matches = [ReputationMatch(**m) for m in rep_result.get("matches", [])]

    return _normalize_verdict(raw_data, rep_matches)
