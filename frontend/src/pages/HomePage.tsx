import { Mic, PhoneCall } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { OfflineCard } from "../components/OfflineCard";

interface HomePageProps {
  activeUserName?: string;
}

export function HomePage({ activeUserName }: HomePageProps) {
  const navigate = useNavigate();
  const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
  const hasProfile = activeUserName && activeUserName !== "Set Profile";

  return (
    <main className="primary-action-area">
      <div className="app-header-top">
        {hasProfile ? (
          <h2>Hello, {activeUserName}</h2>
        ) : (
          <h2>Welcome to ScamShield</h2>
        )}
        <span className="badge">{isOffline ? "Offline" : "Online & Ready"}</span>
      </div>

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

      <a className="btn btn-helpline" href="tel:1930">
        <PhoneCall size={22} aria-hidden="true" />
        Call 1930 Helpline
      </a>

      {isOffline && <OfflineCard />}
    </main>
  );
}
