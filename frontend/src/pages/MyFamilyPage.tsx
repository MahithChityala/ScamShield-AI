import { FormEvent, useEffect, useState } from "react";
import {
  createGuardian,
  fetchGuardians,
  GuardianRecord,
  updateGuardianConsent,
} from "../services/api";

const DEFAULT_USER_ID = "demo-senior-1";

export function MyFamilyPage() {
  const [guardians, setGuardians] = useState<GuardianRecord[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [relationship, setRelationship] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");

  const loadGuardians = async () => {
    try {
      const list = await fetchGuardians(DEFAULT_USER_ID);
      setGuardians(list);
    } catch {
      // Keep empty list when offline
    }
  };

  useEffect(() => {
    void loadGuardians();
  }, []);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      return;
    }
    setError("");
    try {
      const created = await createGuardian({
        user_id: DEFAULT_USER_ID,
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
      <p>We only alert your family member when consent is turned on and you say yes.</p>

      <form onSubmit={handleAdd}>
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
