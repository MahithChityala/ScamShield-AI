import { useEffect, useState } from "react";
import { AnalysisVerdict, fetchReports } from "../services/api";

export function HistoryPage() {
  const [reports, setReports] = useState<AnalysisVerdict[]>([]);

  useEffect(() => {
    fetchReports()
      .then(setReports)
      .catch(() => {});
  }, []);

  return (
    <main className="card">
      <h2>History</h2>
      <p>Past transcripts and verdicts only. Audio is never stored.</p>
      {reports.length === 0 ? (
        <p>No past checks yet.</p>
      ) : (
        reports.map((report, idx) => (
          <article key={report.report_id ?? idx} className="card">
            <div className="app-header">
              <strong>Verdict: {report.risk_level}</strong>
              <span className="badge">{report.detected_language}</span>
            </div>
            <p>{report.spoken_summary}</p>
            <p>
              <em>Transcript:</em> {report.transcript}
            </p>
          </article>
        ))
      )}
    </main>
  );
}
