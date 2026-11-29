from typing import Literal

from pydantic import BaseModel, Field


class ReputationMatch(BaseModel):
    """Single reputation hit from the scam indicator database."""

    entity_type: str
    indicator: str
    category: str
    risk_hint: str
    notes: str


class AnalyzeResponse(BaseModel):
    """Strict structured verdict returned by POST /api/v1/analyze."""

    transcript: str
    detected_language: str
    risk_level: Literal["LOW", "MEDIUM", "HIGH"]
    scam_category: str
    indicators: list[str] = Field(default_factory=list)
    confidence: float = Field(ge=0.0, le=1.0)
    needs_clarification: bool
    spoken_summary: str
    advice_steps: list[str] = Field(default_factory=list)
    report_id: str | None = None
    reputation_matches: list[ReputationMatch] = Field(default_factory=list)
