import { Alert, Box, Button, Paper, Stack, TextField, Typography } from "@mui/material";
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
    <Paper
      component="main"
      elevation={0}
      sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: 4, border: "1px solid #e2e8f0" }}
    >
      <Stack spacing={2.5} component="form" onSubmit={handleSubmit}>
        <Typography variant="h2">Check a Message</Typography>
        <Typography color="text.secondary">
          Paste a suspicious SMS, WhatsApp text, link, or upload a screenshot or recording.
        </Typography>

        <TextField
          id="message-text"
          label="Message or Link"
          multiline
          rows={4}
          fullWidth
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste message or link here..."
        />

        <Box>
          <Typography
            component="label"
            htmlFor="message-file"
            sx={{ fontWeight: 700, display: "block", mb: 1 }}
          >
            Screenshot or Audio Recording (Optional)
          </Typography>
          <input
            id="message-file"
            type="file"
            accept="image/*,audio/*"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </Box>

        {error && <Alert severity="error">{error}</Alert>}

        <Box>
          <Button type="submit" variant="contained" disabled={submitting}>
            {submitting ? "Checking..." : "Check Now"}
          </Button>
        </Box>
      </Stack>
    </Paper>
  );
}
