/** Development-only silent capture. Real decode, preview, splitting and consent remain application code. */
export async function installJournalRecording(page, seconds = 2) {
  await page.addInitScript(({ seconds }) => {
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) } });
    class SilentRecorder {
      static isTypeSupported(type) { return type === 'audio/webm;codecs=opus'; }
      state = 'inactive'; mimeType = 'audio/wav'; ondataavailable = null; onstop = null; onerror = null;
      start() { this.state = 'recording'; }
      stop() {
        if (this.state === 'inactive') return; this.state = 'inactive';
        const bytes = new ArrayBuffer(44 + seconds * 32000), data = new DataView(bytes);
        const tag = (offset, value) => [...value].forEach((letter, index) => data.setUint8(offset + index, letter.charCodeAt(0)));
        tag(0, 'RIFF'); data.setUint32(4, bytes.byteLength - 8, true); tag(8, 'WAVE'); tag(12, 'fmt ');
        data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, 1, true); data.setUint32(24, 16000, true); data.setUint32(28, 32000, true);
        data.setUint16(32, 2, true); data.setUint16(34, 16, true); tag(36, 'data'); data.setUint32(40, bytes.byteLength - 44, true);
        this.ondataavailable?.({ data: new Blob([bytes], { type: 'audio/wav' }) }); queueMicrotask(() => this.onstop?.());
      }
    }
    window.MediaRecorder = SilentRecorder;
  }, { seconds });
}
