import {
  Alert,
  Box,
  Button,
  Chip,
  FormControl,
  InputLabel,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  Stack,
  Typography,
} from "@mui/material";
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
      <Paper elevation={0} sx={{ p: 3, borderRadius: 4, border: "1px solid #e2e8f0" }}>
        <Typography variant="h2" gutterBottom>
          No Verdict Yet
        </Typography>
        <Typography sx={{ mb: 2 }}>Start a live call or check a message first.</Typography>
        <Button variant="contained" onClick={() => navigate("/")}>
          Go Home
        </Button>
      </Paper>
    );
  }

  const riskColors =
    verdict.risk_level === "HIGH"
      ? { bg: "#fee2e2", border: "#991b1b", text: "#7f1d1d" }
      : verdict.risk_level === "MEDIUM"
        ? { bg: "#fef3c7", border: "#92400e", text: "#78350f" }
        : { bg: "#dcfce7", border: "#166534", text: "#14532d" };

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
    <Paper
      component="main"
      elevation={0}
      sx={{
        p: { xs: 2.5, md: 3.5 },
        borderRadius: 4,
        bgcolor: riskColors.bg,
        border: `2px solid ${riskColors.border}`,
        color: riskColors.text,
      }}
    >
      <Stack spacing={2.5}>
        <Stack
          direction="row"
          spacing={1}
          sx={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}
        >
          <Typography variant="h2">Verdict: {verdict.risk_level}</Typography>
          <Stack direction="row" spacing={1}>
            <Chip label={verdict.detected_language} sx={{ bgcolor: "#fff", fontWeight: 700 }} />
            <Chip
              label={`Category: ${verdict.scam_category}`}
              sx={{ bgcolor: "#fff", fontWeight: 700 }}
            />
          </Stack>
        </Stack>

        <Typography variant="body1">{summaryText}</Typography>

        {verdict.indicators.length > 0 && (
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }} aria-label="Warning indicators">
            {verdict.indicators.map((indicator) => (
              <Chip key={indicator} label={indicator} sx={{ bgcolor: "#fff", fontWeight: 700 }} />
            ))}
          </Stack>
        )}

        <Box>
          <Button
            variant="outlined"
            startIcon={<Volume2 size={22} aria-hidden="true" />}
            onClick={speakVerdict}
            sx={{ bgcolor: "#fff" }}
          >
            Read Verdict Aloud
          </Button>
        </Box>

        <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, bgcolor: "#ffffff", color: "#0f172a" }}>
          <Typography variant="h3" gutterBottom>
            3 Safety Steps
          </Typography>
          <List dense>
            {verdict.advice_steps.map((step, i) => (
              <ListItem key={step} disableGutters>
                <ListItemText primary={`${i + 1}. ${step}`} />
              </ListItem>
            ))}
          </List>
        </Paper>

        <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: "wrap" }}>
          <Button
            variant="outlined"
            sx={{ bgcolor: "#fff" }}
            startIcon={<CheckCircle2 size={20} aria-hidden="true" />}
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
            I Hung Up
          </Button>
          <Button
            variant="outlined"
            sx={{ bgcolor: "#fff" }}
            startIcon={<CheckCircle2 size={20} aria-hidden="true" />}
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
            I Refused Payment
          </Button>
          <Button
            variant="outlined"
            component="a"
            href="tel:1930"
            sx={{ bgcolor: "#fff7ed", color: "#9a3412", borderColor: "#c2410c" }}
            startIcon={<PhoneCall size={20} aria-hidden="true" />}
          >
            Call 1930
          </Button>
        </Stack>

        {outcomeMessage && <Alert severity="success">{outcomeMessage}</Alert>}

        {consentedGuardians.length > 1 && (
          <FormControl fullWidth sx={{ bgcolor: "#fff", borderRadius: 2 }}>
            <InputLabel id="guardian-select-label">Choose family member</InputLabel>
            <Select
              labelId="guardian-select-label"
              label="Choose family member"
              value={selectedGuardianId}
              onChange={(e) => setSelectedGuardianId(e.target.value)}
            >
              {consentedGuardians.map((g) => (
                <MenuItem key={g.id} value={g.id}>
                  {g.name} ({g.relationship_label ?? "Family"})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}

        <Box>
          <Button
            variant="contained"
            startIcon={<ShieldAlert size={22} aria-hidden="true" />}
            onClick={() => void handleAlertFamily()}
          >
            Yes, Alert My Family
          </Button>
        </Box>

        {alertStatus && <Alert severity="info">{alertStatus}</Alert>}

        {waLink && (
          <Box>
            <Button
              variant="contained"
              color="success"
              component="a"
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
            </Button>
          </Box>
        )}
      </Stack>
    </Paper>
  );
}
