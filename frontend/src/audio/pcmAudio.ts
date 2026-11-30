export interface PcmChunker {
  push: (samples: Float32Array) => void;
}

/**
 * Accumulates Float32 mono samples and emits 16-bit PCM ArrayBuffers
 * of `chunkSamples` length (default: 1600 samples = 100ms at 16kHz).
 */
export function float32ToPcm16Chunker(
  onChunk: (pcm16Buffer: ArrayBuffer) => void,
  chunkSamples = 1600
): PcmChunker {
  let buffer = new Int16Array(chunkSamples);
  let offset = 0;

  return {
    push(samples: Float32Array) {
      for (let i = 0; i < samples.length; i += 1) {
        const clamped = Math.max(-1, Math.min(1, samples[i]));
        buffer[offset] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
        offset += 1;

        if (offset >= chunkSamples) {
          onChunk(buffer.slice(0, chunkSamples).buffer);
          buffer = new Int16Array(chunkSamples);
          offset = 0;
        }
      }
    },
  };
}

/**
 * Schedules incoming 24kHz 16-bit PCM chunks seamlessly on an AudioContext.
 */
export class PcmPlaybackQueue {
  private nextStartTime = 0;
  private activeSources: AudioBufferSourceNode[] = [];

  constructor(
    private readonly audioContext: AudioContext,
    private readonly sampleRate = 24000
  ) {}

  enqueue(pcm16Buffer: ArrayBuffer): void {
    const int16 = new Int16Array(pcm16Buffer);
    if (int16.length === 0) {
      return;
    }

    const audioBuffer = this.audioContext.createBuffer(1, int16.length, this.sampleRate);
    const channelData = audioBuffer.getChannelData(0);
    for (let i = 0; i < int16.length; i += 1) {
      channelData[i] = int16[i] / 0x8000;
    }

    const source = this.audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.audioContext.destination);
    this.activeSources.push(source);

    const startAt = Math.max(this.audioContext.currentTime, this.nextStartTime);
    source.start(startAt);
    this.nextStartTime = startAt + int16.length / this.sampleRate;
  }

  reset(): void {
    this.nextStartTime = 0;
    for (const source of this.activeSources) {
      try {
        source.stop?.();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.activeSources = [];
  }
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}
