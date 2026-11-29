import { arrayBufferToBase64, base64ToArrayBuffer } from "../audio/pcmAudio";

export interface LiveToolDeclaration {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface TranscriptEntry {
  speaker: "user" | "agent";
  text: string;
}

export interface GeminiLiveSessionOptions {
  token: string;
  model: string;
  systemInstruction: string;
  tools: LiveToolDeclaration[];
  resumptionHandle?: string | null;
  createWebSocket?: (url: string) => WebSocket;
  onTranscript?: (entry: TranscriptEntry) => void;
  onLanguageDetected?: (languageCode: string) => void;
  onAudioChunk?: (pcm24kBuffer: ArrayBuffer) => void;
  onToolCall?: (name: string, args: Record<string, unknown>) => Promise<Record<string, unknown>>;
  onError?: (err: Event | Error) => void;
}

const GEMINI_LIVE_WS_BASE =
  "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained";

interface GeminiLiveServerMessage {
  sessionResumptionUpdate?: {
    newHandle?: string;
    resumable?: boolean;
  };
  serverContent?: {
    inputTranscription?: { text?: string; languageCode?: string };
    outputTranscription?: { text?: string };
    modelTurn?: {
      parts?: Array<{ inlineData?: { data?: string } }>;
    };
  };
  toolCall?: {
    functionCalls?: Array<{
      id?: string;
      name: string;
      args?: Record<string, unknown>;
    }>;
  };
}

export class GeminiLiveSession {
  private ws: WebSocket | null = null;
  public resumptionHandle: string | null;

  constructor(private readonly options: GeminiLiveSessionOptions) {
    this.resumptionHandle = options.resumptionHandle ?? null;
  }

  connect(): Promise<void> {
    const url = `${GEMINI_LIVE_WS_BASE}?access_token=${encodeURIComponent(this.options.token)}`;
    const ws = this.options.createWebSocket
      ? this.options.createWebSocket(url)
      : new WebSocket(url);
    this.ws = ws;

    return new Promise((resolve, reject) => {
      ws.onopen = () => {
        const setupMessage = {
          setup: {
            model: this.options.model.startsWith("models/")
              ? this.options.model
              : `models/${this.options.model}`,
            generationConfig: {
              responseModalities: ["AUDIO"],
            },
            systemInstruction: {
              parts: [{ text: this.options.systemInstruction }],
            },
            tools: [{ functionDeclarations: this.options.tools }],
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            contextWindowCompression: {
              slidingWindow: {},
            },
            sessionResumption: this.resumptionHandle
              ? { handle: this.resumptionHandle }
              : {},
          },
        };
        ws.send(JSON.stringify(setupMessage));
        resolve();
      };

      ws.onerror = (event) => {
        this.options.onError?.(event);
        reject(new Error("Gemini Live WebSocket connection error"));
      };

      ws.onmessage = async (event) => {
        try {
          const payload = JSON.parse(String(event.data));
          await this.handleServerMessage(payload);
        } catch (err) {
          this.options.onError?.(err instanceof Error ? err : new Error(String(err)));
        }
      };
    });
  }

  sendAudioChunk(pcm16Buffer: ArrayBuffer): void {
    if (!this.ws || this.ws.readyState !== 1) {
      return;
    }
    this.ws.send(
      JSON.stringify({
        realtimeInput: {
          mediaChunks: [
            {
              mimeType: "audio/pcm;rate=16000",
              data: arrayBufferToBase64(pcm16Buffer),
            },
          ],
        },
      })
    );
  }

  close(): void {
    this.ws?.close();
    this.ws = null;
  }

  private async handleServerMessage(payload: GeminiLiveServerMessage): Promise<void> {
    if (payload.sessionResumptionUpdate?.newHandle) {
      this.resumptionHandle = String(payload.sessionResumptionUpdate.newHandle);
    }

    const serverContent = payload.serverContent;
    if (serverContent) {
      if (serverContent.inputTranscription?.languageCode) {
        this.options.onLanguageDetected?.(String(serverContent.inputTranscription.languageCode));
      }
      if (serverContent.inputTranscription?.text) {
        this.options.onTranscript?.({
          speaker: "user",
          text: String(serverContent.inputTranscription.text),
        });
      }
      if (serverContent.outputTranscription?.text) {
        this.options.onTranscript?.({
          speaker: "agent",
          text: String(serverContent.outputTranscription.text),
        });
      }

      const parts = serverContent.modelTurn?.parts ?? [];
      for (const part of parts) {
        if (part.inlineData?.data) {
          this.options.onAudioChunk?.(base64ToArrayBuffer(String(part.inlineData.data)));
        }
      }
    }

    const functionCalls = payload.toolCall?.functionCalls;
    if (Array.isArray(functionCalls) && this.options.onToolCall) {
      const functionResponses = [];
      for (const call of functionCalls) {
        const result = await this.options.onToolCall(String(call.name), call.args ?? {});
        functionResponses.push({
          id: call.id,
          name: call.name,
          response: { result },
        });
      }
      this.ws?.send(JSON.stringify({ toolResponse: { functionResponses } }));
    }
  }
}
