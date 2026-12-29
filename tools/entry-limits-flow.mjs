/** Browser-test adapter only: silent PCM data, a synthetic stream, and a fetch metadata probe.
 * Application capture, decode, resampling, splitting, consent and API calls remain real.
 * Does not request or claim a physical microphone or live-provider verification. */
export async function installSyntheticRecording(page) {
  await page.addInitScript(() => {
    const probe = { stopped: 0, posts: [] };
    window.entryLimitsProbe = probe;
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => ({ getTracks: () => [{ stop() { probe.stopped++; } }] }) } });
    class SyntheticRecorder {
      static isTypeSupported(type) { return type === 'audio/webm;codecs=opus'; }
      state = 'inactive'; mimeType = 'audio/wav'; ondataavailable = null; onstop = null; onerror = null;
      start() { this.state = 'recording'; }
      stop() {
        if (this.state === 'inactive') return;
        this.state = 'inactive';
        const data = new ArrayBuffer(44 + 1920000 * 2), view = new DataView(data);
        const tag = (offset, value) => [...value].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
        tag(0, 'RIFF'); view.setUint32(4, data.byteLength - 8, true); tag(8, 'WAVE'); tag(12, 'fmt ');
        view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
        view.setUint32(24, 16000, true); view.setUint32(28, 32000, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
        tag(36, 'data'); view.setUint32(40, 1920000 * 2, true);
        this.ondataavailable?.({ data: new Blob([data], { type: 'audio/wav' }) });
        queueMicrotask(() => this.onstop?.());
      }
    }
    window.MediaRecorder = SyntheticRecorder;
    const fetchOriginal = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      if (typeof input === 'string' && input.startsWith('/api/v1/transcriptions') && init?.body instanceof Blob) {
        const bytes = await init.body.arrayBuffer(), view = new DataView(bytes), headers = new Headers(init.headers);
        probe.posts.push({ bytes: bytes.byteLength, riff: String.fromCharCode(...new Uint8Array(bytes, 0, 4)), wave: String.fromCharCode(...new Uint8Array(bytes, 8, 4)), samples: view.getUint32(40, true) / 2, sampleRate: view.getUint32(24, true), channels: view.getUint16(22, true), bits: view.getUint16(34, true), operationId: headers.get('Idempotency-Key'), mode: headers.get('X-Expected-Mode') });
      }
      return fetchOriginal(input, init);
    };
  });
}
