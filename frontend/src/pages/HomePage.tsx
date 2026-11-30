import { Alert, Box, Button, Card, CardActionArea, CardContent, Chip, Paper, Stack, Typography } from "@mui/material";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Globe,
  Mic,
  PhoneCall,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { OfflineCard } from "../components/OfflineCard";

interface HomePageProps {
  activeUserName?: string;
}

const DETECTS_ITEMS = [
  "Fake CBI / Police / ED Calls",
  "KYC / UPI / OTP Scams",
  "Suspicious Links & SMS",
  "Digital Arrest Frauds",
];

const LANGUAGES_SUPPORTED = ["తెలుగు", "हिन्दी", "தமிழ்", "ಕನ್ನಡ", "English"];

export function HomePage({ activeUserName }: HomePageProps) {
  const navigate = useNavigate();
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine === false : false
  );

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const hasProfile = activeUserName && activeUserName !== "Set Profile";

  return (
    <Box component="main" sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
      {/* Hero Banner */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 3.5 },
          borderRadius: 4,
          background: "linear-gradient(120deg, #e8f1ff 0%, #dbeafe 65%, #eff6ff 100%)",
          border: "1px solid #bfdbfe",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h1" sx={{ mb: 0.5 }}>
            {hasProfile ? (
              <>Hello, {activeUserName}</>
            ) : (
              <>
                Welcome to ScamShield{" "}
                <Box component="span" sx={{ color: "primary.main" }}>
                  AI
                </Box>
              </>
            )}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Your voice-powered shield against scams &amp; frauds
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: "50%",
              bgcolor: "primary.main",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ShieldCheck size={32} aria-hidden="true" />
          </Box>
          <Box>
            <Typography variant="body1" color="primary.main" sx={{ fontWeight: 800 }}>
              Stay Aware.
            </Typography>
            <Typography variant="body1" color="primary.main" sx={{ fontWeight: 800 }}>
              Stay Protected.
            </Typography>
          </Box>
        </Stack>
      </Paper>

      {/* Main 2-Column Workspace */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "1.65fr 1fr" },
          gap: 2.5,
          alignItems: "stretch",
        }}
      >
        {/* Center Giant Mic Card */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, md: 4 },
            borderRadius: 4,
            border: "1px solid #e2e8f0",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            gap: 2.5,
          }}
        >
          <Stack direction="row" spacing={3} sx={{ alignItems: "center", justifyContent: "center" }}>
            <Box className="decorative-waves" aria-hidden="true">
              {[22, 38, 52, 34, 46, 28].map((h, i) => (
                <span key={i} className="decorative-wave-bar" style={{ height: `${h}px` }} />
              ))}
            </Box>

            <button
              type="button"
              className="giant-mic-btn"
              aria-label="Talk to ScamShield"
              onClick={() => navigate(hasProfile ? "/live" : "/profile")}
            >
              <Mic size={58} aria-hidden="true" />
              <span>Tap and Speak</span>
            </button>

            <Box className="decorative-waves" aria-hidden="true">
              {[28, 46, 34, 52, 38, 22].map((h, i) => (
                <span key={i} className="decorative-wave-bar" style={{ height: `${h}px` }} />
              ))}
            </Box>
          </Stack>

          <Typography variant="body1" color="text.secondary">
            Speak in Telugu, Hindi, Tamil, Kannada or English — auto-detected
          </Typography>

          {!hasProfile && (
            <Alert
              severity="warning"
              sx={{ width: "100%", borderRadius: 3, textAlign: "left", alignItems: "center" }}
              action={
                <Button
                  color="inherit"
                  size="small"
                  variant="outlined"
                  onClick={() => navigate("/profile")}
                >
                  Create Profile
                </Button>
              }
            >
              Please create or log in to your profile first before starting a recording.
            </Alert>
          )}

          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap", justifyContent: "center" }}>
            {LANGUAGES_SUPPORTED.map((lang) => (
              <Chip
                key={lang}
                label={lang}
                variant="outlined"
                sx={{ fontWeight: 700, bgcolor: "#f8fafc" }}
              />
            ))}
          </Stack>
        </Paper>

        {/* Right Side Detects + Alert Family + 1930 Panel */}
        <Stack spacing={2}>
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: 4,
              bgcolor: "#fff7ed",
              border: "1px solid #fed7aa",
            }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1.5 }}>
              <AlertTriangle size={24} color="#dc2626" aria-hidden="true" />
              <Typography variant="h3" sx={{ fontWeight: 800 }}>
                Detects
              </Typography>
            </Stack>
            <Stack spacing={1.2}>
              {DETECTS_ITEMS.map((item) => (
                <Stack key={item} direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  <CheckCircle2 size={20} color="#d97706" aria-hidden="true" />
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {item}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Paper>

          <Card
            elevation={0}
            sx={{
              borderRadius: 4,
              bgcolor: "#fff7ed",
              border: "1px solid #fed7aa",
            }}
          >
            <CardActionArea onClick={() => navigate("/profile")} sx={{ p: 2 }}>
              <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
                <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                  <Users size={28} color="#1565c0" aria-hidden="true" />
                  <Box>
                    <Typography variant="h3" sx={{ fontWeight: 800 }}>
                      Alert Your Family
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Keep your loved ones safe
                    </Typography>
                  </Box>
                </Stack>
                <ChevronRight size={24} aria-hidden="true" />
              </Stack>
            </CardActionArea>
          </Card>

          <Paper
            component="a"
            href="tel:1930"
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 4,
              border: "2px solid #c2410c",
              bgcolor: "#fff",
              color: "#9a3412",
              textDecoration: "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 1.2,
              fontWeight: 800,
            }}
          >
            <PhoneCall size={22} aria-hidden="true" />
            Call 1930 Helpline
          </Paper>
        </Stack>
      </Box>

      {/* Bottom 4 Feature Cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "repeat(4, 1fr)" },
          gap: 2,
        }}
      >
        {[
          {
            icon: <ShieldCheck size={24} color="#15803d" aria-hidden="true" />,
            title: "Real-time Fraud Detection",
            desc: "Instant verdict",
          },
          {
            icon: <Globe size={24} color="#1565c0" aria-hidden="true" />,
            title: "Multilingual Support",
            desc: "Auto-detects your language",
          },
          {
            icon: <Users size={24} color="#1565c0" aria-hidden="true" />,
            title: "Family Guardian",
            desc: "Consent-first WhatsApp alerts",
          },
          {
            icon: <CheckCircle2 size={24} color="#d97706" aria-hidden="true" />,
            title: "Trusted for India",
            desc: "Built for seniors 55+",
          },
        ].map((card) => (
          <Card key={card.title} elevation={0} sx={{ border: "1px solid #e2e8f0", borderRadius: 3 }}>
            <CardContent sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              {card.icon}
              <Box>
                <Typography variant="body1" sx={{ fontWeight: 800, lineHeight: 1.25 }}>
                  {card.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {card.desc}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        ))}
      </Box>

      {isOffline && <OfflineCard />}
    </Box>
  );
}
