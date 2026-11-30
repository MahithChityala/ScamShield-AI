import {
  Avatar,
  Box,
  Chip,
  CssBaseline,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  ThemeProvider,
  Typography,
} from "@mui/material";
import { AudioLines, BarChart2, History, Home, Menu, MessageSquareWarning, PhoneCall, Shield, ShieldAlert, Users, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Route, Routes, useLocation } from "react-router-dom";
import { CheckMessagePage } from "./pages/CheckMessagePage";
import { HistoryPage } from "./pages/HistoryPage";
import { HomePage } from "./pages/HomePage";
import { LiveCallPage } from "./pages/LiveCallPage";
import { MyFamilyPage } from "./pages/MyFamilyPage";
import { PilotDashboardPage } from "./pages/PilotDashboardPage";
import { VerdictPage } from "./pages/VerdictPage";
import { AUTH_CHANGE_EVENT, fetchUsers, getActiveUserId, isLoggedOut } from "./services/api";
import { scamShieldTheme } from "./theme/muiTheme";

const SIDEBAR_WIDTH = 264;

const NAV_ITEMS = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/check", label: "Check a Message", icon: MessageSquareWarning, end: false },
  { to: "/profile", label: "My Profile & Family", icon: Users, end: false },
  { to: "/history", label: "Recent Checks", icon: History, end: false },
];

export function AppRoutes() {
  const location = useLocation();
  const [activeUserName, setActiveUserName] = useState<string>("Set Profile");
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine !== false : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    const syncActiveUser = () => {
      if (isLoggedOut()) {
        setActiveUserName("Set Profile");
        return;
      }
      const activeId = getActiveUserId();
      fetchUsers()
        .then((users) => {
          const match = users.find((u) => u.id === activeId) ?? users[0];
          setActiveUserName(match ? match.name : "Set Profile");
        })
        .catch(() => { });
    };

    syncActiveUser();
    window.addEventListener(AUTH_CHANGE_EVENT, syncActiveUser);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncActiveUser);
    };
  }, [location.pathname]);

  const sidebarContent = (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        p: 2,
        gap: 2,
        bgcolor: "#ffffff",
      }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", px: 1, py: 1 }}>
        <Box
          sx={{
            width: 44,
            height: 44,
            borderRadius: "50%",
            bgcolor: "#0044a9",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Shield size={24} fill="#ffffff" aria-hidden="true" />
        </Box>
        <Box>
          <Typography variant="h3" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
            ScamShield <Box component="span" sx={{ color: "primary.main" }}>AI</Box>
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.25 }}>
            Speak. Stay Protected.
          </Typography>
        </Box>
      </Stack>

      <nav aria-label="Main navigation">
        <List sx={{ display: "flex", flexDirection: "column", gap: 0.75 }}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.end
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to) ||
              (item.to === "/profile" && location.pathname === "/family");
            return (
              <ListItemButton
                key={item.to}
                component={NavLink}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                sx={{
                  borderRadius: 3,
                  minHeight: 52,
                  bgcolor: isActive ? "primary.light" : "transparent",
                  color: isActive ? "primary.main" : "text.primary",
                  fontWeight: 700,
                }}
              >
                <ListItemIcon sx={{ minWidth: 38, color: "inherit" }}>
                  <Icon size={22} aria-hidden="true" />
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  slotProps={{
                    primary: { sx: { fontWeight: isActive ? 800 : 600, fontSize: "1.02rem" } },
                  }}
                />
              </ListItemButton>
            );
          })}
        </List>
      </nav>

      <Paper
        variant="outlined"
        sx={{
          mt: "auto",
          p: 2,
          borderRadius: 3,
          bgcolor: "#f8fafc",
          borderColor: "#cbd5e1",
        }}
      >
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 700 }}>
          Need Help?
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Call cybercrime support
        </Typography>
        <Box
          component="a"
          href="tel:1930"
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 1,
            fontSize: "1.35rem",
            fontWeight: 800,
            color: "primary.main",
            textDecoration: "none",
          }}
        >
          <PhoneCall size={22} aria-hidden="true" />
          1930
        </Box>
      </Paper>
    </Box>
  );

  return (
    <ThemeProvider theme={scamShieldTheme}>
      <CssBaseline />
      <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>
        <Box component="aside" sx={{ width: { md: SIDEBAR_WIDTH }, flexShrink: { md: 0 } }}>
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            sx={{
              display: { xs: "block", md: "none" },
              "& .MuiDrawer-paper": { width: SIDEBAR_WIDTH },
            }}
          >
            {sidebarContent}
          </Drawer>
          <Drawer
            variant="permanent"
            open
            sx={{
              display: { xs: "none", md: "block" },
              "& .MuiDrawer-paper": {
                width: SIDEBAR_WIDTH,
                borderRight: "1px solid #e2e8f0",
              },
            }}
          >
            {sidebarContent}
          </Drawer>
        </Box>

        <Box
          sx={{
            flexGrow: 1,
            display: "flex",
            flexDirection: "column",
            minWidth: 0,
            background: "linear-gradient(135deg, #f3f6fc 0%, #eef2fb 55%, #f5f0fc 100%)",
            p: { xs: 2, md: 3 },
            gap: 2.5,
          }}
        >
          <Box
            component="header"
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1.5,
              pb: 2,
              borderBottom: "1px solid rgba(203, 213, 225, 0.7)",
            }}
          >
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
              <IconButton
                aria-label="Open menu"
                onClick={() => setMobileOpen(true)}
                sx={{ display: { md: "none" } }}
              >
                <Menu size={26} />
              </IconButton>
              {location.pathname === "/live" ? (
                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  <AudioLines size={22} color="#1d4ed8" aria-hidden="true" />
                  <Typography variant="h2" sx={{ fontSize: "1.2rem", fontWeight: 700 }}>
                    Live Voice Session
                  </Typography>
                </Stack>
              ) : location.pathname === "/verdict" ? (
                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  <ShieldAlert size={22} color="#c62828" aria-hidden="true" />
                  <Typography variant="h2" sx={{ fontSize: "1.2rem", fontWeight: 700 }}>
                    Safety Verdict
                  </Typography>
                </Stack>
              ) : location.pathname === "/check" ? (
                <Typography variant="h2" sx={{ fontSize: "1.05rem", fontWeight: 700 }}>
                  Message &amp; Link Safety Check
                </Typography>
              ) : location.pathname === "/profile" || location.pathname === "/family" ? (
                <Typography variant="h2" sx={{ fontSize: "1.05rem", fontWeight: 700 }}>
                  Family Guardian &amp; Consent
                </Typography>
              ) : (
                <Typography
                  variant="h2"
                  sx={{ display: { md: "none" }, fontSize: "1.35rem", fontWeight: 800 }}
                >
                  ScamShield AI
                </Typography>
              )}
            </Stack>

            <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
              <Chip
                clickable
                icon={<Volume2 size={16} aria-hidden="true" />}
                label="Help"
                onClick={() => {
                  if (typeof window !== "undefined" && "speechSynthesis" in window) {
                    window.speechSynthesis.cancel();
                    window.speechSynthesis.speak(
                      new SpeechSynthesisUtterance(
                        "Hang up if unsure. Send no money or OTP. Call 1930 for cybercrime support."
                      )
                    );
                  }
                }}
                sx={{
                  fontWeight: 700,
                  bgcolor: "#e0e7ff",
                  color: "#1e40af",
                  "& .MuiChip-icon": { color: "#1e40af" },
                }}
              />
              <Chip
                icon={
                  <Box
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      bgcolor: isOnline ? "#16a34a" : "#d97706",
                      ml: 0.75,
                    }}
                  />
                }
                label={isOnline ? "Online" : "Offline"}
                sx={{
                  fontWeight: 700,
                  bgcolor: isOnline ? "#dcfce7" : "#fef3c7",
                  color: isOnline ? "#15803d" : "#b45309",
                }}
              />
              <Chip
                component={NavLink}
                to="/profile"
                clickable
                aria-label="Active profile"
                avatar={
                  <Avatar sx={{ bgcolor: "#0044a9", color: "#fff" }}>
                    {activeUserName.charAt(0).toUpperCase()}
                  </Avatar>
                }
                label={activeUserName}
                sx={{
                  fontWeight: 700,
                  bgcolor: "#e0e7ff",
                  border: "1px solid #cbd5e1",
                }}
              />
            </Stack>
          </Box>

          <Box sx={{ flexGrow: 1 }}>
            <Routes>
              <Route path="/" element={<HomePage activeUserName={activeUserName} />} />
              <Route path="/live" element={<LiveCallPage activeUserName={activeUserName} />} />
              <Route path="/verdict" element={<VerdictPage />} />
              <Route path="/check" element={<CheckMessagePage />} />
              <Route path="/profile" element={<MyFamilyPage />} />
              <Route path="/family" element={<MyFamilyPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/pilot" element={<PilotDashboardPage />} />
            </Routes>
          </Box>

          <Box
            component="footer"
            sx={{
              pt: 2,
              borderTop: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 1,
              color: "text.secondary",
            }}
          >
            <Typography variant="body2">
              <strong>ScamShield AI</strong> — Because your safety matters
            </Typography>
            <NavLink
              to="/pilot"
              style={{
                color: "#1565c0",
                fontWeight: 700,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <BarChart2 size={16} aria-hidden="true" />
              Pilot Dashboard
            </NavLink>
          </Box>
        </Box>
      </Box>
    </ThemeProvider>
  );
}

export function App() {
  return <AppRoutes />;
}
