import { useEffect, useState } from "react";
import { fetchPilotMetrics, PilotMetrics } from "../services/api";

export function PilotDashboardPage() {
  const [metrics, setMetrics] = useState<PilotMetrics | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchPilotMetrics()
      .then(setMetrics)
      .catch(() => setError("Could not load pilot metrics."));
  }, []);

  return (
    <main className="card">
      <h2>Pilot Dashboard</h2>
      <p>50-senior pilot targets: &ge;80% hang-up/refusal, &lt;5s verdict, &lt;2m alert open.</p>

      {error && <p role="alert">{error}</p>}

      {metrics && (
        <div>
          <p>
            <strong>Total Sessions:</strong> {metrics.total_sessions}
          </p>
          <p>
            <strong>Hang-up / Refusal Rate:</strong> {metrics.hangup_refusal_rate_pct}%
          </p>
          <p>
            <strong>Avg Verdict Latency:</strong> {metrics.avg_verdict_latency_ms} ms (
            {metrics.within_5s_pct}% &le; 5s)
          </p>
          <p>
            <strong>Avg Guardian Alert Open Time:</strong> {metrics.avg_alert_open_seconds} s (
            {metrics.within_2m_pct}% &le; 2m)
          </p>
          <h3>Languages Detected</h3>
          <ul>
            {Object.entries(metrics.language_breakdown).map(([lang, count]) => (
              <li key={lang}>
                {lang}: {count}
              </li>
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}
