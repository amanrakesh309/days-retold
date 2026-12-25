import Dexie, { type Table } from 'dexie';
import type { AudioClip, Chapter, Diary, Entry, Take } from './models';

export const DB_NAME = 'twisted-diary';
export const STORE_SCHEMA_V1 = {
  diaries: 'diaryId,&workspaceKey',
  entries: '[diaryId+entryId],diaryId,[diaryId+localDate],savedAt',
  takes: '[diaryId+takeId],&[diaryId+entryId+style],diaryId,[diaryId+entryId]',
  chapters: '[diaryId+number],&[diaryId+entryId],diaryId',
  audio: 'cacheKey,diaryId,[diaryId+takeId]',
};

export class DiaryDatabase extends Dexie {
  diaries!: Table<Diary, string>;
  entries!: Table<Entry, [string, string]>;
  takes!: Table<Take, [string, string]>;
  chapters!: Table<Chapter, [string, number]>;
  audio!: Table<AudioClip, string>;

  constructor(name = DB_NAME) {
    super(name);
    this.version(1).stores(STORE_SCHEMA_V1);
    this.version(2).stores(STORE_SCHEMA_V1).upgrade(transaction => transaction.table<Take>('takes').toCollection().modify(take => {
      if (take.cues === undefined) take.cues = [];
    }));
  }
}
