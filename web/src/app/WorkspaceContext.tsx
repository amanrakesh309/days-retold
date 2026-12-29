import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import type { ServerProfile } from '../../../contracts/api';
import { getCapabilities } from '../api/client';
import { diaryRepository, type Diary, type DiaryRepository, type WorkspacePurpose } from '../storage';
import type { DraftSession } from './draft-session';
import type { WorkspaceMemory } from '../accounts/WriterContext';

const PROFILE_KEY = 'days-retold:last-profile';
let runtimeProfile: Promise<ServerProfile> | undefined;
function resolveProfile() {
  runtimeProfile ??= getCapabilities().then(({ serverProfile }) => {
    try { localStorage.setItem(PROFILE_KEY, serverProfile); } catch { /* Metadata is optional. */ }
    return serverProfile;
  }).catch(error => { runtimeProfile = undefined; throw error; });
  return runtimeProfile;
}
function previousProfile(): ServerProfile | null {
  try {
    const value = localStorage.getItem(PROFILE_KEY);
    if (value === 'mock' || value === 'local' || value === 'sarvam') return value;
  } catch { /* Unavailable metadata does not choose a workspace. */ }
  return null;
}

interface WorkspaceState {
  repository: DiaryRepository;
  profile: ServerProfile | null;
  purpose: WorkspacePurpose;
  diary: Diary | null;
  loading: boolean;
  unavailable: boolean;
  connectionNotice: boolean;
  sessions: Map<string, DraftSession>;
  volatileText: string;
  setVolatileText(text: string): void;
  clearVolatileBuffers(): void;
  orphanedBuffer: { key: string; text: string } | null;
  discardOrphanedBuffer(): void;
  refresh(): Promise<void>;
  setDiary(diary: Diary): void;
  path(pathname: string, entryId?: string): string;
}
const WorkspaceContext = createContext<WorkspaceState | null>(null);

export function WorkspaceProvider({ children, repository = diaryRepository, initialProfile, ownerId, enabled = true, memory }: {
  children: ReactNode; repository?: DiaryRepository; initialProfile?: ServerProfile; ownerId?: string; enabled?: boolean; memory?: WorkspaceMemory;
}) {
  const location = useLocation();
  const purpose: WorkspacePurpose = location.pathname === '/sample' || new URLSearchParams(location.search).get('workspace') === 'sample' ? 'sample' : 'personal';
  const [profile, setProfile] = useState<ServerProfile | null>(initialProfile ?? null);
  const [resolved, setResolved] = useState(Boolean(initialProfile));
  const [diary, updateDiary] = useState<Diary | null>(null);
  const [loadedKey, setLoadedKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [connectionNotice, setConnectionNotice] = useState(false);
  const [volatileBuffers, updateBuffers] = useState<Record<string, string>>(memory?.buffers ?? {});
  function setVolatileBuffers(update: (previous: Record<string, string>) => Record<string, string>) {
    updateBuffers(previous => { const next = update(previous); if (memory) memory.buffers = next; return next; });
  }
  const sessions = useRef(memory?.sessions ?? new Map<string, DraftSession>()).current;
  const workspaceOwner = purpose === 'personal' ? ownerId : undefined;
  const suffix = workspaceOwner ? `:writer:${workspaceOwner}` : '';
  const key = `${profile ?? 'unknown'}:${purpose}${suffix}`;
  const activeDiary = loadedKey === key ? diary : null;
  const unboundKey = `${key}:unbound`;
  const volatileKey = `${key}:${activeDiary?.diaryId ?? 'unbound'}`;
  const volatileText = volatileBuffers[volatileKey] ?? volatileBuffers[unboundKey] ?? '';
  const setVolatileText = (text: string) => setVolatileBuffers(previous => {
    const next = { ...previous, [volatileKey]: text };
    if (volatileKey !== unboundKey) delete next[unboundKey];
    return next;
  });
  const orphan = activeDiary ? Object.entries(volatileBuffers).find(([bufferKey, text]) => text
    && bufferKey.startsWith(`${key}:`) && bufferKey !== volatileKey && bufferKey !== unboundKey) : undefined;
  const orphanedBuffer = orphan ? { key: orphan[0], text: orphan[1] } : null;
  function clearVolatileBuffers() {
    setVolatileBuffers(previous => Object.fromEntries(Object.entries(previous).filter(([bufferKey]) => !bufferKey.startsWith(`${key}:`))));
  }
  useEffect(() => {
    if (initialProfile) return;
    let active = true;
    resolveProfile().then(value => { if (active) { setProfile(value); setResolved(true); } }).catch(() => {
      if (active) { setProfile(previousProfile()); setConnectionNotice(true); setResolved(true); }
    });
    return () => { active = false; };
  }, [initialProfile]);
  useEffect(() => {
    if (!resolved) return;
    if (!enabled) { updateDiary(null); setUnavailable(false); setLoading(false); setLoadedKey(key); return; }
    if (!profile) { updateDiary(null); setUnavailable(true); setLoading(false); setLoadedKey(key); return; }
    let active = true;
    setLoading(true);
    repository.openWorkspace(profile, purpose, workspaceOwner).then(value => {
      if (active) { updateDiary(value); setUnavailable(false); }
    }).catch(() => { if (active) { updateDiary(null); setUnavailable(true); } })
      .finally(() => { if (active) { setLoading(false); setLoadedKey(key); } });
    return () => { active = false; };
  }, [profile, purpose, repository, resolved, workspaceOwner, enabled, key]);
  useEffect(() => {
    const protect = (event: BeforeUnloadEvent) => {
      if (Object.values(volatileBuffers).some(Boolean) || [...sessions.values()].some(session => session.needsProtection)) {
        event.preventDefault(); event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', protect);
    return () => window.removeEventListener('beforeunload', protect);
  }, [sessions, volatileBuffers]);
  async function refresh() {
    if (!enabled) return;
    if (!profile) {
      const confirmedProfile = await resolveProfile();
      setVolatileBuffers(previous => {
        const next = { ...previous, [`${confirmedProfile}:${purpose}${suffix}:unbound`]: previous[unboundKey] ?? '' };
        delete next[unboundKey]; return next;
      });
      setProfile(confirmedProfile); setConnectionNotice(false); return;
    }
    const next = await repository.openWorkspace(profile, purpose, workspaceOwner);
    updateDiary(next); setUnavailable(false); setLoadedKey(key); setLoading(false);
  }
  return <WorkspaceContext.Provider value={{ repository, profile, purpose,
    diary: activeDiary, loading: loading || !resolved || loadedKey !== key,
    unavailable, connectionNotice, sessions, volatileText, setVolatileText, clearVolatileBuffers, orphanedBuffer,
    discardOrphanedBuffer() {
      if (orphanedBuffer) setVolatileBuffers(previous => { const next = { ...previous }; delete next[orphanedBuffer.key]; return next; });
    }, refresh,
    setDiary: updateDiary,
    path(pathname, entryId) {
      const query = new URLSearchParams();
      if (purpose === 'sample' && pathname !== '/sample') query.set('workspace', 'sample');
      if (entryId) query.set('entry', entryId);
      return pathname + (query.size ? `?${query}` : '');
    },
  }}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('Workspace provider is required.');
  return value;
}
