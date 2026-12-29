import { describe, expect, it } from 'vitest';
import { message } from './InterfaceLanguage';
import { hindiMessages } from './messages-hi';

describe('interface copy', () => {
  it('localizes labels and placeholder values without changing supplied names', () => {
    expect(message('Save entry', 'hi')).toBe('प्रविष्टि सहेजें');
    expect(message('Chapter {number}', 'hi', { number: 2 })).toBe('अध्याय 2');
    expect(message('Saved narrator · {name}', 'hi', { name: 'Blue Door' })).toContain('Blue Door');
    expect(message('Read in ', 'en')).toBe('Read in ');
    expect(message(' Read in ', 'hi')).toBe(' पढ़ने की भाषा ');
  });
  it('retains interpolation slots in all translated messages', () => {
    for (const [source, translation] of Object.entries(hindiMessages)) {
      expect(translation.match(/\{\w+\}/gu) ?? [], source).toEqual(source.match(/\{\w+\}/gu) ?? []);
    }
  });
});
