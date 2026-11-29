class Pcm16CaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.chunkSize = 1600; // 100ms at 16kHz
    this.buffer = new Int16Array(this.chunkSize);
    this.offset = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0]) {
      return true;
    }

    const channel = input[0];
    for (let i = 0; i < channel.length; i += 1) {
      const clamped = Math.max(-1, Math.min(1, channel[i]));
      this.buffer[this.offset] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
      this.offset += 1;

      if (this.offset >= this.chunkSize) {
        const chunk = this.buffer.slice(0, this.chunkSize).buffer;
        this.port.postMessage(chunk, [chunk]);
        this.offset = 0;
      }
    }
    return true;
  }
}

registerProcessor("pcm16-capture-processor", Pcm16CaptureProcessor);
