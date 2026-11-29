import { PhoneOff, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PcmPlaybackQueue } from "../audio/pcmAudio";
import { OfflineCard } from "../components/OfflineCard";
import { fetchLiveToken, runLiveTool } from "../services/api";
import { GeminiLiveSession, TranscriptEntry } from "../services/geminiLiveClient";

export function LiveCallPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"connecting" | "listening" | "noisy" | "error">("connecting");
  const [detectedLanguage, setDetectedLanguage] = useState<string>("Detecting...");
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const sessionRef = useRef<GeminiLiveSession | null>(null);

  const startSession = async () => {
    setStatus("connecting");
    try {
      const config = await fetchLiveToken();
      const audioCtx = new AudioContext({ sampleRate: 24000 });
      const playback = new PcmPlaybackQueue(audioCtx, 24000);

      const session = new GeminiLiveSession({
        token: config.token,
        model: config.model,
        systemInstruction: config.system_instruction,
        tools: config.tools,
        onTranscript: (entry) => setTranscript((prev) => [...prev, entry]),
        onLanguageDetected: (lang) => setDetectedLanguage(lang),
        onAudioChunk: (pcm24k) => playback.enqueue(pcm24k),
        onToolCall: (name, args) => runLiveTool(name, args),
        onError: () => setStatus("noisy"),
      });

      await session.connect();
      sessionRef.current = session;
      setStatus("listening");
    } catch {
      setStatus("error");
    }
  };

  useEffect(() => {
    void startSession();
    return () => {
      sessionRef.current?.close();
    };
  }, []);

  const handleFinish = () => {
    sessionRef.current?.close();
    navigate("/verdict", {
      state: {
        verdict: {
          transcript: transcript.map((t) => `${t.speaker}: ${t.text}`).join("\n"),
          detected_language: detectedLanguage,
          risk_level: "MEDIUM",
          scam_category: "live_call_review",
          indicators: [],
          confidence: 0.75,
          needs_clarification: false,
          spoken_summary:
            "Please take a moment to review what was asked. Never share an OTP or send money under pressure. Call 1930 if you are unsure.",
          advice_steps: ["Hang up the call", "Send no money or OTP", "Call 1930"],
        },
      },
    });
  };

  return (
    <main className="card">
      <div className="app-header">
        <h2>Live Call</h2>
        <span className="badge" aria-label="Detected language">
          Language: {detectedLanguage}
        </span>
      </div>

      {status === "connecting" && <p>Connecting calmly to ScamShield...</p>}
      {status === "listening" && <p>Listening. Speak in your own language.</p>}

      {(status === "noisy" || status === "error") && (
        <div className="card verdict-medium" role="alert">
          <p>
            {status === "noisy"
              ? "The line sounds noisy. You can retry or check a message instead."
              : "Live voice could not connect right now. You can retry or upload a message."}
          </p>
          <div className="nav-bar">
            <button type="button" className="btn btn-primary" onClick={() => void startSession()}>
              <RefreshCw size={20} aria-hidden="true" />
              Retry Voice
            </button>
            <button type="button" className="btn" onClick={() => navigate("/check")}>
              Check a Message
            </button>
          </div>
        </div>
      )}

      <div aria-live="polite">
        {transcript.map((item, idx) => (
          <p key={`${item.speaker}-${idx}`}>
            <strong>{item.speaker === "user" ? "You" : "ScamShield"}:</strong> {item.text}
          </p>
        ))}
      </div>

      <button type="button" className="btn btn-danger" onClick={handleFinish}>
        <PhoneOff size={20} aria-hidden="true" />
        End &amp; See Verdict
      </button>

      {status === "error" && <OfflineCard />}
    </main>
  );
}
