import 'fake-indexeddb/auto';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DiaryApp as App } from '../App';
import { DiaryDatabase, DiaryRepository } from '../storage';

const databases: DiaryDatabase[] = [];
const capabilities = {
  schemaVersion: 1, serverProfile: 'sarvam', mode: 'restricted', allowedOperations: [], languages: ['en-IN', 'hi-IN'], csrfToken: 'fictional-before-login',
  access: { operatorLoginAvailable: false, authenticated: false },
  story: { provider: 'disabled', model: 'sarvam-105b', available: false },
  narration: { capabilitiesVersion: 1, model: 'bulbul:v4-pro', paidAvailable: false, cachedReplayAvailable: true, directionEnabled: false, rulesVersion: 1, codec: null, maxPartCharacters: 500, maxParts: 8, voices: [], defaults: { fantasy: null, comedy: null } },
};
function openOperator() {
  const database = new DiaryDatabase(`days-retold-access-${crypto.randomUUID()}`); databases.push(database);
  const repository = new DiaryRepository(database);
  render(<MemoryRouter initialEntries={['/operator']}><App repository={repository} initialProfile="sarvam"/></MemoryRouter>);
  return { database, repository };
}
afterEach(async () => { vi.unstubAllGlobals(); await Promise.all(databases.splice(0).map(database => database.delete())); });

describe('operator access separate from diary ownership', () => {
  it('shows an unavailable sign-in without credentials or content submission', async () => {
    const sent: string[] = []; vi.stubGlobal('fetch', async (url: string) => { sent.push(url); return new Response(JSON.stringify(capabilities)); });
    openOperator();
    expect(await screen.findByRole('heading', { name: 'Operator access' })).toBeVisible();
    expect(await screen.findByText(/Operator sign-in is unavailable/)).toBeVisible();
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Return to writing' })).toHaveAttribute('href', '/today');
    expect(sent).toEqual(['/api/v1/capabilities']);
  });

  it('refreshes tokens after explicit sign-in and sign-out without changing the workspace', async () => {
    let authenticated = false; const sent: { url: string; init?: RequestInit }[] = [];
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      sent.push({ url, init });
      if (url === '/api/v1/capabilities') return new Response(JSON.stringify({ ...capabilities, csrfToken: authenticated ? 'fictional-after-login' : 'fictional-before-login', access: { operatorLoginAvailable: true, authenticated } }));
      authenticated = url === '/session/login';
      return new Response(JSON.stringify({ authenticated }));
    });
    const { database } = openOperator();
    const username = await screen.findByLabelText('Operator name'); const password = screen.getByLabelText('Password');
    await userEvent.type(username, 'fictional-operator'); await userEvent.type(password, 'fictional-password');
    const owner = (await database.diaries.toArray())[0].diaryId;
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(/Signed in as the operator/)).toBeVisible();
    const login = sent.find(item => item.url === '/session/login')!;
    expect(login.init).toMatchObject({ method: 'POST', credentials: 'same-origin', cache: 'no-store' });
    expect(new Headers(login.init?.headers).get('X-CSRF-TOKEN')).toBe('fictional-before-login');
    expect(new URLSearchParams(login.init?.body as string).get('password')).toBe('fictional-password');
    expect(password).toHaveValue('');
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeVisible();
    expect(new Headers(sent.find(item => item.url === '/session/logout')?.init?.headers).get('X-CSRF-TOKEN')).toBe('fictional-after-login');
    expect(sent.map(item => item.url)).toEqual(['/api/v1/capabilities', '/session/login', '/api/v1/capabilities', '/session/logout', '/api/v1/capabilities']);
    expect((await database.diaries.toArray())[0].diaryId).toBe(owner);
    expect(await database.entries.count()).toBe(0);
  });

  it('clears a rejected password, refreshes capabilities and requires another explicit action', async () => {
    const sent: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      sent.push(url);
      return url === '/api/v1/capabilities' ? new Response(JSON.stringify({ ...capabilities, access: { operatorLoginAvailable: true, authenticated: false } })) : new Response('<html>private credential failure</html>', { status: 401 });
    });
    openOperator();
    await userEvent.type(await screen.findByLabelText('Operator name'), 'fictional-operator');
    const password = screen.getByLabelText('Password'); fireEvent.change(password, { target: { value: 'fictional-password' } });
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(password).toHaveValue(''));
    expect(await screen.findByRole('alert')).toHaveTextContent(/review/i);
    expect(document.body).not.toHaveTextContent('private credential failure');
    expect(sent).toEqual(['/api/v1/capabilities', '/session/login', '/api/v1/capabilities']);
  });
});
