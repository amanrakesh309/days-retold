# Browser storage boundary

P1 uses the `twisted-diary` IndexedDB database through Dexie. `index.ts` exports the typed models, database and repository. UI components use `diaryRepository`; storage code never makes a network request or logs content.

The five architecture stores are `diaries`, `entries`, `takes`, `chapters` and `audio`. Schema v1 defines their compound keys and unique workspace/take/chapter constraints. Schema v2 adds an empty cue set to legacy takes without modifying their text or existing cues. P1 creates no narration or chapter records; those tables prepare later phases and participate in correction/reset cleanup. Audio records require a take ID. Raw microphone recordings have no storage path.

A workspace key combines server profile and purpose, for example `mock:personal` or `local:sample`. First use allocates its opaque diary ID. Reset deletes that workspace's complete record set and replaces the ID in one transaction; another workspace is unaffected. Sample setup seeds one explicitly fictional original, while the personal workspace starts without a setting or book history. The complete two-chapter sample remains a later phase.

Entries retain their device-local `localDate` and UTC timestamps. Draft writes preserve `originalText`. Only explicit save commits the original. `revision` changes when committed words change; `draftRevision` changes with each draft/save/discard mutation. Callers pass both expected revisions when writing or saving to reject stale tabs and late autosaves. An unchanged original keeps its source revision and derived material. The initial saved date/time remains stable on edit.

`getTodayDraft` resumes only uncommitted entries, including an unfinished page from an earlier date; its original date is retained. A staged edit of a saved original is resumed through Diary and `getEntry`, not relabelled as a new Today entry. `listEntries` contains committed originals only, newest local date first. Draft editor code must await its ordered writes before explicit save and retain on-screen text when a write fails.

Changed originals and deletions purge their own takes, translations and every associated audio variant in the same transaction. P1 blocks editing/deleting accepted chapter sources with `CHAPTER_LOCKED`; confirmed suffix rollback begins in P5. Reset still clears every store. A deleted or reset record is never recreated by a stale operation.

Failures expose safe `StorageError.code` values only: `STORAGE_UNAVAILABLE`, `CONFLICT`, `WORKSPACE_CHANGED`, `NOT_FOUND`, `CHAPTER_LOCKED`, `INVALID_SETTING`, `EMPTY_ENTRY`. Native database exceptions are not exposed or logged. Transaction tests use fictional fixtures, fake IndexedDB and injected quota/denial failures. No network operation belongs inside a transaction.
