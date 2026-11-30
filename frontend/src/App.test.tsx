import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AppRoutes } from "./App";
import { OfflineCard } from "./components/OfflineCard";
import * as api from "./services/api";

describe("OfflineCard", () => {
  it("displays the 3 universal safety rules and reads them aloud via speechSynthesis", () => {
    const speakMock = vi.fn();
    Object.defineProperty(window, "speechSynthesis", {
      value: { speak: speakMock, cancel: vi.fn() },
      configurable: true,
    });
    // Minimal SpeechSynthesisUtterance mock for jsdom
    globalThis.SpeechSynthesisUtterance = vi.fn().mockImplementation((text: string) => ({
      text,
    })) as unknown as typeof SpeechSynthesisUtterance;

    render(<OfflineCard />);

    expect(screen.getByText(/hang up/i)).toBeInTheDocument();
    expect(screen.getByText(/send no money or otp/i)).toBeInTheDocument();
    expect(screen.getByText(/1930/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /read aloud/i }));
    expect(speakMock).toHaveBeenCalledTimes(1);
  });
});

describe("AppRoutes", () => {
  it("renders Home with giant mic button, greeting, Call 1930, footer Pilot link, and no language pills", async () => {
    vi.spyOn(api, "fetchUsers").mockResolvedValue([
      { id: "u-1", name: "Lakshmi Devi", created_at: "2026-11-30T00:00:00Z" },
    ]);

    render(
      <MemoryRouter initialEntries={["/"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(screen.getByRole("button", { name: /talk to scamshield/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /call 1930/i })).toHaveAttribute("href", "tel:1930");
    expect(screen.queryByRole("button", { name: /hinglish/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /telugu/i })).not.toBeInTheDocument();

    const nav = screen.getByRole("navigation", { name: /main navigation/i });
    expect(nav).not.toHaveTextContent(/pilot/i);
    expect(screen.getByRole("contentinfo")).toHaveTextContent(/pilot/i);

    await waitFor(() => {
      expect(screen.getByText(/hello, lakshmi devi/i)).toBeInTheDocument();
    });
  });

  it("renders LOW verdict with uncertainty text (never SAFE) and requires explicit tap before alert", async () => {
    vi.spyOn(api, "fetchGuardians").mockResolvedValue([
      {
        id: "g-1",
        user_id: "demo-senior-1",
        name: "Ravi",
        phone: "+919876543211",
        consent: true,
        created_at: "2026-11-30T00:00:00Z",
      },
    ]);
    const alertSpy = vi.spyOn(api, "sendGuardianAlert").mockResolvedValue({
      id: "a-1",
      user_id: "demo-senior-1",
      guardian_id: "g-1",
      channel: "whatsapp",
      message: "Alert",
      wa_link: "https://wa.me/919876543211?text=Alert",
      consent_confirmed: true,
      created_at: "2026-11-30T00:00:00Z",
    });

    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/verdict",
            state: {
              verdict: {
                transcript: "Hello",
                detected_language: "en-IN",
                risk_level: "LOW",
                scam_category: "none",
                indicators: [],
                confidence: 0.7,
                needs_clarification: false,
                spoken_summary: "Everything looks normal.",
                advice_steps: ["Hang up if unsure", "Send no money or OTP", "Call 1930"],
              },
            },
          },
        ]}
      >
        <AppRoutes />
      </MemoryRouter>
    );

    expect(screen.getByText(/verdict: low/i)).toBeInTheDocument();
    expect(screen.getByText(/no warning signs found, but i cannot be sure/i)).toBeInTheDocument();
    expect(within(screen.getByRole("main")).queryByText(/\bsafe\b/i)).not.toBeInTheDocument();
    expect(alertSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /yes, alert my family/i }));
    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("link", { name: /open whatsapp alert/i })).toHaveAttribute(
        "href",
        "https://wa.me/919876543211?text=Alert"
      );
    });
  });

  it("shows retry and Check a Message fallback on LiveCall connection error", async () => {
    vi.spyOn(api, "fetchLiveToken").mockRejectedValue(new Error("offline"));

    render(
      <MemoryRouter initialEntries={["/live"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /retry voice/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /check a message/i })).toBeInTheDocument();
    });
  });

  it("renders Check a Message, My Profile & Family, and History screens", async () => {
    vi.spyOn(api, "fetchUsers").mockResolvedValue([
      { id: "u-1", name: "Lakshmi", phone: "+919876543210", created_at: "2026-11-30T00:00:00Z" },
    ]);
    vi.spyOn(api, "fetchGuardians").mockResolvedValue([
      {
        id: "g-1",
        user_id: "u-1",
        name: "Ravi",
        phone: "+919876543211",
        consent: true,
        created_at: "2026-11-30T00:00:00Z",
      },
    ]);
    vi.spyOn(api, "fetchAlerts").mockResolvedValue([
      {
        id: "a-1",
        user_id: "u-1",
        guardian_id: "g-1",
        channel: "whatsapp",
        message: "Alert sent to Ravi",
        consent_confirmed: true,
        created_at: "2026-11-30T00:00:00Z",
      },
    ]);
    const deleteSpy = vi.spyOn(api, "deleteGuardian").mockResolvedValue();
    vi.spyOn(api, "fetchReports").mockResolvedValue([
      {
        transcript: "Share OTP now",
        detected_language: "Hinglish",
        risk_level: "HIGH",
        scam_category: "otp_theft",
        indicators: ["OTP"],
        confidence: 0.95,
        needs_clarification: false,
        spoken_summary: "Do not share OTP.",
        advice_steps: ["Hang up", "Send no money or OTP", "Call 1930"],
        report_id: "r-1",
      },
    ]);

    const { unmount } = render(
      <MemoryRouter initialEntries={["/check"]}>
        <AppRoutes />
      </MemoryRouter>
    );
    expect(screen.getByRole("heading", { name: /check a message/i })).toBeInTheDocument();
    unmount();

    const familyRender = render(
      <MemoryRouter initialEntries={["/profile"]}>
        <AppRoutes />
      </MemoryRouter>
    );
    expect(screen.getByRole("heading", { name: /my profile & family/i })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/alert sent to ravi/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /remove ravi/i }));
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith("g-1");
    });
    familyRender.unmount();

    render(
      <MemoryRouter initialEntries={["/history"]}>
        <AppRoutes />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByText(/share otp now/i)).toBeInTheDocument();
    });
  });

  it("renders Pilot dashboard metrics from /api/v1/pilot/metrics", async () => {
    vi.spyOn(api, "fetchPilotMetrics").mockResolvedValue({
      total_sessions: 12,
      hangup_refusal_rate_pct: 91.7,
      avg_verdict_latency_ms: 2100,
      within_5s_pct: 100,
      avg_alert_open_seconds: 55,
      within_2m_pct: 100,
      language_breakdown: { Telugu: 6, Hinglish: 6 },
    });

    render(
      <MemoryRouter initialEntries={["/pilot"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /pilot dashboard/i })).toBeInTheDocument();
      expect(screen.getByText(/91\.7%/i)).toBeInTheDocument();
      expect(screen.getByText(/Telugu: 6/i)).toBeInTheDocument();
    });
  });

  it("renders Verdict indicators, guardian selector, Call 1930, and outcome buttons", async () => {
    vi.spyOn(api, "fetchGuardians").mockResolvedValue([
      {
        id: "g-1",
        user_id: "u-1",
        name: "Ravi",
        phone: "+919876543211",
        consent: true,
        created_at: "2026-11-30T00:00:00Z",
      },
      {
        id: "g-2",
        user_id: "u-1",
        name: "Meena",
        phone: "+919876543222",
        consent: true,
        created_at: "2026-11-30T00:00:00Z",
      },
    ]);

    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/verdict",
            state: {
              verdict: {
                transcript: "Share OTP and install AnyDesk",
                detected_language: "Hinglish",
                risk_level: "HIGH",
                scam_category: "digital_arrest",
                indicators: ["OTP request", "AnyDesk"],
                confidence: 0.95,
                needs_clarification: false,
                spoken_summary: "Do not share OTP.",
                advice_steps: ["Hang up", "Send no money or OTP", "Call 1930"],
              },
            },
          },
        ]}
      >
        <AppRoutes />
      </MemoryRouter>
    );

    expect(screen.getByText(/digital_arrest/i)).toBeInTheDocument();
    expect(screen.getByText(/otp request/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /call 1930/i })).toHaveAttribute("href", "tel:1930");
    expect(screen.getByRole("button", { name: /i hung up/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /i refused payment/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByLabelText(/choose family member/i)).toBeInTheDocument();
    });
  });

  it("blocks recording on /live when no users exist and hides Create New Profile until Log Out", async () => {
    window.localStorage.clear();
    vi.spyOn(api, "fetchUsers").mockResolvedValue([]);
    const liveTokenSpy = vi.spyOn(api, "fetchLiveToken");

    const liveRender = render(
      <MemoryRouter initialEntries={["/live"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByText(/please create your profile or log in before starting a voice recording/i)
      ).toBeInTheDocument();
    });
    expect(liveTokenSpy).not.toHaveBeenCalled();
    liveRender.unmount();

    vi.spyOn(api, "fetchUsers").mockResolvedValue([
      { id: "u-1", name: "Lakshmi", phone: "+919876543210", created_at: "2026-11-30T00:00:00Z" },
    ]);
    vi.spyOn(api, "fetchGuardians").mockResolvedValue([]);
    vi.spyOn(api, "fetchAlerts").mockResolvedValue([]);

    render(
      <MemoryRouter initialEntries={["/profile"]}>
        <AppRoutes />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /log out/i })).toBeInTheDocument();
    });
    expect(screen.queryByRole("heading", { name: /create new profile/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /log out/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /create new profile/i })).toBeInTheDocument();
      expect(screen.getByLabelText(/log in to existing profile/i)).toBeInTheDocument();
    });
    window.localStorage.clear();
  });
});
