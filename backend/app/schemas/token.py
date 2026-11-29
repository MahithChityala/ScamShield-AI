from typing import Any

from pydantic import BaseModel


class LiveToolDeclaration(BaseModel):
    """Function declaration exposed to the Gemini Live voice agent."""

    name: str
    description: str
    parameters: dict[str, Any]


class LiveTokenResponse(BaseModel):
    """Ephemeral token and Live session configuration returned to the browser."""

    token: str
    model: str
    expires_at: str
    system_instruction: str
    tools: list[LiveToolDeclaration]
