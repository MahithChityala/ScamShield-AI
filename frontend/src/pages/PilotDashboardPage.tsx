import { Alert, Box, Card, CardContent, Chip, Paper, Stack, Typography } from "@mui/material";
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
    <Paper
      component="main"
      elevation={0}
      sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: 4, border: "1px solid #e2e8f0" }}
    >
      <Typography variant="h2" gutterBottom>
        Pilot Dashboard
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2.5 }}>
        50-senior pilot targets: &ge;80% hang-up/refusal, &lt;5s verdict, &lt;2m alert open.
      </Typography>

      {error && <Alert severity="error">{error}</Alert>}

      {metrics && (
        <Stack spacing={2.5}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 2,
            }}
          >
            <Card variant="outlined">
              <CardContent>
                <Typography color="text.secondary">Total Sessions</Typography>
                <Typography variant="h2">{metrics.total_sessions}</Typography>
              </CardContent>
            </Card>
            <Card variant="outlined">
              <CardContent>
                <Typography color="text.secondary">Hang-up / Refusal Rate</Typography>
                <Typography variant="h2">{metrics.hangup_refusal_rate_pct}%</Typography>
              </CardContent>
            </Card>
            <Card variant="outlined">
              <CardContent>
                <Typography color="text.secondary">Avg Verdict Latency</Typography>
                <Typography variant="h2">
                  {metrics.avg_verdict_latency_ms} ms ({metrics.within_5s_pct}% &le; 5s)
                </Typography>
              </CardContent>
            </Card>
            <Card variant="outlined">
              <CardContent>
                <Typography color="text.secondary">Avg Guardian Alert Open Time</Typography>
                <Typography variant="h2">
                  {metrics.avg_alert_open_seconds} s ({metrics.within_2m_pct}% &le; 2m)
                </Typography>
              </CardContent>
            </Card>
          </Box>

          <Box>
            <Typography variant="h3" gutterBottom>
              Languages Detected
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
              {Object.entries(metrics.language_breakdown).map(([lang, count]) => (
                <Chip key={lang} label={`${lang}: ${count}`} variant="outlined" />
              ))}
            </Stack>
          </Box>
        </Stack>
      )}
    </Paper>
  );
}
