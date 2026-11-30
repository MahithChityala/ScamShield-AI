import { Alert, Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";
import { AudioLines, Ear, Languages, Mic, PhoneOff, RefreshCw, RotateCcw, Users, Volume2 } from "lucide-react";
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

interface LiveCallPageProps {
  activeUserName?: string;
}

export function LiveCallPage({ activeUserName }: LiveCallPageProps) {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"connecting" | "listening" | "noisy" | "error" | "profile_required">("connecting");
  const [statusDetail, setStatusDetail] = useState<string>("");
  const [detectedLanguage, setDetectedLanguage] = useState<string>("Detecting...");
  const [micLevel, setMicLevel] = useState<number>(0);
  const [isAiSpeaking, setIsAiSpeaking] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [liveWaLink, setLiveWaLink] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const sessionRef = useRef<GeminiLiveSession | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const speakingTimerRef = useRef<number | null>(null);
  const attemptIdRef = useRef<number>(0);

  const cleanupResources = () => {
    attemptIdRef.current += 1;
    if (speakingTimerRef.current !== null) {
      window.clearTimeout(speakingTimerRef.current);
      speakingTimerRef.current = null;
    }
    setIsAiSpeaking(false);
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
    setIsAiSpeaking(false);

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
            if (entry.speaker === "user") {
              setIsAiSpeaking(false);
            }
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
          setIsAiSpeaking(true);
          if (speakingTimerRef.current !== null) {
            window.clearTimeout(speakingTimerRef.current);
          }
          speakingTimerRef.current = window.setTimeout(() => {
            setIsAiSpeaking(false);
            speakingTimerRef.current = null;
          }, 1500);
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

  const handleSayItAgain = () => {
    if (sessionRef.current) {
      sessionRef.current.sendTextTurn("Could you please repeat your last question briefly?");
      return;
    }
    const lastAiMsg = [...transcript].reverse().find((t) => t.speaker !== "user")?.text;
    if (lastAiMsg && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(lastAiMsg));
    }
  };

  const userDisplayName =
    activeUserName && activeUserName !== "Set Profile" ? `You (${activeUserName})` : "You";

  return (
    <Stack component="main" spacing={2.5}>
      <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
        <AudioLines size={24} color="#1d4ed8" aria-hidden="true" />
        <Typography variant="h2" sx={{ fontWeight: 700 }}>
          Live Voice Session
        </Typography>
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

      {(status === "connecting" || status === "listening") && (
        <Paper
          elevation={0}
          aria-label="Microphone activity"
          sx={{
            p: { xs: 2.5, md: 3.5 },
            borderRadius: 4,
            border: "1px solid #e2e8f0",
            bgcolor: "#ffffff",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 2.5,
          }}
        >
          <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: "wrap", justifyContent: "center" }}>
            <Chip
              icon={<Languages size={16} aria-hidden="true" />}
              label={`Detected: ${detectedLanguage}`}
              aria-label="Detected language"
              sx={{
                fontWeight: 700,
                bgcolor: "#e0e7ff",
                color: "#1e40af",
                px: 1,
                "& .MuiChip-icon": { color: "#1e40af" },
              }}
            />
            <Chip
              icon={isAiSpeaking ? <Volume2 size={16} aria-hidden="true" /> : <Ear size={16} aria-hidden="true" />}
              label={
                status === "connecting"
                  ? "Connecting..."
                  : isAiSpeaking
                  ? "Speaking (Green)"
                  : "Listening (Blue)"
              }
              sx={{
                fontWeight: 700,
                bgcolor: isAiSpeaking ? "#dcfce7" : "#e0f2fe",
                color: isAiSpeaking ? "#15803d" : "#0369a1",
                px: 1,
                "& .MuiChip-icon": { color: isAiSpeaking ? "#15803d" : "#0369a1" },
              }}
            />
          </Stack>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={3}
            sx={{ alignItems: "center", justifyContent: "center" }}
          >
            <Box
              sx={{
                width: 146,
                height: 146,
                borderRadius: "50%",
                bgcolor: isAiSpeaking ? "#16a34a" : "#0044a9",
                color: "#ffffff",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 0.75,
                boxShadow: `0 0 0 ${Math.min(18, Math.round(micLevel / 6))}px ${
                  isAiSpeaking ? "rgba(22, 163, 74, 0.16)" : "rgba(0, 68, 169, 0.14)"
                }`,
                transition: "background-color 0.25s ease, box-shadow 0.15s ease",
              }}
            >
              {isAiSpeaking ? (
                <Volume2 size={36} aria-hidden="true" />
              ) : (
                <Mic size={36} aria-hidden="true" />
              )}
              <Typography sx={{ fontWeight: 700, fontSize: "1rem", color: "#ffffff" }}>
                {status === "connecting"
                  ? "Connecting..."
                  : isAiSpeaking
                  ? "Speaking..."
                  : "Listening..."}
              </Typography>
            </Box>

            <Paper
              variant="outlined"
              sx={{
                p: 2,
                borderRadius: 3,
                bgcolor: "#f8fafc",
                borderColor: "#cbd5e1",
                maxWidth: 250,
              }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.5 }}>
                <Users size={18} color="#15803d" aria-hidden="true" />
                <Typography sx={{ fontWeight: 700, color: "#15803d" }}>
                  Interrupt Anytime
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary">
                Circle turns green when ScamShield speaks. Just talk to interrupt anytime.
              </Typography>
            </Paper>
          </Stack>

          <Typography variant="h3" sx={{ fontWeight: 700, textAlign: "center", color: "text.primary" }}>
            {status === "connecting"
              ? "Connecting calmly to ScamShield..."
              : '"Tell me what happened. Take your time."'}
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

      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 3 },
          borderRadius: 4,
          border: "1px solid #e2e8f0",
          bgcolor: "#ffffff",
        }}
        aria-live="polite"
      >
        <Stack
          direction="row"
          spacing={1}
          sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}
        >
          <Typography variant="h3" sx={{ fontWeight: 700 }}>
            Live Transcript
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Audio is never saved
          </Typography>
        </Stack>

        {transcript.length === 0 ? (
          <Typography color="text.secondary">Waiting for speech...</Typography>
        ) : (
          <Stack spacing={1.5}>
            {transcript.map((item, idx) => {
              const isUser = item.speaker === "user";
              return (
                <Box
                  key={`${item.speaker}-${idx}`}
                  sx={{
                    display: "flex",
                    justifyContent: isUser ? "flex-end" : "flex-start",
                  }}
                >
                  <Paper
                    elevation={0}
                    sx={{
                      p: 2,
                      borderRadius: 3,
                      maxWidth: "82%",
                      bgcolor: isUser ? "#f1f5f9" : "#eef4ff",
                      border: "1px solid",
                      borderColor: isUser ? "#cbd5e1" : "#dbeafe",
                    }}
                  >
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 700,
                        color: isUser ? "text.secondary" : "primary.main",
                        mb: 0.5,
                      }}
                    >
                      {isUser ? userDisplayName : "ScamShield AI"}
                    </Typography>
                    <Typography variant="body1">{item.text}</Typography>
                  </Paper>
                </Box>
              );
            })}
          </Stack>
        )}
      </Paper>

      {liveWaLink && (
        <Box>
          <Button
            variant="contained"
            component="a"
            href={liveWaLink}
            target="_blank"
            rel="noreferrer"
          >
            Open WhatsApp Alert
          </Button>
        </Box>
      )}

      <Stack
        direction="row"
        spacing={2}
        sx={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}
      >
        <Button
          variant="outlined"
          startIcon={<RotateCcw size={18} aria-hidden="true" />}
          onClick={handleSayItAgain}
          disabled={status !== "listening"}
          sx={{ borderRadius: 999, px: 3, bgcolor: "#ffffff" }}
        >
          Say It Again
        </Button>

        <Button
          variant="contained"
          color="error"
          startIcon={<PhoneOff size={18} aria-hidden="true" />}
          onClick={() => void handleFinish()}
          disabled={analyzing}
          sx={{ borderRadius: 999, px: 3.5 }}
        >
          {analyzing ? "Creating Your Report..." : "End Call"}
        </Button>
      </Stack>

      {status === "error" && <OfflineCard />}
    </Stack>
  );
}
