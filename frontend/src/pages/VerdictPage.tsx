import {
  Alert,
  Box,
  Button,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Headphones,
  Mic,
  PhoneCall,
  PhoneOff,
  Shield,
  Users,
  Volume2,
  XCircle,
} from "lucide-react";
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
      .catch(() => { });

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

  const bannerConfig =
    verdict.risk_level === "HIGH"
      ? {
        bg: "#c62828",
        title: "This is a scam",
        icon: <XCircle size={28} color="#ffffff" aria-hidden="true" />,
      }
      : verdict.risk_level === "MEDIUM"
        ? {
          bg: "#d97706",
          title: "Be careful — possible scam",
          icon: <AlertTriangle size={28} color="#ffffff" aria-hidden="true" />,
        }
        : {
          bg: "#0f766e",
          title: "Verdict: LOW",
          icon: <Shield size={28} color="#ffffff" aria-hidden="true" />,
        };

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
    <Stack component="main" spacing={2.5}>
      {/* Hero Verdict Banner */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 3 },
          borderRadius: "16px",
          bgcolor: bannerConfig.bg,
          color: "#ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Stack direction="row" spacing={1.75} sx={{ alignItems: "center" }}>
          {bannerConfig.icon}
          <Box>
            <Typography variant="h2" sx={{ color: "#ffffff", fontWeight: 800 }}>
              {bannerConfig.title}
            </Typography>
            <Typography sx={{ color: "rgba(255, 255, 255, 0.92)", fontWeight: 600 }}>
              {verdict.scam_category}
            </Typography>
          </Box>
        </Stack>

        <Button
          variant="contained"
          startIcon={<Volume2 size={18} aria-hidden="true" />}
          onClick={speakVerdict}
          sx={{
            bgcolor: "#ffffff",
            color: bannerConfig.bg,
            borderRadius: 999,
            px: 2.5,
            fontWeight: 700,
            "&:hover": { bgcolor: "#f8fafc" },
          }}
        >
          Listen Again
        </Button>
      </Paper>

      {/* Why this is dangerous / Summary Card */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 3 },
          borderRadius: "16px",
          bgcolor: "#ffffff",
          border: "1px solid #e2e8f0",
        }}
      >
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", mb: 1.5 }}
        >
          <Typography variant="h3" sx={{ fontWeight: 700 }}>
            {verdict.risk_level === "LOW" ? "What we found" : "Why this is dangerous"}
          </Typography>
          <Chip
            label={`Spoken in ${verdict.detected_language}`}
            sx={{
              bgcolor: "#e0e7ff",
              color: "#1e40af",
              fontWeight: 700,
              fontSize: "0.85rem",
            }}
          />
        </Stack>

        <Typography variant="body1" color="text.primary" sx={{ lineHeight: 1.6 }}>
          {summaryText}
        </Typography>

        {verdict.indicators.length > 0 && (
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{ flexWrap: "wrap", mt: 1.5 }}
            aria-label="Warning indicators"
          >
            {verdict.indicators.map((indicator) => (
              <Chip
                key={indicator}
                label={indicator}
                size="small"
                variant="outlined"
                sx={{ bgcolor: "#fff5f5", borderColor: "#fecaca", color: "#991b1b", fontWeight: 600 }}
              />
            ))}
          </Stack>
        )}
      </Paper>

      {/* What to do right now */}
      <Box>
        <Typography variant="h3" sx={{ fontWeight: 700, mb: 1.5 }}>
          What to do right now
        </Typography>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
            gap: 2,
            alignItems: "stretch",
          }}
        >
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: "16px",
              bgcolor: "#ffffff",
              border: "1px solid #e2e8f0",
              height: "100%",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Stack spacing={1}>
              <PhoneOff size={22} color="#c62828" aria-hidden="true" />
              <Typography sx={{ fontWeight: 700, color: "#c62828", fontSize: "1.05rem" }}>
                1. Hang up now
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.5 }}>
                Cut the phone or video call right away. Do not stay on the line.
              </Typography>
            </Stack>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: "16px",
              bgcolor: "#ffffff",
              border: "1px solid #e2e8f0",
              height: "100%",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Stack spacing={1}>
              <Ban size={22} color="#b45309" aria-hidden="true" />
              <Typography sx={{ fontWeight: 700, color: "#b45309", fontSize: "1.05rem" }}>
                2. Send no money
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.5 }}>
                Send no money and share no OTP or bank details with anyone.
              </Typography>
            </Stack>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: "16px",
              bgcolor: "#ffffff",
              border: "1px solid #e2e8f0",
              height: "100%",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Stack spacing={1}>
              <Headphones size={22} color="#0044a9" aria-hidden="true" />
              <Typography sx={{ fontWeight: 700, color: "#0044a9", fontSize: "1.05rem" }}>
                3. Call 1930
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.5 }}>
                Report this call to the national cybercrime helpline or tell your family.
              </Typography>
            </Stack>
          </Paper>
        </Box>
      </Box>

      {consentedGuardians.length > 1 && (
        <FormControl fullWidth sx={{ bgcolor: "#ffffff", borderRadius: 2 }}>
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

      {/* 2x2 Primary Action Grid */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
          gap: 1.5,
        }}
      >
        <Button
          variant="contained"
          component="a"
          href="tel:1930"
          startIcon={<PhoneCall size={18} aria-hidden="true" />}
          sx={{
            bgcolor: "#c62828",
            color: "#ffffff",
            borderRadius: "12px",
            py: 1.5,
            fontWeight: 700,
            "&:hover": { bgcolor: "#b71c1c" },
          }}
        >
          Call 1930
        </Button>

        <Button
          variant="contained"
          aria-label="Yes, Alert My Family"
          startIcon={<Users size={18} aria-hidden="true" />}
          onClick={() => void handleAlertFamily()}
          sx={{
            bgcolor: "#0044a9",
            color: "#ffffff",
            borderRadius: "12px",
            py: 1.5,
            fontWeight: 700,
            "&:hover": { bgcolor: "#003585" },
          }}
        >
          Alert My Family
        </Button>

        <Button
          variant="outlined"
          startIcon={<Volume2 size={18} aria-hidden="true" />}
          onClick={speakVerdict}
          sx={{
            bgcolor: "#ffffff",
            borderColor: "#cbd5e1",
            borderRadius: "12px",
            py: 1.5,
            fontWeight: 700,
          }}
        >
          Listen Again
        </Button>

        <Button
          variant="outlined"
          startIcon={<Mic size={18} aria-hidden="true" />}
          onClick={() => navigate("/live")}
          sx={{
            bgcolor: "#ffffff",
            borderColor: "#cbd5e1",
            borderRadius: "12px",
            py: 1.5,
            fontWeight: 700,
          }}
        >
          Talk Again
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

      {/* Outcome confirmation buttons */}
      <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: "wrap" }}>
        <Button
          variant="outlined"
          size="small"
          sx={{ bgcolor: "#ffffff", borderColor: "#cbd5e1" }}
          startIcon={<CheckCircle2 size={16} aria-hidden="true" />}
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
          size="small"
          sx={{ bgcolor: "#ffffff", borderColor: "#cbd5e1" }}
          startIcon={<CheckCircle2 size={16} aria-hidden="true" />}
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
      </Stack>

      {outcomeMessage && <Alert severity="success">{outcomeMessage}</Alert>}
    </Stack>
  );
}
