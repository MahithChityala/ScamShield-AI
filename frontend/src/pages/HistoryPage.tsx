import { Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";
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

  const colorsForRisk = (risk: AnalysisVerdict["risk_level"]) =>
    risk === "HIGH"
      ? { bg: "#fee2e2", border: "#991b1b", color: "#7f1d1d" }
      : risk === "MEDIUM"
        ? { bg: "#fef3c7", border: "#92400e", color: "#78350f" }
        : { bg: "#dcfce7", border: "#166534", color: "#14532d" };

  return (
    <Paper
      component="main"
      elevation={0}
      sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: 4, border: "1px solid #e2e8f0" }}
    >
      <Typography variant="h2" gutterBottom>
        History
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Past transcripts and verdicts for your profile. Audio is never stored.
      </Typography>

      {reports.length === 0 ? (
        <Typography>No past checks for this profile yet.</Typography>
      ) : (
        <Stack spacing={2}>
          {reports.map((report, idx) => {
            const c = colorsForRisk(report.risk_level);
            return (
              <Paper
                component="article"
                key={report.report_id ?? idx}
                elevation={0}
                sx={{
                  p: 2.5,
                  borderRadius: 3,
                  bgcolor: c.bg,
                  border: `2px solid ${c.border}`,
                  color: c.color,
                }}
              >
                <Stack
                  direction="row"
                  sx={{ justifyContent: "space-between", alignItems: "center", mb: 1 }}
                >
                  <Typography variant="h3" sx={{ fontWeight: 800 }}>
                    Verdict: {report.risk_level}
                  </Typography>
                  <Chip label={report.detected_language} sx={{ bgcolor: "#fff", fontWeight: 700 }} />
                </Stack>
                <Typography sx={{ mb: 1 }}>{report.spoken_summary}</Typography>
                <Typography sx={{ mb: 1.5 }}>
                  <em>Transcript:</em> {report.transcript}
                </Typography>
                <Box>
                  <Button
                    variant="outlined"
                    sx={{ bgcolor: "#fff" }}
                    onClick={() => navigate("/verdict", { state: { verdict: report } })}
                  >
                    View Full Verdict
                  </Button>
                </Box>
              </Paper>
            );
          })}
        </Stack>
      )}
    </Paper>
  );
}
