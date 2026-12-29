import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useWorkspace } from './WorkspaceContext';
import { hindiMessages } from './messages-hi';

export type InterfaceLanguage = 'en' | 'hi';
export function message(text: string, language: InterfaceLanguage, values: Record<string, string | number> = {}) {
  const key = text.trim().replace(/\s+/gu, ' ');
  const translated = language === 'hi' ? hindiMessages[key] ?? key : key;
  const prefix = /^\s/u.test(text) ? ' ' : '', suffix = /\s$/u.test(text) ? ' ' : '';
  return prefix + translated.replace(/\{(\w+)\}/gu, (_, name: string) => String(values[name] ?? `{${name}}`)) + suffix;
}
interface InterfaceState { language: InterfaceLanguage; locale: string; t(text: string, values?: Record<string, string | number>): string; change(language: InterfaceLanguage): Promise<void>; busy: boolean; error: string }
const fallback: InterfaceState = { language: 'en', locale: 'en-IN', t: (text, values) => message(text, 'en', values), change: async () => {}, busy: false, error: '' };
const InterfaceContext = createContext<InterfaceState>(fallback);
export function InterfaceLanguageProvider({ children }: { children: ReactNode }) {
  const { diary, repository, setDiary } = useWorkspace();
  const language = diary?.interfaceLanguage ?? 'en';
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  useEffect(() => { setBusy(false); setError(''); }, [diary?.diaryId]);
  const active = useRef(''); active.current = diary?.diaryId ?? '';
  useEffect(() => { active.current = diary?.diaryId ?? ''; return () => { active.current = ''; }; }, [diary?.diaryId]);
  const t = useCallback((text: string, values: Record<string, string | number> = {}) => message(text, language, values), [language]);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  async function change(next: InterfaceLanguage) {
    if (!diary || busy || next === language) return;
    const id = diary.diaryId; setBusy(true); setError('');
    try { const updated = await repository.setPreferences(id, { interfaceLanguage: next }); if (active.current === id) setDiary(updated); }
    catch { if (active.current === id) setError(t('Language could not be saved. Your writing is unchanged.')); }
    finally { if (active.current === id) setBusy(false); }
  }
  return <InterfaceContext.Provider value={{ language, locale: language === 'hi' ? 'hi-IN' : 'en-IN', t, change, busy, error }}>{children}</InterfaceContext.Provider>;
}
export function useInterfaceLanguage() { return useContext(InterfaceContext); }
