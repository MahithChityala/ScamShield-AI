import {
  Alert,
  Box,
  Button,
  Checkbox,
  Divider,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Trash2 } from "lucide-react";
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

  const isAuthenticated = !loggedOut && users.length > 0 && Boolean(activeUserId);

  return (
    <Stack component="main" spacing={2.5}>
      <Paper elevation={0} sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: 4, border: "1px solid #e2e8f0" }}>
        <Typography variant="h2" gutterBottom>
          My Profile &amp; Family
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Manage your profile, family contacts, and alert consent.
        </Typography>

        <Paper
          component="section"
          aria-label="User Profile"
          variant="outlined"
          sx={{ p: 2.5, borderRadius: 3, bgcolor: "#f8fbff" }}
        >
          <Stack spacing={2}>
            <Stack direction="row" spacing={2} sx={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
              <Typography variant="h3">
                {isAuthenticated ? "Your Profile" : "Log In or Create Your Profile"}
              </Typography>
              {isAuthenticated && (
                <Button variant="outlined" color="secondary" onClick={handleLogout}>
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
                  sx={{ bgcolor: "#fff" }}
                />
                <TextField
                  id="edit-user-phone"
                  label="Edit Phone"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  sx={{ bgcolor: "#fff" }}
                />
                <TextField
                  id="edit-user-lang"
                  label="Fallback Language (Optional)"
                  value={editLang}
                  onChange={(e) => setEditLang(e.target.value)}
                  placeholder="e.g. te-IN, hi-IN, en-IN"
                  sx={{ bgcolor: "#fff" }}
                />
                <Box>
                  <Button type="submit" variant="outlined">
                    Save Profile Changes
                  </Button>
                </Box>
              </Stack>
            ) : (
              <>
                {users.length > 0 && (
                  <>
                    <FormControl fullWidth sx={{ bgcolor: "#fff" }}>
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
                    sx={{ bgcolor: "#fff" }}
                  />
                  <TextField
                    id="user-phone"
                    label="Your Phone (Optional)"
                    value={userPhone}
                    onChange={(e) => setUserPhone(e.target.value)}
                    placeholder="+919876543210"
                    sx={{ bgcolor: "#fff" }}
                  />
                  <Box>
                    <Button type="submit" variant="contained">
                      Create Profile
                    </Button>
                  </Box>
                </Stack>
              </>
            )}
          </Stack>
        </Paper>
      </Paper>

      {statusMessage && <Alert severity="success">{statusMessage}</Alert>}
      {error && <Alert severity="error">{error}</Alert>}

      <Paper elevation={0} sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: 4, border: "1px solid #e2e8f0" }}>
        <Stack component="form" spacing={2} onSubmit={handleAddGuardian}>
          <Typography variant="h3">Add Family Contact</Typography>
          <TextField
            id="guardian-name"
            label="Family Member Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <TextField
            id="guardian-phone"
            label="WhatsApp Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+919876543210"
            required
          />
          <TextField
            id="guardian-rel"
            label="Relationship"
            value={relationship}
            onChange={(e) => setRelationship(e.target.value)}
            placeholder="Son / Daughter"
          />
          <FormControlLabel
            control={<Checkbox checked={consent} onChange={(e) => setConsent(e.target.checked)} />}
            label="Allow alerts when I say yes"
          />
          <Box>
            <Button type="submit" variant="contained">
              Save Family Member
            </Button>
          </Box>
        </Stack>

        <Divider sx={{ my: 3 }} />

        <Typography variant="h3" gutterBottom>
          Saved Family Contacts
        </Typography>
        <Stack spacing={1.5}>
          {guardians.map((g) => (
            <Paper key={g.id} variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
              <Typography sx={{ mb: 1.5 }}>
                <strong>{g.name}</strong> ({g.relationship_label ?? "Family"}) — {g.phone}
              </Typography>
              <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: "wrap" }}>
                <Button variant="outlined" onClick={() => void handleToggleConsent(g)}>
                  {g.consent ? "Consent: ON (Tap to Disable)" : "Consent: OFF (Tap to Enable)"}
                </Button>
                <Button
                  variant="contained"
                  color="error"
                  aria-label={`Remove ${g.name}`}
                  startIcon={<Trash2 size={20} aria-hidden="true" />}
                  onClick={() => void handleDeleteGuardian(g.id)}
                >
                  Remove
                </Button>
              </Stack>
            </Paper>
          ))}
        </Stack>

        <Divider sx={{ my: 3 }} />

        <Box component="section" aria-label="Sent Alert History">
          <Typography variant="h3" gutterBottom>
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
                    >
                      Open WhatsApp Link
                    </Button>
                  )}
                </Paper>
              ))}
            </Stack>
          )}
        </Box>
      </Paper>
    </Stack>
  );
}
