export interface AnalysisVerdict {
  transcript: string;
  detected_language: string;
  risk_level: "LOW" | "MEDIUM" | "HIGH";
  scam_category: string;
  indicators: string[];
  confidence: number;
  needs_clarification: boolean;
  spoken_summary: string;
  advice_steps: string[];
  report_id?: string | null;
}

export interface LiveTokenConfig {
  token: string;
  model: string;
  expires_at: string;
  system_instruction: string;
  tools: Array<{
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  }>;
}

export interface UserRecord {
  id: string;
  name: string;
  phone?: string | null;
  preferred_language?: string | null;
  created_at: string;
}

export interface GuardianRecord {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  relationship_label?: string | null;
  consent: boolean;
  created_at: string;
}

export interface AlertRecord {
  id: string;
  user_id: string;
  guardian_id: string;
  report_id?: string | null;
  channel: string;
  message: string;
  wa_link?: string | null;
  consent_confirmed: boolean;
  created_at: string;
}

export interface PilotMetrics {
  total_sessions: number;
  hangup_refusal_rate_pct: number;
  avg_verdict_latency_ms: number;
  within_5s_pct: number;
  avg_alert_open_seconds: number;
  within_2m_pct: number;
  language_breakdown: Record<string, number>;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";
const ACTIVE_USER_KEY = "scamshield_active_user_id";
const LOGGED_OUT_KEY = "scamshield_logged_out";
export const AUTH_CHANGE_EVENT = "scamshield-auth-change";

function notifyAuthChange(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }
}

export function isLoggedOut(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return window.localStorage.getItem(LOGGED_OUT_KEY) === "true";
}

export function getActiveUserId(): string {
  if (typeof window === "undefined") {
    return "demo-senior-1";
  }
  if (isLoggedOut()) {
    return "";
  }
  return window.localStorage.getItem(ACTIVE_USER_KEY) || "demo-senior-1";
}

export function setActiveUserId(userId: string): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(LOGGED_OUT_KEY);
    window.localStorage.setItem(ACTIVE_USER_KEY, userId);
    notifyAuthChange();
  }
}

export function logoutUser(): void {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(LOGGED_OUT_KEY, "true");
    window.localStorage.removeItem(ACTIVE_USER_KEY);
    notifyAuthChange();
  }
}

export async function fetchUsers(): Promise<UserRecord[]> {
  const res = await fetch(`${API_BASE}/api/v1/users`);
  if (!res.ok) {
    throw new Error("Could not load users");
  }
  return res.json();
}

export async function createUser(payload: {
  name: string;
  phone?: string;
}): Promise<UserRecord> {
  const res = await fetch(`${API_BASE}/api/v1/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error("Could not create profile");
  }
  return res.json();
}

export async function updateUser(
  userId: string,
  payload: { name?: string; phone?: string; preferred_language?: string }
): Promise<UserRecord> {
  const res = await fetch(`${API_BASE}/api/v1/users/${encodeURIComponent(userId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error("Could not update profile");
  }
  return res.json();
}

export async function fetchLiveToken(): Promise<LiveTokenConfig> {
  const res = await fetch(`${API_BASE}/api/v1/token`, { method: "POST" });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = (await res.json()) as { detail?: string };
      if (body.detail) {
        detail = body.detail;
      }
    } catch {
      // Ignore non-JSON error bodies
    }
    throw new Error(`Could not start live voice session (${detail})`);
  }
  return res.json();
}

export async function runLiveTool(
  name: string,
  args: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const res = await fetch(`${API_BASE}/api/v1/live/tools`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, args }),
  });
  if (!res.ok) {
    throw new Error("Tool call failed");
  }
  return res.json();
}

export async function analyzeSubmission(formData: FormData): Promise<AnalysisVerdict> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch(`${API_BASE}/api/v1/analyze`, {
      method: "POST",
      body: formData,
      signal: controller.signal,
    });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const body = (await res.json()) as { detail?: string };
        if (body.detail) {
          detail = body.detail;
        }
      } catch {
        // Ignore non-JSON error bodies
      }
      throw new Error(`Analysis request failed (${detail})`);
    }
    return res.json();
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function fetchReports(userId?: string): Promise<AnalysisVerdict[]> {
  const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`${API_BASE}/api/v1/reports${query}`);
  if (!res.ok) {
    throw new Error("Could not load history");
  }
  return res.json();
}

export async function fetchGuardians(userId: string): Promise<GuardianRecord[]> {
  const res = await fetch(`${API_BASE}/api/v1/guardians?user_id=${encodeURIComponent(userId)}`);
  if (!res.ok) {
    throw new Error("Could not load guardians");
  }
  return res.json();
}

export async function createGuardian(payload: {
  user_id: string;
  name: string;
  phone: string;
  relationship_label?: string;
  consent: boolean;
}): Promise<GuardianRecord> {
  const res = await fetch(`${API_BASE}/api/v1/guardians`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error("Could not save guardian");
  }
  return res.json();
}

export async function updateGuardianConsent(
  guardianId: string,
  consent: boolean
): Promise<GuardianRecord> {
  const res = await fetch(`${API_BASE}/api/v1/guardians/${guardianId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ consent }),
  });
  if (!res.ok) {
    throw new Error("Could not update consent");
  }
  return res.json();
}

export async function deleteGuardian(guardianId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/guardians/${encodeURIComponent(guardianId)}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error("Could not delete guardian");
  }
}

export async function fetchAlerts(userId: string): Promise<AlertRecord[]> {
  const res = await fetch(`${API_BASE}/api/v1/alerts?user_id=${encodeURIComponent(userId)}`);
  if (!res.ok) {
    throw new Error("Could not load alert history");
  }
  return res.json();
}

export async function sendGuardianAlert(payload: {
  user_id: string;
  guardian_id: string;
  report_id?: string | null;
  message: string;
  user_confirmed: boolean;
}): Promise<AlertRecord> {
  const res = await fetch(`${API_BASE}/api/v1/alerts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error("Could not create guardian alert");
  }
  return res.json();
}

export async function fetchPilotMetrics(): Promise<PilotMetrics> {
  const res = await fetch(`${API_BASE}/api/v1/pilot/metrics`);
  if (!res.ok) {
    throw new Error("Could not load pilot metrics");
  }
  return res.json();
}

export async function recordPilotLog(payload: {
  user_id?: string | null;
  report_id?: string | null;
  verdict_latency_ms: number;
  action_taken?: string | null;
  alert_opened_seconds?: number | null;
  detected_language?: string | null;
}): Promise<void> {
  await fetch(`${API_BASE}/api/v1/pilot/logs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => {});
}
