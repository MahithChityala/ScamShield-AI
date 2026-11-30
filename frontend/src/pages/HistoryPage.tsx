import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnalysisVerdict, fetchReports, getActiveUserId } from "../services/api";

export function HistoryPage() {
  const navigate = useNavigate();
  const [reports, setReports] = useState<AnalysisVerdict[]>([]);
  const activeUserId = getActiveUserId();

  useEffect(() => {
    const scopedId = activeUserId !== "demo-senior-1" ? activeUserId : undefined;
    fetchReports(scopedId)
      .then(setReports)
      .catch(() => {});
  }, [activeUserId]);

  const cardClassForRisk = (risk: AnalysisVerdict["risk_level"]) =>
    risk === "HIGH"
      ? "card verdict-high"
      : risk === "MEDIUM"
        ? "card verdict-medium"
        : "card verdict-low";

  return (
    <main className="card">
      <h2>History</h2>
      <p>Past transcripts and verdicts for your profile. Audio is never stored.</p>
      {reports.length === 0 ? (
        <p>No past checks for this profile yet.</p>
      ) : (
        reports.map((report, idx) => (
          <article key={report.report_id ?? idx} className={cardClassForRisk(report.risk_level)}>
            <div className="app-header">
              <strong>Verdict: {report.risk_level}</strong>
              <span className="badge">{report.detected_language}</span>
            </div>
            <p>{report.spoken_summary}</p>
            <p>
              <em>Transcript:</em> {report.transcript}
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => navigate("/verdict", { state: { verdict: report } })}
            >
              View Full Verdict
            </button>
          </article>
        ))
      )}
    </main>
  );
}
