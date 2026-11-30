import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Divider,
  FormControl,
  FormControlLabel,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Phone, Save, Send, Trash2, User } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import {
  AlertRecord,
  createGuardian,
  createUser,
  deleteGuardian,
  fetchAlerts,
  fetchGuardians,
  fetchUsers,
  getActiveUserId,
  GuardianRecord,
  isLoggedOut,
  logoutUser,
  sendGuardianAlert,
  setActiveUserId,
  updateGuardianConsent,
  updateUser,
  UserRecord,
} from "../services/api";

export function MyFamilyPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [activeUserId, setLocalUserId] = useState<string>(() => getActiveUserId());
  const [loggedOut, setLoggedOut] = useState<boolean>(() => isLoggedOut());
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editLang, setEditLang] = useState("");

  const [userName, setUserName] = useState("");
  const [userPhone, setUserPhone] = useState("");

  const [guardians, setGuardians] = useState<GuardianRecord[]>([]);
  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [relationship, setRelationship] = useState("");
  const [consent, setConsent] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");

  const syncEditFields = (user: UserRecord | undefined) => {
    setEditName(user?.name ?? "");
    setEditPhone(user?.phone ?? "");
    setEditLang(user?.preferred_language ?? "");
  };

  const loadUserScopedData = async (userId: string) => {
    const [guardianList, alertList] = await Promise.all([
      fetchGuardians(userId),
      fetchAlerts(userId).catch(() => [] as AlertRecord[]),
    ]);
    setGuardians(guardianList);
    setAlerts(alertList);
  };

  const loadUsersAndGuardians = async (targetUserId?: string) => {
    try {
      const userList = await fetchUsers();
      setUsers(userList);
      if (isLoggedOut() || userList.length === 0) {
        setGuardians([]);
        setAlerts([]);
        return;
      }
      let resolvedId = targetUserId ?? activeUserId;
      if (!userList.some((u) => u.id === resolvedId)) {
        resolvedId = userList[0].id;
      }
      const matched = userList.find((u) => u.id === resolvedId);
      if (matched) {
        setActiveUserId(resolvedId);
        setLocalUserId(resolvedId);
        setLoggedOut(false);
        syncEditFields(matched);
        await loadUserScopedData(resolvedId);
      } else {
        setGuardians([]);
        setAlerts([]);
      }
    } catch {
      // Keep current state when offline
    }
  };

  useEffect(() => {
    void loadUsersAndGuardians();
  }, []);

  const handleSelectUser = async (newUserId: string) => {
    setError("");
    setStatusMessage("");
    setActiveUserId(newUserId);
    setLocalUserId(newUserId);
    setLoggedOut(false);
    syncEditFields(users.find((u) => u.id === newUserId));
    try {
      await loadUserScopedData(newUserId);
    } catch {
      setError("Could not load family contacts for this profile.");
    }
  };

  const handleLogout = () => {
    logoutUser();
    setLoggedOut(true);
    setLocalUserId("");
    setGuardians([]);
    setAlerts([]);
    syncEditFields(undefined);
    setError("");
    setStatusMessage("You have logged out. Log in or create a new profile.");
  };

  const handleUpdateProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || users.length === 0) {
      return;
    }
    setError("");
    setStatusMessage("");
    try {
      const updated = await updateUser(activeUserId, {
        name: editName.trim(),
        phone: editPhone.trim() || undefined,
        preferred_language: editLang.trim() || undefined,
      });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setStatusMessage("Profile updated.");
    } catch {
      setError("Could not update profile right now.");
    }
  };

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) {
      return;
    }
    setError("");
    setStatusMessage("");
    try {
      const created = await createUser({
        name: userName.trim(),
        phone: userPhone.trim() || undefined,
      });
      setUsers((prev) => [...prev, created]);
      setActiveUserId(created.id);
      setLocalUserId(created.id);
      setLoggedOut(false);
      syncEditFields(created);
      setGuardians([]);
      setAlerts([]);
      setUserName("");
      setUserPhone("");
      setStatusMessage(`Logged in as ${created.name}`);
    } catch {
      setError("Could not create user profile right now.");
    }
  };

  const handleAddGuardian = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      return;
    }
    if (loggedOut || users.length === 0 || !activeUserId) {
      setError("Please create your profile or log in above first before adding family contacts.");
      return;
    }
    setError("");
    try {
      const created = await createGuardian({
        user_id: activeUserId,
        name: name.trim(),
        phone: phone.trim(),
        relationship_label: relationship.trim() || undefined,
        consent,
      });
      setGuardians((prev) => [...prev, created]);
      setName("");
      setPhone("");
      setRelationship("");
      setConsent(false);
    } catch {
      setError("Could not save family member right now. Please try again.");
    }
  };

  const handleToggleConsent = async (guardian: GuardianRecord) => {
    setError("");
    try {
      const updated = await updateGuardianConsent(guardian.id, !guardian.consent);
      setGuardians((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
    } catch {
      setError("Could not update consent right now. Please try again.");
    }
  };

  const handleDeleteGuardian = async (guardianId: string) => {
    setError("");
    try {
      await deleteGuardian(guardianId);
      setGuardians((prev) => prev.filter((g) => g.id !== guardianId));
    } catch {
      setError("Could not remove family member right now.");
    }
  };

  const handleSendTestAlert = async (guardian: GuardianRecord) => {
    if (!guardian.consent) {
      setError("Please enable consent for this guardian before sending a test alert.");
      return;
    }
    setError("");
    setStatusMessage("");
    try {
      const alert = await sendGuardianAlert({
        user_id: activeUserId,
        guardian_id: guardian.id,
        message: `Test alert from ScamShield AI: ${guardian.name} is set up as your family guardian.`,
        user_confirmed: true,
      });
      setAlerts((prev) => [alert, ...prev]);
      setStatusMessage(`Test alert prepared for ${guardian.name}.`);
    } catch {
      setError("Could not send test alert right now.");
    }
  };

  const isAuthenticated = !loggedOut && users.length > 0 && Boolean(activeUserId);

  return (
    <Stack component="main" spacing={2.5}>
      <Box>
        <Typography variant="h2" sx={{ fontWeight: 700, mb: 0.5 }}>
          My Profile &amp; Family
        </Typography>
        <Typography color="text.secondary">
          Manage your saved family guardian and alert consent. Alerts are sent only when you clearly say yes.
        </Typography>
      </Box>

      {/* Saved Family Guardians Summary Cards */}
      {guardians.length > 0 && (
        <Stack spacing={1.5}>
          {guardians.map((g) => (
            <Paper
              key={g.id}
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: 4,
                border: "1px solid #e2e8f0",
                bgcolor: "#ffffff",
              }}
            >
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}
              >
                <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: "50%",
                      bgcolor: "#0044a9",
                      color: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <User size={22} aria-hidden="true" />
                  </Box>
                  <Box>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                      <Typography sx={{ fontWeight: 700, fontSize: "1.05rem" }}>{g.name}</Typography>
                      <Chip
                        label={g.relationship_label ?? "Family"}
                        size="small"
                        sx={{
                          bgcolor: "#e0e7ff",
                          color: "#1e40af",
                          fontWeight: 700,
                          height: 24,
                        }}
                      />
                    </Stack>
                    <Typography sx={{ fontWeight: 700, color: "text.primary", mt: 0.25 }}>
                      {g.phone}
                    </Typography>
                  </Box>
                </Stack>

                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap", alignItems: "center" }}>
                  <Button
                    variant="outlined"
                    startIcon={<Send size={16} aria-hidden="true" />}
                    onClick={() => void handleSendTestAlert(g)}
                    sx={{
                      borderRadius: 999,
                      borderColor: "#cbd5e1",
                      color: "#0044a9",
                      fontWeight: 700,
                      px: 2.5,
                    }}
                  >
                    Send Test Alert
                  </Button>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => void handleToggleConsent(g)}
                    sx={{ borderRadius: 999, borderColor: "#cbd5e1" }}
                  >
                    {g.consent ? "Consent: ON" : "Consent: OFF"}
                  </Button>
                  <Button
                    variant="outlined"
                    color="error"
                    size="small"
                    aria-label={`Remove ${g.name}`}
                    startIcon={<Trash2 size={16} aria-hidden="true" />}
                    onClick={() => void handleDeleteGuardian(g.id)}
                    sx={{ borderRadius: 999 }}
                  >
                    Remove
                  </Button>
                </Stack>
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}

      {statusMessage && <Alert severity="success">{statusMessage}</Alert>}
      {error && <Alert severity="error">{error}</Alert>}

      {/* Add or Update Family Guardian Card */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 3 },
          borderRadius: 4,
          border: "1px solid #e2e8f0",
          bgcolor: "#ffffff",
        }}
      >
        <Stack component="form" spacing={2} onSubmit={handleAddGuardian}>
          <Typography variant="h3" sx={{ fontWeight: 700 }}>
            Add or Update Family Guardian
          </Typography>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 2,
            }}
          >
            <Box>
              <Typography
                component="label"
                htmlFor="guardian-name"
                sx={{ fontWeight: 700, display: "block", mb: 0.75, fontSize: "0.95rem" }}
              >
                Guardian Name
              </Typography>
              <TextField
                id="guardian-name"
                fullWidth
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ravi Kumar"
                required
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: 3 } }}
              />
            </Box>

            <Box>
              <Typography
                component="label"
                htmlFor="guardian-rel"
                sx={{ fontWeight: 700, display: "block", mb: 0.75, fontSize: "0.95rem" }}
              >
                Relationship
              </Typography>
              <TextField
                id="guardian-rel"
                fullWidth
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                placeholder="e.g. Son, Daughter, Spouse"
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: 3 } }}
              />
            </Box>
          </Box>

          <Box sx={{ maxWidth: { sm: 460 } }}>
            <Typography
              component="label"
              htmlFor="guardian-phone"
              sx={{ fontWeight: 700, display: "block", mb: 0.75, fontSize: "0.95rem" }}
            >
              WhatsApp Number (with country code)
            </Typography>
            <TextField
              id="guardian-phone"
              fullWidth
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98480 22334"
              required
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Phone size={16} color="#0044a9" aria-hidden="true" />
                    </InputAdornment>
                  ),
                },
              }}
              sx={{ "& .MuiOutlinedInput-root": { borderRadius: 3 } }}
            />
          </Box>

          <Paper
            elevation={0}
            sx={{
              px: 2,
              py: 0.75,
              borderRadius: 3,
              bgcolor: "#f3f6fc",
              border: "1px solid #e2e8f0",
            }}
          >
            <FormControlLabel
              control={<Checkbox checked={consent} onChange={(e) => setConsent(e.target.checked)} />}
              label="Yes, tell this person when I say so."
            />
          </Paper>

          <Box>
            <Button
              type="submit"
              variant="contained"
              startIcon={<Save size={18} aria-hidden="true" />}
              sx={{
                bgcolor: "#0044a9",
                borderRadius: 999,
                px: 3.5,
                py: 1.25,
                fontWeight: 700,
                "&:hover": { bgcolor: "#003585" },
              }}
            >
              Save Family Guardian
            </Button>
          </Box>
        </Stack>
      </Paper>

      {/* User Profile Card */}
      <Paper
        component="section"
        aria-label="User Profile"
        elevation={0}
        sx={{ p: { xs: 2.5, md: 3 }, borderRadius: 4, border: "1px solid #e2e8f0", bgcolor: "#ffffff" }}
      >
        <Stack spacing={2}>
          <Stack
            direction="row"
            spacing={2}
            sx={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}
          >
            <Typography variant="h3" sx={{ fontWeight: 700 }}>
              {isAuthenticated ? "Your Profile" : "Log In or Create Your Profile"}
            </Typography>
            {isAuthenticated && (
              <Button variant="outlined" color="secondary" onClick={handleLogout} sx={{ borderRadius: 999 }}>
                Log Out
              </Button>
            )}
          </Stack>

          {isAuthenticated ? (
            <Stack component="form" spacing={1.5} onSubmit={handleUpdateProfile}>
              <TextField
                id="edit-user-name"
                label="Edit Name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: 3 } }}
              />
              <TextField
                id="edit-user-phone"
                label="Edit Phone"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: 3 } }}
              />
              <TextField
                id="edit-user-lang"
                label="Fallback Language (Optional)"
                value={editLang}
                onChange={(e) => setEditLang(e.target.value)}
                placeholder="e.g. te-IN, hi-IN, en-IN"
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: 3 } }}
              />
              <Box>
                <Button type="submit" variant="outlined" sx={{ borderRadius: 999 }}>
                  Save Profile Changes
                </Button>
              </Box>
            </Stack>
          ) : (
            <>
              {users.length > 0 && (
                <>
                  <FormControl fullWidth>
                    <InputLabel id="login-user-label">Log In to Existing Profile</InputLabel>
                    <Select
                      labelId="login-user-label"
                      label="Log In to Existing Profile"
                      value=""
                      onChange={(e) => void handleSelectUser(e.target.value)}
                    >
                      {users.map((u) => (
                        <MenuItem key={u.id} value={u.id}>
                          {u.name} {u.phone ? `(${u.phone})` : ""}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <Divider />
                </>
              )}

              <Stack component="form" spacing={1.5} onSubmit={handleCreateUser}>
                <Typography variant="h3">Create New Profile</Typography>
                <TextField
                  id="user-name"
                  label="Your Name (New Profile)"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="e.g. Lakshmi Devi"
                  required
                />
                <TextField
                  id="user-phone"
                  label="Your Phone (Optional)"
                  value={userPhone}
                  onChange={(e) => setUserPhone(e.target.value)}
                  placeholder="+919876543210"
                />
                <Box>
                  <Button type="submit" variant="contained" sx={{ borderRadius: 999 }}>
                    Create Profile
                  </Button>
                </Box>
              </Stack>
            </>
          )}
        </Stack>
      </Paper>

      {/* Sent Family Alerts Card */}
      <Paper
        component="section"
        aria-label="Sent Alert History"
        elevation={0}
        sx={{ p: { xs: 2.5, md: 3 }, borderRadius: 4, border: "1px solid #e2e8f0", bgcolor: "#ffffff" }}
      >
        <Typography variant="h3" gutterBottom sx={{ fontWeight: 700 }}>
          Sent Family Alerts
        </Typography>
        {alerts.length === 0 ? (
          <Typography color="text.secondary">
            No family alerts sent for this profile yet.
          </Typography>
        ) : (
          <Stack spacing={1.5}>
            {alerts.map((alert) => (
              <Paper key={alert.id} variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
                <Typography sx={{ mb: 1 }}>{alert.message}</Typography>
                {alert.wa_link && (
                  <Button
                    variant="outlined"
                    component="a"
                    href={alert.wa_link}
                    target="_blank"
                    rel="noreferrer"
                    sx={{ borderRadius: 999 }}
                  >
                    Open WhatsApp Link
                  </Button>
                )}
              </Paper>
            ))}
          </Stack>
        )}
      </Paper>
    </Stack>
  );
}
