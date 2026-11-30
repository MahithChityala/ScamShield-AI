import { CheckCircle2, PhoneCall, ShieldAlert, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  AnalysisVerdict,
  fetchGuardians,
  getActiveUserId,
  GuardianRecord,
  recordPilotLog,
  sendGuardianAlert,
} from "../services/api";

const LOW_UNCERTAINTY = "No warning signs found, but I cannot be sure.";

export function VerdictPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as { verdict?: AnalysisVerdict } | null;
  const verdict = state?.verdict;

  const [consentedGuardians, setConsentedGuardians] = useState<GuardianRecord[]>([]);
  const [selectedGuardianId, setSelectedGuardianId] = useState<string>("");
  const [alertStatus, setAlertStatus] = useState<string>("");
  const [outcomeMessage, setOutcomeMessage] = useState<string>("");
  const [waLink, setWaLink] = useState<string | null>(null);
  const [mountedAt] = useState<number>(() => Date.now());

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
    const activeUserId = getActiveUserId();
    fetchGuardians(activeUserId)
      .then((list) => {
        const consented = list.filter((g) => g.consent);
        setConsentedGuardians(consented);
        if (consented.length > 0) {
          setSelectedGuardianId(consented[0].id);
        }
      })
      .catch(() => {});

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
      let targetId = selectedGuardianId || consentedGuardians[0]?.id;
      if (!targetId) {
        const latest = await fetchGuardians(activeUserId);
        const consented = latest.filter((g) => g.consent);
        setConsentedGuardians(consented);
        targetId = consented[0]?.id;
      }
      if (!targetId) {
        setAlertStatus("Please enable guardian consent in My Profile & Family first.");
        return;
      }
      const alert = await sendGuardianAlert({
        user_id: activeUserId,
        guardian_id: targetId,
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
        <div className="app-header-top">
          <h2>Verdict: {verdict.risk_level}</h2>
          <span className="badge">{verdict.detected_language}</span>
        </div>
        <span className="badge">Category: {verdict.scam_category}</span>
      </div>

      <p>{summaryText}</p>

      {verdict.indicators.length > 0 && (
        <div className="indicator-list" aria-label="Warning indicators">
          {verdict.indicators.map((indicator) => (
            <span key={indicator} className="badge">
              {indicator}
            </span>
          ))}
        </div>
      )}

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

      <div className="nav-bar">
        <button
          type="button"
          className="btn"
          onClick={() => {
            setOutcomeMessage("Great — you hung up safely.");
            const activeId = getActiveUserId();
            void recordPilotLog({
              user_id: activeId !== "demo-senior-1" ? activeId : null,
              report_id: verdict.report_id,
              verdict_latency_ms: 0,
              action_taken: "hung_up",
              detected_language: verdict.detected_language,
            });
          }}
        >
          <CheckCircle2 size={20} aria-hidden="true" />
          I Hung Up
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setOutcomeMessage("Great — you refused payment and protected your money.");
            const activeId = getActiveUserId();
            void recordPilotLog({
              user_id: activeId !== "demo-senior-1" ? activeId : null,
              report_id: verdict.report_id,
              verdict_latency_ms: 0,
              action_taken: "refused_payment",
              detected_language: verdict.detected_language,
            });
          }}
        >
          <CheckCircle2 size={20} aria-hidden="true" />
          I Refused Payment
        </button>
        <a className="btn btn-helpline" href="tel:1930">
          <PhoneCall size={20} aria-hidden="true" />
          Call 1930
        </a>
      </div>

      {outcomeMessage && <p role="status">{outcomeMessage}</p>}

      {consentedGuardians.length > 1 && (
        <div className="field">
          <label htmlFor="guardian-select">Choose family member</label>
          <select
            id="guardian-select"
            value={selectedGuardianId}
            onChange={(e) => setSelectedGuardianId(e.target.value)}
          >
            {consentedGuardians.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} ({g.relationship_label ?? "Family"})
              </option>
            ))}
          </select>
        </div>
      )}

      <button type="button" className="btn btn-primary" onClick={() => void handleAlertFamily()}>
        <ShieldAlert size={22} aria-hidden="true" />
        Yes, Alert My Family
      </button>

      {alertStatus && <p role="status">{alertStatus}</p>}
      {waLink && (
        <a
          className="btn btn-primary"
          href={waLink}
          target="_blank"
          rel="noreferrer"
          onClick={() => {
            const activeId = getActiveUserId();
            void recordPilotLog({
              user_id: activeId !== "demo-senior-1" ? activeId : null,
              report_id: verdict.report_id,
              verdict_latency_ms: 0,
              alert_opened_seconds: Math.max(1, Math.round((Date.now() - mountedAt) / 1000)),
              detected_language: verdict.detected_language,
            });
          }}
        >
          Open WhatsApp Alert
        </a>
      )}
    </main>
  );
}
