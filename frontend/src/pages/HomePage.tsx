import { Mic } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { OfflineCard } from "../components/OfflineCard";

export function HomePage() {
  const navigate = useNavigate();
  const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;

  return (
    <main className="primary-action-area">
      <p>Tap the button and tell me what happened on your phone or message.</p>
      <button
        type="button"
        className="giant-mic-btn"
        aria-label="Talk to ScamShield"
        onClick={() => navigate("/live")}
      >
        <Mic size={56} aria-hidden="true" />
        <span>Talk Now</span>
      </button>
      {isOffline && <OfflineCard />}
    </main>
  );
}
