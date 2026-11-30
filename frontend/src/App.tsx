import { useEffect, useState } from "react";
import { NavLink, Route, Routes, useLocation } from "react-router-dom";
import { CheckMessagePage } from "./pages/CheckMessagePage";
import { HistoryPage } from "./pages/HistoryPage";
import { HomePage } from "./pages/HomePage";
import { LiveCallPage } from "./pages/LiveCallPage";
import { MyFamilyPage } from "./pages/MyFamilyPage";
import { PilotDashboardPage } from "./pages/PilotDashboardPage";
import { VerdictPage } from "./pages/VerdictPage";
import { fetchUsers, getActiveUserId } from "./services/api";

export function AppRoutes() {
  const location = useLocation();
  const [activeUserName, setActiveUserName] = useState<string>("Set Profile");

  useEffect(() => {
    const activeId = getActiveUserId();
    fetchUsers()
      .then((users) => {
        const match = users.find((u) => u.id === activeId) ?? users[0];
        setActiveUserName(match ? match.name : "Set Profile");
      })
      .catch(() => {});
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-top">
          <h1 className="app-title">ScamShield AI</h1>
          <NavLink to="/profile" className="badge" aria-label="Active profile">
            {activeUserName}
          </NavLink>
        </div>
        <nav className="nav-bar" aria-label="Main navigation">
          <NavLink to="/" className="nav-link" end>
            Home
          </NavLink>
          <NavLink to="/check" className="nav-link">
            Check a Message
          </NavLink>
          <NavLink to="/profile" className="nav-link">
            My Profile &amp; Family
          </NavLink>
          <NavLink to="/history" className="nav-link">
            History
          </NavLink>
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<HomePage activeUserName={activeUserName} />} />
        <Route path="/live" element={<LiveCallPage />} />
        <Route path="/verdict" element={<VerdictPage />} />
        <Route path="/check" element={<CheckMessagePage />} />
        <Route path="/profile" element={<MyFamilyPage />} />
        <Route path="/family" element={<MyFamilyPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/pilot" element={<PilotDashboardPage />} />
      </Routes>

      <footer className="app-footer">
        <span>ScamShield AI — Calm Protection</span>
        <NavLink to="/pilot">Pilot Dashboard</NavLink>
      </footer>
    </div>
  );
}

export function App() {
  return <AppRoutes />;
}
