import { describe, expect, it } from 'vitest';
import sample from '../../../../fixtures/public-sample.json';
import { hasSamplePlan, sampleVoices } from './sample-audio';
import type { PlaybackSelection } from './controller';
import type { NarrationCue } from '../../../../contracts/api';

const selection: PlaybackSelection = { diaryId: 'fictional-sample', takeId: 'fictional-take', text: sample.chapters[1].scene,
  language: 'en-IN', cues: sample.chapters[1].cues as NarrationCue[], voiceId: 'local-samantha-en', provider: 'fixture',
  model: 'macos-system-speech', format: 'wav', delivery: 'directed', rulesVersion: 1 };
describe('approved sample audio identity', () => {
  it('matches a complete approved plan and its plain version', () => {
    expect(hasSamplePlan(selection)).toBe(true);
    expect(hasSamplePlan({ ...selection, delivery: 'plain' })).toBe(true);
    expect(sampleVoices(selection.text, 'en-IN').map(voice => voice.id)).toEqual(['local-samantha-en', 'local-daniel-en']);
  });
  it.each([
    { text: selection.text + ' ' }, { voiceId: 'unverified-voice' }, { language: 'hi-IN' as const }, { provider: 'sarvam' },
    { model: 'bulbul:v4-pro' }, { format: 'mp3' }, { rulesVersion: 2 }, { cues: [{ sentence: 0, emotion: 'whisper' as const, soundAfter: null }] },
  ])('refuses an unmatched passage or setting %j', change => {
    expect(hasSamplePlan({ ...selection, ...change })).toBe(false);
  });
  it('offers no borrowed voice for arbitrary or changed text', () => {
    expect(sampleVoices('A different fictional story.', 'en-IN')).toEqual([]);
    expect(sampleVoices(sample.chapters[1].hindi, 'hi-IN').map(voice => voice.id)).toEqual(['local-lekha-hi']);
    expect(sampleVoices(sample.chapters[1].hindi, 'en-IN')).toEqual([]);
  });
});
