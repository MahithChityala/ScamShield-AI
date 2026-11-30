import { PhoneOff, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PcmPlaybackQueue } from "../audio/pcmAudio";
import { OfflineCard } from "../components/OfflineCard";
import {
  analyzeSubmission,
  fetchLiveToken,
  getActiveUserId,
  recordPilotLog,
  runLiveTool,
} from "../services/api";
import { GeminiLiveSession, TranscriptEntry } from "../services/geminiLiveClient";

function computeRmsLevel(pcm16Buffer: ArrayBuffer): number {
  const samples = new Int16Array(pcm16Buffer);
  if (samples.length === 0) {
    return 0;
  }
  let sumSq = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const norm = samples[i] / 0x8000;
    sumSq += norm * norm;
  }
  const rms = Math.sqrt(sumSq / samples.length);
  return Math.min(100, Math.round(rms * 400));
}

export function LiveCallPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"connecting" | "listening" | "noisy" | "error">("connecting");
  const [statusDetail, setStatusDetail] = useState<string>("");
  const [detectedLanguage, setDetectedLanguage] = useState<string>("Detecting...");
  const [micLevel, setMicLevel] = useState<number>(0);
  const [chunksSent, setChunksSent] = useState<number>(0);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [liveWaLink, setLiveWaLink] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const sessionRef = useRef<GeminiLiveSession | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const attemptIdRef = useRef<number>(0);

  const cleanupResources = () => {
    attemptIdRef.current += 1;
    cleanupRef.current?.();
    cleanupRef.current = null;
    sessionRef.current?.close();
    sessionRef.current = null;
  };

  const appendTranscript = (entry: TranscriptEntry) => {
    setTranscript((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.speaker === entry.speaker) {
        return [...prev.slice(0, -1), { speaker: entry.speaker, text: `${last.text} ${entry.text}` }];
      }
      return [...prev, entry];
    });
  };

  const startSession = async () => {
    cleanupResources();
    const myAttempt = attemptIdRef.current;
    const isStale = () => myAttempt !== attemptIdRef.current;

    setStatus("connecting");
    setStatusDetail("");
    setMicLevel(0);
    setChunksSent(0);

    let playbackCtx: AudioContext | null = null;
    let playback: PcmPlaybackQueue | null = null;
    let session: GeminiLiveSession | null = null;
    let stream: MediaStream | null = null;
    let captureCtx: AudioContext | null = null;

    const disposeLocal = () => {
      playback?.reset();
      stream?.getTracks().forEach((track) => track.stop());
      void captureCtx?.close();
      void playbackCtx?.close();
      session?.close();
    };

    try {
      const config = await fetchLiveToken();
      if (isStale()) {
        return;
      }

      playbackCtx = new AudioContext({ sampleRate: 24000 });
      await playbackCtx.resume();
      if (isStale()) {
        disposeLocal();
        return;
      }
      playback = new PcmPlaybackQueue(playbackCtx, 24000);

      session = new GeminiLiveSession({
        token: config.token,
        model: config.model,
        systemInstruction: config.system_instruction,
        tools: config.tools,
        onSetupComplete: () => {
          if (isStale()) {
            return;
          }
          setStatus("listening");
          session?.sendTextTurn(
            "Hello, I just tapped the mic button. Greet me briefly and ask what happened."
          );
        },
        onTranscript: (entry) => {
          if (!isStale()) {
            appendTranscript(entry);
          }
        },
        onLanguageDetected: (lang) => {
          if (!isStale()) {
            setDetectedLanguage(lang);
          }
        },
        onAudioChunk: (pcm24k) => {
          if (isStale()) {
            return;
          }
          if (playbackCtx?.state === "suspended") {
            void playbackCtx.resume();
          }
          playback?.enqueue(pcm24k);
        },
        onToolCall: async (name, args) => {
          const activeUserId = getActiveUserId();
          const enrichedArgs =
            name === "send_guardian_alert" && activeUserId !== "demo-senior-1"
              ? { ...args, user_id: activeUserId }
              : args;
          const result = await runLiveTool(name, enrichedArgs);
          if (name === "send_guardian_alert" && result.sent === true && typeof result.wa_link === "string") {
            setLiveWaLink(result.wa_link);
          }
          return result;
        },
        onClose: (code, reason) => {
          if (!isStale() && code !== 1000) {
            setStatusDetail(reason || `Connection closed (code ${code})`);
            setStatus("error");
          }
        },
        onError: (err) => {
          if (!isStale()) {
            setStatusDetail(err instanceof Error ? err.message : "Audio stream interrupted");
            setStatus("noisy");
          }
        },
      });

      await session.connect();
      if (isStale()) {
        disposeLocal();
        return;
      }
      sessionRef.current = session;

      if (navigator.mediaDevices?.getUserMedia) {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (isStale()) {
          disposeLocal();
          return;
        }
        captureCtx = new AudioContext({ sampleRate: 16000 });
        await captureCtx.resume();
        await captureCtx.audioWorklet.addModule("/pcm-processor.worklet.js");
        if (isStale()) {
          disposeLocal();
          return;
        }
        const source = captureCtx.createMediaStreamSource(stream);
        const workletNode = new AudioWorkletNode(captureCtx, "pcm16-capture-processor");
        workletNode.port.onmessage = (event: MessageEvent<ArrayBuffer>) => {
          if (isStale()) {
            return;
          }
          setMicLevel(computeRmsLevel(event.data));
          setChunksSent((c) => c + 1);
          session?.sendAudioChunk(event.data);
        };
        source.connect(workletNode);
      }

      cleanupRef.current = disposeLocal;
      setStatus("listening");
    } catch (err) {
      disposeLocal();
      if (!isStale()) {
        setStatusDetail(err instanceof Error ? err.message : "");
        setStatus("error");
      }
    }
  };

  useEffect(() => {
    void startSession();
    return () => {
      cleanupResources();
    };
  }, []);

  const handleFinish = async () => {
    cleanupResources();
    const fullTranscript = transcript.map((t) => `${t.speaker}: ${t.text}`).join("\n").trim();

    if (fullTranscript) {
      setAnalyzing(true);
      const startedAt = Date.now();
      try {
        const formData = new FormData();
        formData.append("text", fullTranscript);
        formData.append("source", "live_call");
        const activeUserId = getActiveUserId();
        if (activeUserId && activeUserId !== "demo-senior-1") {
          formData.append("user_id", activeUserId);
        }
        const verdict = await analyzeSubmission(formData);
        void recordPilotLog({
          user_id: activeUserId !== "demo-senior-1" ? activeUserId : null,
          report_id: verdict.report_id,
          verdict_latency_ms: Date.now() - startedAt,
          detected_language: verdict.detected_language,
        });
        navigate("/verdict", { state: { verdict } });
        return;
      } catch {
        // Fall through to safe fallback verdict if analysis endpoint is unreachable
      } finally {
        setAnalyzing(false);
      }
    }

    const lower = fullTranscript.toLowerCase();
    const highRiskKeywords = ["otp", "anydesk", "teamviewer", "arrest", "kyc", "upi", "pin", "cvv"];
    const matched = highRiskKeywords.filter((kw) => lower.includes(kw));

    navigate("/verdict", {
      state: {
        verdict: {
          transcript: fullTranscript || "No speech captured.",
          detected_language: detectedLanguage,
          risk_level: matched.length > 0 ? "HIGH" : "LOW",
          scam_category: matched.length > 0 ? "suspected_scam" : "live_call_review",
          indicators: matched,
          confidence: matched.length > 0 ? 0.8 : 0.5,
          needs_clarification: false,
          spoken_summary:
            matched.length > 0
              ? "Warning signs were mentioned in your call. Do not share any OTP, PIN, or install screen-sharing apps. Hang up and call 1930."
              : "No warning signs found, but I cannot be sure.",
          advice_steps: ["Hang up if unsure", "Send no money or OTP", "Call 1930"],
        },
      },
    });
  };

  const waveHeights = [0.35, 0.7, 1.0, 0.8, 0.45];

  return (
    <main className="card">
      <div className="app-header">
        <h2>Live Call</h2>
        <span className="badge" aria-label="Detected language">
          Language: {detectedLanguage}
        </span>
      </div>

      {status === "connecting" && <p>Connecting calmly to ScamShield...</p>}

      {status === "listening" && (
        <div className="voice-meter-card" aria-label="Microphone activity">
          <div className="voice-waves" aria-hidden="true">
            {waveHeights.map((factor, idx) => {
              const barHeight = Math.max(12, Math.round(12 + (micLevel / 100) * 44 * factor));
              return (
                <span
                  key={idx}
                  className="voice-bar"
                  style={{ height: `${barHeight}px` }}
                />
              );
            })}
          </div>
          <p>
            Listening — speak in your own language ({chunksSent} audio chunks sent)
          </p>
        </div>
      )}

      {(status === "noisy" || status === "error") && (
        <div className="card verdict-medium" role="alert">
          <p>
            {status === "noisy"
              ? "The line sounds noisy. You can retry or check a message instead."
              : "Live voice could not connect right now. You can retry or upload a message."}
          </p>
          {statusDetail && <p>{statusDetail}</p>}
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

      <div className="transcript-box" aria-live="polite">
        {transcript.length === 0 ? (
          <p>Waiting for speech...</p>
        ) : (
          transcript.map((item, idx) => (
            <p key={`${item.speaker}-${idx}`}>
              <strong>{item.speaker === "user" ? "You" : "ScamShield"}:</strong> {item.text}
            </p>
          ))
        )}
      </div>

      {liveWaLink && (
        <a className="btn btn-primary" href={liveWaLink} target="_blank" rel="noreferrer">
          Open WhatsApp Alert
        </a>
      )}

      <button
        type="button"
        className="btn btn-danger"
        onClick={() => void handleFinish()}
        disabled={analyzing}
      >
        <PhoneOff size={20} aria-hidden="true" />
        {analyzing ? "Creating Your Report..." : "End & See Verdict"}
      </button>

      {status === "error" && <OfflineCard />}
    </main>
  );
}
