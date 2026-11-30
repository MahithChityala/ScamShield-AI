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


def build_telegram_bot_payload(
    chat_id: str,
    message: str,
    bot_token: str | None = None,
) -> dict[str, str] | None:
    """Optional Telegram alert helper; returns None when bot_token is not configured."""
    if not bot_token:
        return None
    return {
        "url": f"https://api.telegram.org/bot{bot_token}/sendMessage",
        "chat_id": chat_id,
        "text": message,
    }
