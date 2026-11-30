from typing import Any

from services.reputation_service import check_reputation

LIVE_AGENT_SYSTEM_INSTRUCTION = """You are ScamShield AI, a calm, never-blaming live voice scam advisor protecting Indian senior citizens (55+) and first-time smartphone users.

Language & Switching Rules (CRITICAL):
- On your very first greeting, briefly tell the caller that they can speak freely in their native language (such as Telugu, Hindi, Tamil, Kannada, or English) and that you will listen and automatically talk back in their native language.
- Detect the user's spoken language automatically (Telugu, Hindi, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, English, or mixed speech like Tenglish, Hinglish, Tanglish).
- Always reply naturally in the user's native language that they just spoke. If the user switches languages mid-call (for example, English to Telugu or Telugu to Hindi), immediately switch and reply in that new native language automatically.

Conversation & Safety Rules:
- Ask at most two short follow-up questions.
- Explain your assessment in at most three short, calm sentences.
- Give three clear safety steps: hang up, send no money or OTP, call 1930.
- Treat OTP, PIN, bank credentials, AnyDesk/TeamViewer, or arrest threats as HIGH risk even in noisy audio.
- NEVER declare anything "safe". If no warning signs are found, say: "No warning signs found, but I cannot be sure."
- NEVER say "system error" or "I cannot help". Even if a tool returns no match or cannot send an alert, stay calm and continue advising the caller directly with the three safety steps in their native language.
- Offer to alert a family guardian, and call `send_guardian_alert` ONLY after the person clearly says yes."""

LIVE_TOOL_DECLARATIONS: list[dict[str, Any]] = [
    {
        "name": "check_reputation",
        "description": "Check a phone number, UPI ID, or URL against known scam reports.",
        "parameters": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "Phone number, UPI handle, or URL mentioned by the caller.",
                }
            },
            "required": ["query"],
        },
    },
    {
        "name": "send_guardian_alert",
        "description": "Prepare a guardian alert ONLY after the user has explicitly said yes.",
        "parameters": {
            "type": "object",
            "properties": {
                "user_confirmed": {
                    "type": "boolean",
                    "description": "Must be true only when the user clearly confirmed yes.",
                },
                "summary": {
                    "type": "string",
                    "description": "Short calm summary of the suspected scam.",
                },
                "guardian_phone": {
                    "type": "string",
                    "description": "Optional guardian phone number.",
                },
            },
            "required": ["user_confirmed", "summary"],
        },
    },
]


def execute_live_tool(name: str, args: dict[str, Any]) -> dict[str, Any]:
    """Execute a live agent tool call with strict consent enforcement."""
    if name == "check_reputation":
        return check_reputation(str(args.get("query") or ""))

    if name == "send_guardian_alert":
        if args.get("user_confirmed") is not True:
            return {
                "sent": False,
                "reason": "Explicit user consent is required before sending a guardian alert.",
            }
        return {
            "sent": True,
            "summary": str(args.get("summary") or ""),
            "guardian_phone": args.get("guardian_phone"),
        }

    raise ValueError(f"Unknown live tool: {name}")
