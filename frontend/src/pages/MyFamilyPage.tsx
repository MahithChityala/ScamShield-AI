import { FormEvent, useEffect, useState } from "react";
import {
  createGuardian,
  createUser,
  fetchGuardians,
  fetchUsers,
  getActiveUserId,
  GuardianRecord,
  setActiveUserId,
  updateGuardianConsent,
  UserRecord,
} from "../services/api";

export function MyFamilyPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [activeUserId, setLocalUserId] = useState<string>(() => getActiveUserId());
  const [userName, setUserName] = useState("");
  const [userPhone, setUserPhone] = useState("");

  const [guardians, setGuardians] = useState<GuardianRecord[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [relationship, setRelationship] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");

  const loadUsersAndGuardians = async (targetUserId?: string) => {
    try {
      const userList = await fetchUsers();
      setUsers(userList);
      let resolvedId = targetUserId ?? activeUserId;
      if (userList.length > 0 && !userList.some((u) => u.id === resolvedId)) {
        resolvedId = userList[0].id;
      }
      if (userList.some((u) => u.id === resolvedId)) {
        setActiveUserId(resolvedId);
        setLocalUserId(resolvedId);
        const list = await fetchGuardians(resolvedId);
        setGuardians(list);
      } else {
        setGuardians([]);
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
    setActiveUserId(newUserId);
    setLocalUserId(newUserId);
    try {
      const list = await fetchGuardians(newUserId);
      setGuardians(list);
    } catch {
      setError("Could not load family contacts for this profile.");
    }
  };

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) {
      return;
    }
    setError("");
    try {
      const created = await createUser({
        name: userName.trim(),
        phone: userPhone.trim() || undefined,
      });
      setUsers((prev) => [...prev, created]);
      setActiveUserId(created.id);
      setLocalUserId(created.id);
      setGuardians([]);
      setUserName("");
      setUserPhone("");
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

  return (
    <main className="card">
      <h2>My Family</h2>
      <p>Choose or create your profile, then add family members to alert when you say yes.</p>

      <section className="card" aria-label="User Profile">
        <h3>Who Is Using ScamShield?</h3>
        {users.length > 0 && (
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
        )}

        <form onSubmit={handleCreateUser}>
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
        {error && <p role="alert">{error}</p>}
      </form>

      <hr />
      {guardians.map((g) => (
        <div key={g.id} className="card">
          <p>
            <strong>{g.name}</strong> ({g.relationship_label ?? "Family"}) — {g.phone}
          </p>
          <button type="button" className="btn" onClick={() => void handleToggleConsent(g)}>
            {g.consent ? "Consent: ON (Tap to Disable)" : "Consent: OFF (Tap to Enable)"}
          </button>
        </div>
      ))}
    </main>
  );
}
