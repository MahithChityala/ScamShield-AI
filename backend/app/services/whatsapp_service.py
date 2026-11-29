import re
from urllib.parse import quote


def build_whatsapp_link(phone: str, message: str) -> str:
    """Build a free click-to-send WhatsApp wa.me link."""
    digits = re.sub(r"\D", "", phone)
    if not digits:
        raise ValueError("Guardian phone number must contain digits")
    encoded_message = quote(message, safe="")
    return f"https://wa.me/{digits}?text={encoded_message}"


def dispatch_whatsapp_alert(phone: str, message: str) -> dict[str, str]:
    """Single swappable alert-delivery entry point (wa.me link or Business API)."""
    return {
        "channel": "whatsapp",
        "wa_link": build_whatsapp_link(phone, message),
    }
