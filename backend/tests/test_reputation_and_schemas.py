import pytest
from pydantic import ValidationError


def test_check_reputation_detects_known_scam_entities() -> None:
    """check_reputation should match known scam phone numbers, UPI IDs, and URLs."""
    from services.reputation_service import check_reputation

    phone_hit = check_reputation("+919999000111")
    assert phone_hit["matched"] is True
    assert phone_hit["entity_type"] == "phone"
    assert phone_hit["category"] == "digital_arrest"

    upi_hit = check_reputation("Please pay to cbi-fine@okaxis immediately")
    assert upi_hit["matched"] is True
    assert upi_hit["entity_type"] == "upi"

    url_hit = check_reputation("Update KYC at http://sbi-kyc-update-alert.example/login")
    assert url_hit["matched"] is True
    assert url_hit["entity_type"] == "url"

    clean_miss = check_reputation("Hello Amma, I am coming home for dinner")
    assert clean_miss["matched"] is False


def test_analyze_response_schema_rejects_safe_verdict() -> None:
    """AnalyzeResponse must only allow LOW, MEDIUM, or HIGH — never SAFE."""
    from schemas.analysis import AnalyzeResponse

    valid = AnalyzeResponse(
        transcript="No suspicious phrases.",
        detected_language="en-IN",
        risk_level="LOW",
        scam_category="none",
        indicators=[],
        confidence=0.8,
        needs_clarification=False,
        spoken_summary="No warning signs found, but I cannot be sure.",
        advice_steps=["Hang up if unsure", "Send no money or OTP", "Call 1930 if worried"],
    )
    assert valid.risk_level == "LOW"

    with pytest.raises(ValidationError):
        AnalyzeResponse(
            transcript="All good",
            detected_language="en-IN",
            risk_level="SAFE",  # type: ignore[arg-type]
            scam_category="none",
            indicators=[],
            confidence=0.9,
            needs_clarification=False,
            spoken_summary="Safe",
            advice_steps=[],
        )
