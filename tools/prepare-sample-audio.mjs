/** Explicit, owner-approved offline fixture preparation. Never invoked by application/build/CI. */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { planNarration } from '../web/src/domain/narration/planner.ts';

if (process.platform !== 'darwin' || !process.argv.includes('--owner-approved')) throw new Error('Requires macOS and explicit owner approval for these fictional recordings.');
const root = new URL('../', import.meta.url);
const manifestPath = new URL('fixtures/approved-audio-manifest.json', root);
const previous = JSON.parse(await readFile(manifestPath, 'utf8'));
if (previous.clips.length && !process.argv.includes('--replace-approved')) throw new Error('Approved recordings already exist; replacement requires an explicit choice.');
const sample = JSON.parse(await readFile(new URL('fixtures/public-sample.json', root), 'utf8'));
const installed = spawnSync('/usr/bin/say', ['-v', '?'], { encoding: 'utf8' });
if (installed.status !== 0) throw new Error('Cannot inspect installed local voices.');
const voices = [
  { id: 'local-samantha-en', label: 'Samantha · local sample', system: 'Samantha', language: 'en-IN' },
  { id: 'local-daniel-en', label: 'Daniel · local sample', system: 'Daniel', language: 'en-IN' },
  { id: 'local-lekha-hi', label: 'Lekha · local sample', system: 'Lekha', language: 'hi-IN' },
];
for (const voice of voices) if (!installed.stdout.split('\n').some(line => line.startsWith(`${voice.system} `))) throw new Error('A required installed voice is missing. No download or substitute is allowed.');
const directory = new URL('web/src/assets/sample-audio/', root);
await mkdir(directory, { recursive: true });
const temporary = await mkdtemp('/private/tmp/days-retold-local-speech-');
const clips = [];
function canonical(source, soft) {
  if (source.toString('ascii', 0, 4) !== 'RIFF' || source.toString('ascii', 8, 12) !== 'WAVE') throw new Error('Local renderer returned no WAV.');
  let format, data;
  for (let offset = 12; offset + 8 <= source.length;) {
    const size = source.readUInt32LE(offset + 4), value = source.subarray(offset + 8, offset + 8 + size);
    if (value.length !== size) throw new Error('Incomplete local WAV.');
    const kind = source.toString('ascii', offset, offset + 4);
    if (kind === 'fmt ') format = value;
    if (kind === 'data') data = Buffer.from(value);
    offset += 8 + size + size % 2;
  }
  if (!format || !data?.length || format.readUInt16LE(0) !== 1 || format.readUInt16LE(2) !== 1 || format.readUInt16LE(14) !== 16) throw new Error('Local speech must be nonempty mono PCM16.');
  let peak = 0;
  for (let i = 0; i < data.length; i += 2) { const value = Math.round(data.readInt16LE(i) * (soft ? 0.7 : 1)); data.writeInt16LE(value, i); peak = Math.max(peak, Math.abs(value)); }
  if (peak < 128) throw new Error('Silent local output is not approved narration.');
  const header = Buffer.alloc(44); header.write('RIFF'); header.writeUInt32LE(data.length + 36, 4); header.write('WAVEfmt ', 8); header.writeUInt32LE(16, 16);
  format.copy(header, 20, 0, 16); header.write('data', 36); header.writeUInt32LE(data.length, 40);
  return { bytes: Buffer.concat([header, data]), seconds: data.length / format.readUInt32LE(4) / 2, peak };
}
async function render(fixtureId, text, language, cues, delivery, voice) {
  const plan = planNarration({ text, cues, delivery, rulesVersion: 1 });
  for (const part of plan.parts) {
    const id = `${fixtureId}-${voice.id}-${delivery}-${part.index}`;
    const input = join(temporary, `${id}.txt`), output = join(temporary, `${id}.wav`);
    await writeFile(input, part.text);
    const soft = part.emotion === 'whisper';
    const result = spawnSync('/usr/bin/say', ['-v', voice.system, '-r', soft ? '132' : '170', '--file-format=WAVE', '--data-format=LEI16@22050', '-o', output, '-f', input], { encoding: 'utf8' });
    if (result.status !== 0) throw new Error('Local speech rendering failed. No network fallback or retry.');
    const { bytes, seconds, peak } = canonical(await readFile(output), soft);
    await writeFile(new URL(`${id}.wav`, directory), bytes);
    clips.push({ id, fixtureId, passage: text, exactText: part.text, finalScript: part.finalScript, language,
      voiceId: voice.id, voiceLabel: voice.label, systemVoice: voice.system, provider: 'fixture', model: 'macos-system-speech',
      delivery, rulesVersion: 1, partIndex: part.index, partCount: plan.parts.length, codec: 'wav', mimeType: 'audio/wav',
      localPath: `web/src/assets/sample-audio/${id}.wav`, sha256: createHash('sha256').update(bytes).digest('hex'),
      bytes: bytes.length, seconds, peak, approval: { status: 'approved', scope: 'Owner-approved local system-voice recordings for the fictional P6 sample' } });
  }
}
try {
  for (const chapter of sample.chapters) {
    for (const voice of voices.filter(voice => voice.language === 'en-IN')) {
      await render(`${chapter.id}-fantasy`, chapter.scene, 'en-IN', chapter.cues, 'plain', voice);
      await render(`${chapter.id}-fantasy`, chapter.scene, 'en-IN', chapter.cues, 'directed', voice);
      await render(`${chapter.id}-comedy`, chapter.comedy, 'en-IN', [], 'plain', voice);
    }
    const hindi = voices.find(voice => voice.language === 'hi-IN');
    await render(`${chapter.id}-fantasy-hi`, chapter.hindi, 'hi-IN', [], 'plain', hindi);
    await render(`${chapter.id}-comedy-hi`, chapter.comedyHindi, 'hi-IN', [], 'plain', hindi);
  }
  const text = 'The Blue Door... it knocked back.';
  await render('comparison', text, 'en-IN', [{ sentence: 0, emotion: 'whisper', soundAfter: null }], 'plain', voices[0]);
  await render('comparison', text, 'en-IN', [{ sentence: 0, emotion: 'whisper', soundAfter: null }], 'directed', voices[0]);
  await render('comparison', text, 'en-IN', [{ sentence: 0, emotion: 'whisper', soundAfter: null }], 'directed', voices[1]);
  await writeFile(manifestPath, JSON.stringify({ ...previous, clips,
    status: 'Owner-approved local system speech for exact fictional sample passages only. No Sarvam or Bulbul audio.',
    directionNote: 'Local directed rehearsal slows and softens the selected sentence. It does not establish Pro delivery, access, latency or quality.',
    preparation: { command: 'node tools/prepare-sample-audio.mjs --owner-approved', renderer: '/usr/bin/say', networkRequests: 0, sarvamCredits: 0 },
  }, null, 2) + '\n');
  console.log(JSON.stringify({ renderedClips: clips.length, bytes: clips.reduce((sum, clip) => sum + clip.bytes, 0), localVoices: voices.map(voice => voice.id), sarvamCredits: 0 }));
} finally { await rm(temporary, { recursive: true, force: true }); }
