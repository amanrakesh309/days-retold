import { type DiaryRepository, type Entry, type CorrectionGuard, StorageError } from '../storage';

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
  private correctionReview: { guard: CorrectionGuard; text: string } | null = null;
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
    } else if (code === 'ENTRY_TOO_LONG') {
      this.error = 'Keep the entry within 2,000 characters before saving. Your words remain here.';
    } else {
      this.error = "This entry hasn’t been saved. Your words are still here. You can retry or copy them.";
    }
    this.dirty = true;
  }
  change(text: string) {
    this.correctionReview = null;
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
  /** Wait for every staged write before leaving a page, without committing an original. */
  async flushDraft(): Promise<boolean> {
    let pending: Promise<void>;
    do { pending = this.queue; await pending; } while (pending !== this.queue);
    return !this.blocked && !this.needsProtection && !this.saving;
  }
  async previewCorrection(): Promise<CorrectionGuard> {
    if (this.saving || this.blocked) throw new StorageError('CONFLICT');
    this.saving=true; this.notify();
    try {
      await this.queue;
      if (this.blocked) throw new StorageError('CONFLICT');
      const guard=await this.repository.previewCorrection(this.entry.diaryId,this.entry.entryId,this.entry.revision,this.entry.draftRevision);
      this.correctionReview={guard,text:this.text};
      return guard;
    } catch(error) {this.failed(error);throw error;}
    finally {this.saving=false;this.notify();}
  }
  async save(correction?: CorrectionGuard) {
    if (this.saving || this.blocked) return;
    this.saving = true; this.error = null; this.notify();
    await this.queue;
    try {
      if (this.blocked) return;
      if (correction && (this.correctionReview?.guard !== correction || this.correctionReview.text !== this.text)) {
        this.error='Your edit changed. Review the chapter impact again before saving.';return;
      }
      this.entry = await this.repository.saveEntry(this.entry.diaryId, this.entry.entryId, this.text, this.entry.revision, this.entry.draftRevision,correction);
      this.dirty = false; this.committed = true; this.error = null;
      this.correctionReview=null;
    } catch (error) {
      if (correction && error instanceof StorageError && error.code==='CONFLICT') {
        const current=await this.repository.getEntry(this.entry.diaryId,this.entry.entryId).catch(()=>undefined);
        if (current?.revision===this.entry.revision && current.draftRevision===this.entry.draftRevision) {
          this.error='Your book changed. Review the chapter impact again before saving.';this.dirty=true;return;
        }
      }
      this.failed(error);
    }
    finally { this.saving = false; this.notify(); }
  }
  async discard() {
    if (this.saving) return;
    this.saving = true; this.notify();
    try {
      await this.queue;
      this.entry = await this.repository.discardEdit(this.entry.diaryId, this.entry.entryId, this.entry.revision, this.entry.draftRevision);
      this.text = this.entry.originalText ?? ''; this.dirty = false; this.error = null;
      this.correctionReview=null;
    } finally { this.saving = false; this.notify(); }
  }
}
