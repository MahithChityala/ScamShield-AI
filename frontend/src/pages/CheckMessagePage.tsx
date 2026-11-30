import { Alert, Box, Button, Chip, Paper, Stack, TextField, Typography } from "@mui/material";
import { FileAudio, Image as ImageIcon, Info, Search } from "lucide-react";
import { FormEvent, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { analyzeSubmission, getActiveUserId, recordPilotLog } from "../services/api";

export function CheckMessagePage() {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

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
      sx={{
        p: { xs: 2.5, md: 3.5 },
        borderRadius: 4,
        border: "1px solid #e2e8f0",
        bgcolor: "#ffffff",
      }}
    >
      <Stack spacing={2.5} component="form" onSubmit={handleSubmit}>
        <Box>
          <Typography variant="h2" sx={{ fontWeight: 700, mb: 0.5 }}>
            Check a Message
          </Typography>
          <Typography color="text.secondary">
            Paste a suspicious SMS, WhatsApp text, link, or upload a screenshot or recording.
          </Typography>
        </Box>

        <input
          ref={imageInputRef}
          id="message-image-file"
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            e.target.value = "";
          }}
        />
        <input
          ref={audioInputRef}
          id="message-audio-file"
          type="file"
          accept="audio/*"
          hidden
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            e.target.value = "";
          }}
        />

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            gap: 2,
          }}
        >
          <Paper
            component="button"
            type="button"
            elevation={0}
            onClick={() => imageInputRef.current?.click()}
            sx={{
              p: 2,
              borderRadius: 3.5,
              border: "1px solid #cbd5e1",
              bgcolor: "#f3f6fc",
              display: "flex",
              alignItems: "center",
              gap: 1.75,
              textAlign: "left",
              cursor: "pointer",
              transition: "border-color 0.15s ease, background-color 0.15s ease",
              "&:hover": { borderColor: "#0044a9", bgcolor: "#eaf0fb" },
            }}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                bgcolor: "#0044a9",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <ImageIcon size={20} aria-hidden="true" />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 700, color: "text.primary" }}>
                Upload Screenshot
              </Typography>
              <Typography variant="body2" color="text.secondary">
                SMS or WhatsApp photo
              </Typography>
            </Box>
          </Paper>

          <Paper
            component="button"
            type="button"
            elevation={0}
            onClick={() => audioInputRef.current?.click()}
            sx={{
              p: 2,
              borderRadius: 3.5,
              border: "1px solid #cbd5e1",
              bgcolor: "#f3f6fc",
              display: "flex",
              alignItems: "center",
              gap: 1.75,
              textAlign: "left",
              cursor: "pointer",
              transition: "border-color 0.15s ease, background-color 0.15s ease",
              "&:hover": { borderColor: "#0044a9", bgcolor: "#eaf0fb" },
            }}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                bgcolor: "#0044a9",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <FileAudio size={20} aria-hidden="true" />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 700, color: "text.primary" }}>
                Upload Voice Recording
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Saved call or voice note
              </Typography>
            </Box>
          </Paper>
        </Box>

        {file && (
          <Box>
            <Chip
              label={`Attached: ${file.name}`}
              onDelete={() => setFile(null)}
              color="primary"
              variant="outlined"
              sx={{ fontWeight: 600 }}
            />
          </Box>
        )}

        <Box>
          <Typography
            component="label"
            htmlFor="message-text"
            sx={{ fontWeight: 700, display: "block", mb: 1 }}
          >
            Paste a link, phone number, or message
          </Typography>
          <TextField
            id="message-text"
            multiline
            rows={4}
            fullWidth
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Example: Dear customer, your SBI KYC is blocked. Click bit.ly/sbi-kyc-update or call +91 98200 11223"
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: 3,
              },
            }}
          />
        </Box>

        <Paper
          elevation={0}
          sx={{
            px: 2,
            py: 1.25,
            borderRadius: 3,
            bgcolor: "#fff7ed",
            border: "1px solid #fed7aa",
            display: "flex",
            alignItems: "center",
            gap: 1.25,
          }}
        >
          <Info size={18} color="#b45309" aria-hidden="true" />
          <Typography variant="body2" color="text.primary">
            Phone numbers and links are checked against reported scam lists before giving your verdict.
          </Typography>
        </Paper>

        {error && <Alert severity="error">{error}</Alert>}

        <Box>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting}
            startIcon={<Search size={18} aria-hidden="true" />}
            sx={{
              bgcolor: "#0044a9",
              borderRadius: 999,
              px: 3.5,
              py: 1.25,
              fontWeight: 700,
              "&:hover": { bgcolor: "#003585" },
            }}
          >
            {submitting ? "Checking..." : "Check Now"}
          </Button>
        </Box>
      </Stack>
    </Paper>
  );
}
