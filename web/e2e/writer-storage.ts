import { fileURLToPath } from 'node:url';
export const writerStorage = fileURLToPath(new URL('../.playwright/writer.json', import.meta.url));
