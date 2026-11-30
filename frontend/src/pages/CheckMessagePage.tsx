import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { analyzeSubmission, getActiveUserId, recordPilotLog } from "../services/api";

export function CheckMessagePage() {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !file) {
      setError("Please paste a message/link or choose a screenshot/recording.");
      return;
    }

    setSubmitting(true);
    setError("");
    const startedAt = Date.now();
    try {
      const formData = new FormData();
      if (text.trim()) {
        formData.append("text", text.trim());
      }
      if (file) {
        formData.append("file", file);
      }
      formData.append("source", "check_message");
      const activeUserId = getActiveUserId();
      if (activeUserId && activeUserId !== "demo-senior-1") {
        formData.append("user_id", activeUserId);
      }
      const verdict = await analyzeSubmission(formData);
      void recordPilotLog({
        user_id: activeUserId !== "demo-senior-1" ? activeUserId : null,
        report_id: verdict.report_id,
        verdict_latency_ms: Date.now() - startedAt,
        detected_language: verdict.detected_language,
      });
      navigate("/verdict", { state: { verdict } });
    } catch {
      setError("Could not check this message right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="card">
      <h2>Check a Message</h2>
      <p>Paste a suspicious SMS, WhatsApp text, link, or upload a screenshot or recording.</p>
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="message-text">Message or Link</label>
          <textarea
            id="message-text"
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste message or link here..."
          />
        </div>

        <div className="field">
          <label htmlFor="message-file">Screenshot or Audio Recording (Optional)</label>
          <input
            id="message-file"
            type="file"
            accept="image/*,audio/*"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>

        {error && <p role="alert">{error}</p>}

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Checking..." : "Check Now"}
        </button>
      </form>
    </main>
  );
}
