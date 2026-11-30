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
import { History, Home, Menu, MessageSquareWarning, PhoneCall, ShieldCheck, Users } from "lucide-react";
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
  { to: "/history", label: "History", icon: History, end: false },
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
            width: 46,
            height: 46,
            borderRadius: 3,
            bgcolor: "primary.main",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ShieldCheck size={28} aria-hidden="true" />
        </Box>
        <Box>
          <Typography variant="h3" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
            ScamShield <Box component="span" sx={{ color: "primary.main" }}>AI</Box>
          </Typography>
          <Typography variant="body2" color="text.secondary">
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
          Call our support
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
            }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <IconButton
                aria-label="Open menu"
                onClick={() => setMobileOpen(true)}
                sx={{ display: { md: "none" } }}
              >
                <Menu size={26} />
              </IconButton>
              <Typography
                variant="h2"
                sx={{ display: { md: "none" }, fontSize: "1.35rem", fontWeight: 800 }}
              >
                ScamShield AI
              </Typography>
            </Stack>

            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              <Chip
                label={isOnline ? "Online" : "Offline"}
                color={isOnline ? "success" : "warning"}
                variant="outlined"
                sx={{ fontWeight: 700, bgcolor: "#ffffff" }}
              />
              <Chip
                component={NavLink}
                to="/profile"
                clickable
                aria-label="Active profile"
                avatar={
                  <Avatar sx={{ bgcolor: "primary.main", color: "#fff" }}>
                    {activeUserName.charAt(0).toUpperCase()}
                  </Avatar>
                }
                label={activeUserName}
                sx={{ fontWeight: 700, bgcolor: "#ffffff", border: "1px solid #cbd5e1" }}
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
              style={{ color: "#1565c0", fontWeight: 700, textDecoration: "none" }}
            >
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
