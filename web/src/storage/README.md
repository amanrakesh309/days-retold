# Browser storage boundary

Dexie is pinned for the P1 implementation. P0 opens no database and persists no data. P1 will own versioned stores, workspace IDs and local transactions here, following the architecture. No network operation belongs inside a storage transaction. Raw microphone recordings must never be persisted.
