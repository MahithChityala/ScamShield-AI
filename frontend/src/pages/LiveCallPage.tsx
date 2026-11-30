import { Alert, Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";
import { PhoneOff, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PcmPlaybackQueue } from "../audio/pcmAudio";
import { OfflineCard } from "../components/OfflineCard";
import {
  analyzeSubmission,
  fetchLiveToken,
  fetchUsers,
  getActiveUserId,
  isLoggedOut,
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
  const [status, setStatus] = useState<"connecting" | "listening" | "noisy" | "error" | "profile_required">("connecting");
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

    if (isLoggedOut()) {
      setStatus("profile_required");
      return;
    }

    try {
      const users = await fetchUsers();
      if (isStale()) {
        return;
      }
      if (users.length === 0) {
        setStatus("profile_required");
        return;
      }
    } catch {
      // Allow fallback to live-token / offline handling when /users is unreachable
    }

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
          try {
            const result = await runLiveTool(name, enrichedArgs);
            if (
              name === "send_guardian_alert" &&
              result.sent === true &&
              typeof result.wa_link === "string"
            ) {
              setLiveWaLink(result.wa_link);
            }
            return result;
          } catch (err) {
            return {
              error: err instanceof Error ? err.message : "Tool call failed",
            };
          }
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
    <Paper elevation={0} sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: 4, border: "1px solid #e2e8f0" }}>
      <Stack spacing={2.5}>
        <Stack
          direction="row"
          spacing={1}
          sx={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}
        >
          <Typography variant="h2">Live Call</Typography>
          <Chip
            label={`Language: ${detectedLanguage}`}
            aria-label="Detected language"
            color="primary"
            variant="outlined"
            sx={{ fontWeight: 700 }}
          />
        </Stack>

        {status === "profile_required" && (
          <Alert severity="warning" sx={{ borderRadius: 3 }}>
            <Typography>
              Please create your profile or log in before starting a voice recording.
            </Typography>
            <Stack direction="row" spacing={1.5} sx={{ mt: 1.5 }}>
              <Button variant="contained" onClick={() => navigate("/profile")}>
                Go to My Profile
              </Button>
            </Stack>
          </Alert>
        )}

        {status === "connecting" && <Typography>Connecting calmly to ScamShield...</Typography>}

        {status === "listening" && (
          <Paper
            variant="outlined"
            aria-label="Microphone activity"
            sx={{
              p: 2.5,
              borderRadius: 3,
              borderColor: "primary.main",
              bgcolor: "#f8fbff",
              textAlign: "center",
            }}
          >
            <div className="voice-waves" aria-hidden="true">
              {waveHeights.map((factor, idx) => {
                const barHeight = Math.max(12, Math.round(12 + (micLevel / 100) * 44 * factor));
                return <span key={idx} className="voice-bar" style={{ height: `${barHeight}px` }} />;
              })}
            </div>
            <Typography sx={{ mt: 1 }}>
              Listening — speak in your own language ({chunksSent} audio chunks sent)
            </Typography>
          </Paper>
        )}

        {(status === "noisy" || status === "error") && (
          <Alert severity="warning" sx={{ borderRadius: 3 }}>
            <Typography>
              {status === "noisy"
                ? "The line sounds noisy. You can retry or check a message instead."
                : "Live voice could not connect right now. You can retry or upload a message."}
            </Typography>
            {statusDetail && <Typography sx={{ mt: 0.5 }}>{statusDetail}</Typography>}
            <Stack direction="row" spacing={1.5} useFlexGap sx={{ mt: 1.5, flexWrap: "wrap" }}>
              <Button
                variant="contained"
                startIcon={<RefreshCw size={20} aria-hidden="true" />}
                onClick={() => void startSession()}
              >
                Retry Voice
              </Button>
              <Button variant="outlined" onClick={() => navigate("/check")}>
                Check a Message
              </Button>
            </Stack>
          </Alert>
        )}

        <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, minHeight: 110 }} aria-live="polite">
          {transcript.length === 0 ? (
            <Typography color="text.secondary">Waiting for speech...</Typography>
          ) : (
            transcript.map((item, idx) => (
              <Typography key={`${item.speaker}-${idx}`} sx={{ mb: 1 }}>
                <strong>{item.speaker === "user" ? "You" : "ScamShield"}:</strong> {item.text}
              </Typography>
            ))
          )}
        </Paper>

        {liveWaLink && (
          <Button
            variant="contained"
            component="a"
            href={liveWaLink}
            target="_blank"
            rel="noreferrer"
          >
            Open WhatsApp Alert
          </Button>
        )}

        <Box>
          <Button
            variant="contained"
            color="error"
            startIcon={<PhoneOff size={20} aria-hidden="true" />}
            onClick={() => void handleFinish()}
            disabled={analyzing}
          >
            {analyzing ? "Creating Your Report..." : "End & See Verdict"}
          </Button>
        </Box>

        {status === "error" && <OfflineCard />}
      </Stack>
    </Paper>
  );
}
