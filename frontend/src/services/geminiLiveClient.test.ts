import { describe, expect, it, vi } from "vitest";
import { GeminiLiveSession } from "./geminiLiveClient";

describe("GeminiLiveSession", () => {
  it("sends setup with contextWindowCompression, sessionResumption, and handles tool calls + language updates", async () => {
    const sentMessages: string[] = [];
    let onMessageHandler: ((evt: { data: string }) => void) | null = null;
    let onOpenHandler: (() => void) | null = null;

    class FakeWebSocket {
      static OPEN = 1;
      readyState = 1;
      url: string;
      constructor(url: string) {
        this.url = url;
        setTimeout(() => onOpenHandler?.(), 0);
      }
      set onopen(fn: () => void) {
        onOpenHandler = fn;
      }
      set onmessage(fn: (evt: { data: string }) => void) {
        onMessageHandler = fn;
      }
      send(data: string) {
        sentMessages.push(data);
      }
      close() {
        this.readyState = 3;
      }
    }

    const onTranscript = vi.fn();
    const onLanguageDetected = vi.fn();
    const onToolCall = vi.fn().mockResolvedValue({ matched: true });

    const session = new GeminiLiveSession({
      token: "auth_tokens/eph-123",
      model: "gemini-live-test",
      systemInstruction: "reply in the language the user last spoke",
      tools: [{ name: "check_reputation", description: "Check rep", parameters: {} }],
      createWebSocket: (url) => new FakeWebSocket(url) as unknown as WebSocket,
      onTranscript,
      onLanguageDetected,
      onToolCall,
    });

    await session.connect();

    expect(sentMessages.length).toBe(1);
    const setupPayload = JSON.parse(sentMessages[0]);
    expect(setupPayload.setup.contextWindowCompression).toBeDefined();
    expect(setupPayload.setup.sessionResumption).toBeDefined();

    // Simulate incoming session resumption handle, transcript, language switch, and tool call
    onMessageHandler?.({
      data: JSON.stringify({
        sessionResumptionUpdate: { newHandle: "resume-abc", resumable: true },
        serverContent: {
          inputTranscription: { text: "Naku OTP adigaru", languageCode: "te-IN" },
          outputTranscription: { text: "OTP ఎవరికీ ఇవ్వకండి" },
        },
      }),
    });

    expect(session.resumptionHandle).toBe("resume-abc");
    expect(onLanguageDetected).toHaveBeenCalledWith("te-IN");
    expect(onTranscript).toHaveBeenCalled();

    // Simulate mid-call switch to Hindi
    onMessageHandler?.({
      data: JSON.stringify({
        serverContent: {
          inputTranscription: { text: "Ab Hindi mein batao", languageCode: "hi-IN" },
        },
      }),
    });
    expect(onLanguageDetected).toHaveBeenLastCalledWith("hi-IN");

    // Simulate tool call dispatch
    onMessageHandler?.({
      data: JSON.stringify({
        toolCall: {
          functionCalls: [
            { id: "call-1", name: "check_reputation", args: { query: "+919999000111" } },
          ],
        },
      }),
    });

    await vi.waitFor(() => {
      expect(onToolCall).toHaveBeenCalledWith("check_reputation", { query: "+919999000111" });
      expect(sentMessages.some((m) => m.includes("toolResponse"))).toBe(true);
    });
  });
});
