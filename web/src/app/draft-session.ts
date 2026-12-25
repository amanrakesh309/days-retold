import { type DiaryRepository, type Entry, StorageError } from '../storage';

/** A page's unsaved buffer survives route changes; only repository commits imply persistence. */
export class DraftSession {
  entry: Entry;
  text: string;
  pending = 0;
  dirty = false;
  saving = false;
  committed = false;
  error: string | null = null;
  private blocked = false;
  private queue: Promise<void> = Promise.resolve();
  private listeners = new Set<() => void>();
  constructor(private repository: DiaryRepository, entry: Entry) {
    this.entry = entry;
    this.text = entry.draftText ?? entry.originalText ?? '';
  }
  get needsProtection() { return this.pending > 0 || this.dirty; }
  subscribe(listener: () => void) { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; }
  private notify() { this.listeners.forEach(listener => listener()); }
  private failed(error: unknown) {
    const code = error instanceof StorageError ? error.code : '';
    if (['CONFLICT', 'WORKSPACE_CHANGED', 'NOT_FOUND', 'CHAPTER_LOCKED'].includes(code)) {
      this.blocked = true;
      this.error = 'This entry changed in another tab. Your words are still here. Copy them before reopening the diary.';
    } else {
      this.error = "This entry hasn’t been saved. Your words are still here. You can retry or copy them.";
    }
    this.dirty = true;
  }
  change(text: string) {
    this.text = text; this.dirty = true; this.committed = false;
    if (this.blocked) { this.notify(); return; }
    this.pending += 1; this.notify();
    this.queue = this.queue.then(async () => {
      try {
        this.entry = await this.repository.writeDraft(this.entry.diaryId, this.entry.entryId, text, this.entry.revision, this.entry.draftRevision);
        if (this.text === text) { this.dirty = false; this.error = null; }
      } catch (error) { this.failed(error); }
      finally { this.pending -= 1; this.notify(); }
    });
  }
  async save() {
    if (this.saving || this.blocked) return;
    this.saving = true; this.error = null; this.notify();
    await this.queue;
    try {
      if (this.blocked) return;
      this.entry = await this.repository.saveEntry(this.entry.diaryId, this.entry.entryId, this.text, this.entry.revision, this.entry.draftRevision);
      this.dirty = false; this.committed = true; this.error = null;
    } catch (error) { this.failed(error); }
    finally { this.saving = false; this.notify(); }
  }
  async discard() {
    if (this.saving) return;
    this.saving = true; this.notify();
    try {
      await this.queue;
      this.entry = await this.repository.discardEdit(this.entry.diaryId, this.entry.entryId, this.entry.revision, this.entry.draftRevision);
      this.text = this.entry.originalText ?? ''; this.dirty = false; this.error = null;
    } finally { this.saving = false; this.notify(); }
  }
}
