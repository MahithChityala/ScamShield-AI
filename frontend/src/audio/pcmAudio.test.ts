import { describe, expect, it, vi } from "vitest";
import { float32ToPcm16Chunker, PcmPlaybackQueue } from "./pcmAudio";

describe("float32ToPcm16Chunker", () => {
  it("emits 100ms 16kHz mono PCM16 chunks (1600 samples / 3200 bytes)", () => {
    const chunks: ArrayBuffer[] = [];
    const chunker = float32ToPcm16Chunker((buf) => chunks.push(buf), 1600);

    // Feed 2000 float32 samples (e.g., 1600 + 400 remainder)
    const input = new Float32Array(2000).fill(0.5);
    chunker.push(input);

    expect(chunks.length).toBe(1);
    expect(chunks[0].byteLength).toBe(3200);

    // Feed another 1200 samples -> triggers second 1600-sample chunk
    chunker.push(new Float32Array(1200).fill(-0.5));
    expect(chunks.length).toBe(2);
    expect(chunks[1].byteLength).toBe(3200);
  });
});

describe("PcmPlaybackQueue", () => {
  it("schedules 24kHz PCM16 audio buffers sequentially", () => {
    const startMock = vi.fn();
    const connectMock = vi.fn();
    const fakeCtx = {
      sampleRate: 24000,
      currentTime: 1.0,
      destination: {},
      createBuffer: vi.fn((_ch: number, len: number, sr: number) => ({
        sampleRate: sr,
        length: len,
        getChannelData: () => new Float32Array(len),
      })),
      createBufferSource: vi.fn(() => ({
        buffer: null,
        connect: connectMock,
        start: startMock,
      })),
    } as unknown as AudioContext;

    const queue = new PcmPlaybackQueue(fakeCtx, 24000);
    const pcm = new Int16Array(240).buffer;
    queue.enqueue(pcm);
    queue.enqueue(pcm);

    expect(startMock).toHaveBeenCalledTimes(2);
    expect(startMock.mock.calls[0][0]).toBeCloseTo(1.0, 4);
    expect(startMock.mock.calls[1][0]).toBeCloseTo(1.01, 4);
  });
});
