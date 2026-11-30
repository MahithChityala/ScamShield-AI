import json
from collections.abc import AsyncGenerator
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession

from config import Settings
from database import get_db
from main import app


def test_genai_service_text_analysis_enforces_prompt_and_reputation(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """genai_service should call google-genai with code-mixing + safety-bias prompt and reputation."""
    from services import genai_service

    fake_response_payload = {
        "transcript": "Sir please install AnyDesk and share OTP on +919999000111",
        "detected_language": "Hinglish",
        "risk_level": "HIGH",
        "scam_category": "digital_arrest",
        "indicators": ["AnyDesk request", "OTP request"],
        "confidence": 0.96,
        "needs_clarification": False,
        "spoken_summary": "This looks like a digital arrest scam. Do not share your OTP. Hang up now.",
        "advice_steps": ["Hang up", "Send no money or OTP", "Call 1930"],
    }

    captured_kwargs: dict = {}

    def fake_generate_content(**kwargs):
        captured_kwargs.update(kwargs)
        return SimpleNamespace(text=json.dumps(fake_response_payload))

    fake_client = MagicMock()
    fake_client.models.generate_content.side_effect = fake_generate_content
    monkeypatch.setattr(genai_service, "_build_genai_client", lambda api_key: fake_client)

    settings = Settings(
        _env_file=None,
        gemini_api_key="test-key",
        gemini_text_model="gemini-test-model",
    )

    result = genai_service.analyze_content(
        settings=settings,
        text="Sir please install AnyDesk and share OTP on +919999000111",
    )

    assert captured_kwargs["model"] == "gemini-test-model"
    assert result.risk_level == "HIGH"
    assert result.detected_language == "Hinglish"
    assert len(result.reputation_matches) == 1
    assert result.reputation_matches[0].indicator == "+919999000111"
    system_prompt = captured_kwargs["config"].system_instruction
    assert "AnyDesk" in system_prompt
    assert "no warning signs found, but I cannot be sure" in system_prompt


def test_genai_service_normalizes_low_verdict_never_safe(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """If model outputs SAFE or LOW, service must normalize to LOW with uncertainty wording."""
    from services import genai_service

    fake_payload = {
        "transcript": "Amma I will call you tonight",
        "detected_language": "Tenglish",
        "risk_level": "SAFE",
        "scam_category": "none",
        "indicators": [],
        "confidence": 0.7,
        "needs_clarification": False,
        "spoken_summary": "This message is completely safe.",
        "advice_steps": ["Stay alert", "Send no money or OTP", "Call 1930 if unsure"],
    }
    fake_client = MagicMock()
    fake_client.models.generate_content.return_value = SimpleNamespace(
        text=json.dumps(fake_payload)
    )
    monkeypatch.setattr(genai_service, "_build_genai_client", lambda api_key: fake_client)

    settings = Settings(
        _env_file=None,
        gemini_api_key="test-key",
        gemini_text_model="gemini-test-model",
    )
    result = genai_service.analyze_content(settings=settings, text="Amma I will call you tonight")

    assert result.risk_level == "LOW"
    assert "no warning signs found, but i cannot be sure" in result.spoken_summary.lower()


def test_post_analyze_endpoint_persists_report_without_raw_audio(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """POST /api/v1/analyze should return AnalyzeResponse and persist ScamReport."""
    from controllers import analyze_controller
    from schemas.analysis import AnalyzeResponse

    mock_session = AsyncMock(spec=AsyncSession)

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    monkeypatch.setattr(
        analyze_controller,
        "analyze_content",
        lambda **kwargs: AnalyzeResponse(
            transcript="Your SBI KYC is blocked, click link",
            detected_language="en-IN",
            risk_level="HIGH",
            scam_category="fake_kyc",
            indicators=["KYC urgency"],
            confidence=0.92,
            needs_clarification=False,
            spoken_summary="This looks like a fake KYC scam.",
            advice_steps=["Hang up", "Send no money or OTP", "Call 1930"],
            reputation_matches=[],
        ),
    )

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            response = client.post(
                "/api/v1/analyze",
                data={"text": "Your SBI KYC is blocked, click link"},
            )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 200
    body = response.json()
    assert body["risk_level"] == "HIGH"
    assert body["report_id"] is not None
    mock_session.add.assert_called_once()
    mock_session.commit.assert_awaited_once()


def test_post_analyze_requires_text_or_file() -> None:
    """POST /api/v1/analyze should return 400 if neither text nor file is provided."""
    mock_session = AsyncMock(spec=AsyncSession)

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            response = client.post("/api/v1/analyze")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 400


def test_post_analyze_accepts_audio_file_without_storing_raw_audio(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """POST /api/v1/analyze should accept an audio upload and pass bytes in memory only."""
    from controllers import analyze_controller
    from schemas.analysis import AnalyzeResponse

    mock_session = AsyncMock(spec=AsyncSession)

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    captured: dict = {}

    def fake_analyze(**kwargs):
        captured.update(kwargs)
        return AnalyzeResponse(
            transcript="Sir share OTP now",
            detected_language="Hinglish",
            risk_level="HIGH",
            scam_category="otp_theft",
            indicators=["OTP request"],
            confidence=0.94,
            needs_clarification=False,
            spoken_summary="Someone asked for your OTP. Hang up now.",
            advice_steps=["Hang up", "Send no money or OTP", "Call 1930"],
            reputation_matches=[],
        )

    monkeypatch.setattr(analyze_controller, "analyze_content", fake_analyze)

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            response = client.post(
                "/api/v1/analyze",
                files={"file": ("call.wav", b"RIFFDATA", "audio/wav")},
            )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 200
    assert captured["file_bytes"] == b"RIFFDATA"
    assert captured["mime_type"] == "audio/wav"
    persisted_report = mock_session.add.call_args.args[0]
    assert persisted_report.transcript == "Sir share OTP now"
    assert not hasattr(persisted_report, "raw_audio")


def test_genai_service_raises_value_error_on_invalid_json(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """genai_service should raise ValueError if Gemini returns malformed JSON."""
    from services import genai_service

    fake_client = MagicMock()
    fake_client.models.generate_content.return_value = SimpleNamespace(text="not-json")
    monkeypatch.setattr(genai_service, "_build_genai_client", lambda api_key: fake_client)

    settings = Settings(
        _env_file=None,
        gemini_api_key="test-key",
        gemini_text_model="gemini-test-model",
    )
    with pytest.raises(ValueError, match="invalid JSON"):
        genai_service.analyze_content(settings=settings, text="test")


def test_get_reports_returns_past_transcripts_and_verdicts() -> None:
    """GET /api/v1/reports should return persisted ScamReport summaries."""
    from datetime import datetime, timezone
    from unittest.mock import MagicMock
    from models.scam_report import ScamReport

    report = ScamReport(
        id="rep-1",
        user_id="user-1",
        source="check_message",
        transcript="Share OTP",
        detected_language="Hinglish",
        risk_level="HIGH",
        scam_category="otp_theft",
        indicators=["OTP"],
        confidence=0.95,
        spoken_summary="Do not share OTP.",
        advice_steps=["Hang up", "Send no money or OTP", "Call 1930"],
        created_at=datetime.now(timezone.utc),
    )
    mock_session = AsyncMock(spec=AsyncSession)
    list_result = MagicMock()
    list_result.scalars.return_value.all.return_value = [report]
    mock_session.execute.return_value = list_result

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield mock_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            resp = client.get("/api/v1/reports?user_id=user-1")
    finally:
        app.dependency_overrides.clear()

    assert resp.status_code == 200
    assert resp.json()[0]["report_id"] == "rep-1"
    executed_stmt = str(mock_session.execute.call_args.args[0])
    assert "WHERE scam_reports.user_id" in executed_stmt
