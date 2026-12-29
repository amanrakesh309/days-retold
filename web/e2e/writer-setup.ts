import { request, type FullConfig } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

/** Use the real account endpoints once; every browser still has independent IndexedDB. */
export default async function setup(config: FullConfig) {
  const api = await request.newContext({ baseURL: config.projects[0].use.baseURL });
  try {
    const response = await api.get('/auth/session');
    if (!response.ok()) throw new Error('Writer session endpoint is unavailable.');
    const session = await response.json();
    const password = `Fictional test account ${randomUUID()}!`;
    const registered = await api.post('/auth/register', { headers: { 'X-CSRF-TOKEN': session.csrfToken }, form: {
      username: `test_${randomUUID().slice(0, 8)}`, displayName: 'Fictional Browser Writer', password, confirmation: password,
    } });
    if (registered.status() !== 201) throw new Error('Fictional writer registration failed.');
    const directory = fileURLToPath(new URL('../.playwright/', import.meta.url));
    await mkdir(directory, { recursive: true, mode: 0o700 });
    await api.storageState({ path: `${directory}/writer.json` });
  } finally { await api.dispose(); }
}
