import json
from typing import Any

from google import genai
from google.genai import types

from config import Settings
from schemas.analysis import AnalyzeResponse, ReputationMatch
from services.reputation_service import check_reputation

LOW_UNCERTAINTY_TEXT = "No warning signs found, but I cannot be sure."

ANALYSIS_SYSTEM_INSTRUCTION = """You are ScamShield AI, a calm, never-blaming scam protection advisor for Indian senior citizens (55+) and first-time smartphone users.

Language & Code-Mixing Rules:
- Understand Telugu, Hindi, Tamil, Kannada, English, and mixed speech (Tenglish, Hinglish, Tanglish).
- Detect the user's primary language and reply in `spoken_summary` and `advice_steps` in that same language/style using simple, calm words.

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
    response = client.models.generate_content(
        model=settings.gemini_text_model,
        contents=contents,
        config=types.GenerateContentConfig(
            system_instruction=ANALYSIS_SYSTEM_INSTRUCTION,
            response_mime_type="application/json",
            temperature=0.1,
        ),
    )

    try:
        raw_data = json.loads(response.text or "{}")
    except json.JSONDecodeError as exc:
        raise ValueError("Model returned invalid JSON response") from exc
    combined_text = f"{text or ''} {raw_data.get('transcript', '')}".strip()
    rep_result = check_reputation(combined_text)
    rep_matches = [ReputationMatch(**m) for m in rep_result.get("matches", [])]

    return _normalize_verdict(raw_data, rep_matches)
