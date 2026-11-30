import { ShieldAlert, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  AnalysisVerdict,
  fetchGuardians,
  getActiveUserId,
  sendGuardianAlert,
} from "../services/api";

const LOW_UNCERTAINTY = "No warning signs found, but I cannot be sure.";

export function VerdictPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as { verdict?: AnalysisVerdict } | null;
  const verdict = state?.verdict;

  const [alertStatus, setAlertStatus] = useState<string>("");
  const [waLink, setWaLink] = useState<string | null>(null);

  const summaryText = verdict
    ? verdict.risk_level === "LOW" &&
      !verdict.spoken_summary.toLowerCase().includes("no warning signs found, but i cannot be sure")
      ? LOW_UNCERTAINTY
      : verdict.spoken_summary
    : "";

  const speakVerdict = () => {
    if (!verdict || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    const textToSpeak = `${summaryText} ${verdict.advice_steps.join(". ")}`;
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(textToSpeak));
  };

  useEffect(() => {
    speakVerdict();
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [verdict?.report_id, summaryText]);

  if (!verdict) {
    return (
      <main className="card">
        <h2>No Verdict Yet</h2>
        <p>Start a live call or check a message first.</p>
        <button type="button" className="btn btn-primary" onClick={() => navigate("/")}>
          Go Home
        </button>
      </main>
    );
  }

  const cardClass =
    verdict.risk_level === "HIGH"
      ? "card verdict-high"
      : verdict.risk_level === "MEDIUM"
        ? "card verdict-medium"
        : "card verdict-low";

  const handleAlertFamily = async () => {
    const activeUserId = getActiveUserId();
    try {
      const guardians = await fetchGuardians(activeUserId);
      const consented = guardians.find((g) => g.consent);
      if (!consented) {
        setAlertStatus("Please enable guardian consent in My Family first.");
        return;
      }
      const alert = await sendGuardianAlert({
        user_id: activeUserId,
        guardian_id: consented.id,
        report_id: verdict.report_id,
        message: `ScamShield Alert (${verdict.risk_level}): ${summaryText}`,
        user_confirmed: true,
      });
      setWaLink(alert.wa_link ?? null);
      setAlertStatus("Ready to send WhatsApp alert to your family member.");
    } catch {
      setAlertStatus("Could not prepare guardian alert right now.");
    }
  };

  return (
    <main className={cardClass}>
      <div className="app-header">
        <h2>Verdict: {verdict.risk_level}</h2>
        <span className="badge">{verdict.detected_language}</span>
      </div>

      <p>{summaryText}</p>

      <button type="button" className="btn" onClick={speakVerdict}>
        <Volume2 size={22} aria-hidden="true" />
        Read Verdict Aloud
      </button>

      <h3>3 Safety Steps</h3>
      <ol>
        {verdict.advice_steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <button type="button" className="btn btn-primary" onClick={() => void handleAlertFamily()}>
        <ShieldAlert size={22} aria-hidden="true" />
        Yes, Alert My Family
      </button>

      {alertStatus && <p role="status">{alertStatus}</p>}
      {waLink && (
        <a className="btn btn-primary" href={waLink} target="_blank" rel="noreferrer">
          Open WhatsApp Alert
        </a>
      )}
    </main>
  );
}
