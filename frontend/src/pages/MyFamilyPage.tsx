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
  setActiveUserId,
  updateGuardianConsent,
  updateUser,
  UserRecord,
} from "../services/api";

export function MyFamilyPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [activeUserId, setLocalUserId] = useState<string>(() => getActiveUserId());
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
      let resolvedId = targetUserId ?? activeUserId;
      if (userList.length > 0 && !userList.some((u) => u.id === resolvedId)) {
        resolvedId = userList[0].id;
      }
      const matched = userList.find((u) => u.id === resolvedId);
      if (matched) {
        setActiveUserId(resolvedId);
        setLocalUserId(resolvedId);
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
    syncEditFields(users.find((u) => u.id === newUserId));
    try {
      await loadUserScopedData(newUserId);
    } catch {
      setError("Could not load family contacts for this profile.");
    }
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
      syncEditFields(created);
      setGuardians([]);
      setAlerts([]);
      setUserName("");
      setUserPhone("");
      setStatusMessage(`Switched to new profile: ${created.name}`);
    } catch {
      setError("Could not create user profile right now.");
    }
  };

  const handleAddGuardian = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      return;
    }
    if (users.length === 0) {
      setError("Please create your profile above first before adding family contacts.");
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

  return (
    <main className="card">
      <h2>My Profile &amp; Family</h2>
      <p>Manage your profile, family contacts, and alert consent.</p>

      <section className="card" aria-label="User Profile">
        <h3>Who Is Using ScamShield?</h3>
        {users.length > 0 && (
          <>
            <div className="field">
              <label htmlFor="active-user-select">Active Profile</label>
              <select
                id="active-user-select"
                value={activeUserId}
                onChange={(e) => void handleSelectUser(e.target.value)}
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} {u.phone ? `(${u.phone})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <form onSubmit={handleUpdateProfile}>
              <div className="field">
                <label htmlFor="edit-user-name">Edit Name</label>
                <input
                  id="edit-user-name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="edit-user-phone">Edit Phone</label>
                <input
                  id="edit-user-phone"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="edit-user-lang">Fallback Language (Optional)</label>
                <input
                  id="edit-user-lang"
                  value={editLang}
                  onChange={(e) => setEditLang(e.target.value)}
                  placeholder="e.g. te-IN, hi-IN, en-IN"
                />
              </div>
              <button type="submit" className="btn">
                Save Profile Changes
              </button>
            </form>
          </>
        )}

        <form onSubmit={handleCreateUser}>
          <h4>Create New Profile</h4>
          <div className="field">
            <label htmlFor="user-name">Your Name (New Profile)</label>
            <input
              id="user-name"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="e.g. Lakshmi Devi"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="user-phone">Your Phone (Optional)</label>
            <input
              id="user-phone"
              value={userPhone}
              onChange={(e) => setUserPhone(e.target.value)}
              placeholder="+919876543210"
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Create Profile
          </button>
        </form>
      </section>

      {statusMessage && <p role="status">{statusMessage}</p>}
      {error && <p role="alert">{error}</p>}

      <form onSubmit={handleAddGuardian}>
        <h3>Add Family Contact</h3>
        <div className="field">
          <label htmlFor="guardian-name">Family Member Name</label>
          <input
            id="guardian-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="guardian-phone">WhatsApp Number</label>
          <input
            id="guardian-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+919876543210"
            required
          />
        </div>
        <div className="field">
          <label htmlFor="guardian-rel">Relationship</label>
          <input
            id="guardian-rel"
            value={relationship}
            onChange={(e) => setRelationship(e.target.value)}
            placeholder="Son / Daughter"
          />
        </div>
        <label className="field">
          <span>
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />{" "}
            Allow alerts when I say yes
          </span>
        </label>
        <button type="submit" className="btn btn-primary">
          Save Family Member
        </button>
      </form>

      <hr />
      <h3>Saved Family Contacts</h3>
      {guardians.map((g) => (
        <div key={g.id} className="card">
          <p>
            <strong>{g.name}</strong> ({g.relationship_label ?? "Family"}) — {g.phone}
          </p>
          <div className="nav-bar">
            <button type="button" className="btn" onClick={() => void handleToggleConsent(g)}>
              {g.consent ? "Consent: ON (Tap to Disable)" : "Consent: OFF (Tap to Enable)"}
            </button>
            <button
              type="button"
              className="btn btn-danger"
              aria-label={`Remove ${g.name}`}
              onClick={() => void handleDeleteGuardian(g.id)}
            >
              <Trash2 size={20} aria-hidden="true" />
              Remove
            </button>
          </div>
        </div>
      ))}

      <section aria-label="Sent Alert History">
        <h3>Sent Family Alerts</h3>
        {alerts.length === 0 ? (
          <p>No family alerts sent for this profile yet.</p>
        ) : (
          alerts.map((alert) => (
            <div key={alert.id} className="card">
              <p>{alert.message}</p>
              {alert.wa_link && (
                <a className="btn" href={alert.wa_link} target="_blank" rel="noreferrer">
                  Open WhatsApp Link
                </a>
              )}
            </div>
          ))
        )}
      </section>
    </main>
  );
}
