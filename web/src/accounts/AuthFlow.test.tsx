import 'fake-indexeddb/auto';
import { afterEach, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { App } from '../App';
import { DiaryDatabase, DiaryRepository, StorageError } from '../storage';

const databases: DiaryDatabase[] = [];
afterEach(async () => { vi.unstubAllGlobals(); await Promise.all(databases.splice(0).map(database => database.delete())); });
const alice = { id: '11111111-1111-4111-8111-111111111111', username: 'alice', displayName: 'Fictional Alice', provider: 'password' };
function backend(options: { wrongPassword?: boolean; state?: { account: typeof alice | null } } = {}) {
  const state = options.state ?? { account: null as typeof alice | null };
  const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url === '/auth/session') return Response.json({ schemaVersion: 1, authenticated: state.account !== null, account: state.account,
      csrfToken: 'fictional-writer-csrf', registrationAvailable: true, googleAvailable: false });
    if (url === '/auth/login' || url === '/auth/register') {
      if (options.wrongPassword) return Response.json({ code: 'SIGN_IN_FAILED', message: 'The username or password is incorrect.', retryable: false, operationId: '' }, { status: 401 });
      state.account = alice; return Response.json({ authenticated: true }, { status: url.endsWith('register') ? 201 : 200 });
    }
    if (url === '/auth/logout') { state.account = null; return Response.json({ authenticated: false }); }
    return Response.json({ code: 'SERVICE_UNAVAILABLE', message: 'Fictional offline service', retryable: false, operationId: '' }, { status: 503 });
  });
  vi.stubGlobal('fetch', fetcher); return fetcher;
}
function Location() { const location = useLocation(); return <output aria-label="Test location">{location.pathname + location.search}</output>; }
function open(route: string) {
  const database = new DiaryDatabase(`fictional-writer-ui-${crypto.randomUUID()}`); databases.push(database);
  const repository = new DiaryRepository(database);
  render(<MemoryRouter initialEntries={[route]}><App repository={repository} initialProfile="mock"/><Location/></MemoryRouter>);
  return { database, repository };
}

it('requires a confirmed writer session before opening a personal diary', async () => {
  backend(); const { database } = open('/today');
  expect(await screen.findByRole('heading', { name: 'Sign in to Days Retold' })).toBeVisible();
  expect(await database.diaries.count()).toBe(0);
  expect(screen.queryByRole('textbox', { name: 'What stayed with you today?' })).not.toBeInTheDocument();
});

it('registers and opens only the confirmed writer workspace', async () => {
  const fetcher = backend(); const { database } = open('/register');
  await screen.findByRole('heading', { name: 'Create your account' });
  await waitFor(() => expect(screen.getByLabelText('Username')).toBeEnabled());
  await userEvent.type(screen.getByLabelText('Your name', { exact: true }), 'Fictional Alice');
  await userEvent.type(screen.getByLabelText('Username', { exact: true }), 'alice');
  await userEvent.type(screen.getByLabelText('Password', { exact: true }), 'A fictional passphrase 2026!');
  await userEvent.type(screen.getByLabelText('Confirm password', { exact: true }), 'A fictional passphrase 2026!');
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
  await waitFor(() => expect(screen.getByLabelText('Test location')).toHaveTextContent('/home'));
  await waitFor(async () => expect((await database.diaries.toArray()).some(diary => diary.ownerId === alice.id)).toBe(true));
  const request = fetcher.mock.calls.find(([url]) => url === '/auth/register');
  expect(new Headers(request?.[1]?.headers).get('X-CSRF-TOKEN')).toBe('fictional-writer-csrf');
});

it('does not pretend Google sign-in works before configuration exists', async () => {
  const fetcher = backend(); open('/login');
  await screen.findByRole('heading', { name: 'Sign in to Days Retold' });
  await waitFor(() => expect(screen.getByLabelText('Username')).toBeEnabled());
  expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeDisabled();
  expect(screen.getByText('Google sign-in is not configured on this installation.')).toBeVisible();
  expect(fetcher.mock.calls.filter(([, init]) => init?.method === 'POST')).toEqual([]);
});

it('shows a safe failed-login message and clears the attempted password', async () => {
  backend({ wrongPassword: true }); open('/login');
  await screen.findByRole('heading', { name: 'Sign in to Days Retold' });
  await waitFor(() => expect(screen.getByLabelText('Username')).toBeEnabled());
  await userEvent.type(screen.getByLabelText('Username', { exact: true }), 'alice');
  await userEvent.type(screen.getByLabelText('Password', { exact: true }), 'A fictional incorrect password');
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('The username or password is incorrect.');
  expect(screen.getByLabelText('Password', { exact: true })).toHaveValue('');
  expect(screen.getByLabelText('Username', { exact: true })).toHaveValue('alice');
});

it('keeps the fictional sample readable without a writer session', async () => {
  backend(); open('/sample');
  expect(await screen.findByRole('heading', { name: 'A Knock in Reply' })).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Sign in to Days Retold' })).not.toBeInTheDocument();
});

it('keeps privacy readable when sign-in is unavailable without opening a personal workspace', async () => {
  const fetcher = vi.fn(async (_input: RequestInfo | URL) => { throw new Error('Fictional sign-in outage'); });
  vi.stubGlobal('fetch', fetcher);
  const { database } = open('/privacy');
  expect(await screen.findByRole('heading', { name: 'Privacy at Days Retold' })).toBeVisible();
  expect(screen.getByRole('link', { name: /^Sign in$/ })).toHaveAttribute('href', '/login');
  await waitFor(() => expect(fetcher).toHaveBeenCalled());
  expect(await database.diaries.count()).toBe(0);
  expect(fetcher.mock.calls.every(call => String(call[0]) === '/auth/session')).toBe(true);
});

it('keeps feedback public during a sign-in outage without opening or attaching a personal diary', async () => {
  const fetcher = vi.fn(async (_input: RequestInfo | URL) => { throw new Error('Fictional sign-in outage'); });
  vi.stubGlobal('fetch', fetcher);
  const { database, repository } = open('/feedback');
  const workspace = vi.spyOn(repository, 'openWorkspace');
  expect(await screen.findByRole('heading', { name: 'Help improve Days Retold.' })).toBeVisible();
  await userEvent.type(screen.getByLabelText('What did you like?'), 'Fictional feedback only.');
  const link = screen.getByRole('link', { name: 'amanrakesh309@gmail.com' });
  expect(new URL(link.getAttribute('href')!).searchParams.get('body')).toContain('Fictional feedback only.');
  await waitFor(() => expect(fetcher).toHaveBeenCalled());
  expect(await database.diaries.count()).toBe(0);
  expect(workspace).not.toHaveBeenCalled();
  expect(fetcher.mock.calls.every(call => String(call[0]) === '/auth/session')).toBe(true);
});

it('opens feedback from sign-in without requiring an account', async () => {
  backend(); const { database } = open('/login');
  await userEvent.click(await screen.findByRole('link', { name: 'Share feedback' }));
  expect(await screen.findByRole('heading', { name: 'Help improve Days Retold.' })).toBeVisible();
  expect(await database.diaries.count()).toBe(0);
});

it('locks an expired session and restores that writer’s unsaved buffer after signing in again', async () => {
  const state = { account: alice as typeof alice | null }; backend({ state });
  const { repository } = open('/today');
  await userEvent.click(await screen.findByRole('button', { name: 'Skip and start writing' }));
  const editor = await screen.findByRole('textbox', { name: 'What stayed with you today?' });
  const failure = vi.spyOn(repository, 'writeDraft').mockRejectedValue(new StorageError('STORAGE_UNAVAILABLE'));
  await userEvent.type(editor, 'Fictional unsaved words by Blue Door.');
  await screen.findByText('This entry hasn’t been saved. Your words are still here. You can retry or copy them.');
  state.account = null; window.dispatchEvent(new Event('focus'));
  await screen.findByRole('heading', { name: 'Sign in to Days Retold' });
  expect(screen.queryByDisplayValue('Fictional unsaved words by Blue Door.')).not.toBeInTheDocument();
  await userEvent.type(screen.getByLabelText('Username', { exact: true }), 'alice');
  await userEvent.type(screen.getByLabelText('Password', { exact: true }), 'A fictional account passphrase!');
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByRole('textbox', { name: 'What stayed with you today?' })).toHaveValue('Fictional unsaved words by Blue Door.');
  failure.mockRestore();
});

it('sign-out waits for drafts and leaves unsaved words visible when storage fails', async () => {
  backend({ state: { account: alice } }); const { repository } = open('/today');
  await userEvent.click(await screen.findByRole('button', { name: 'Skip and start writing' }));
  const editor = await screen.findByRole('textbox', { name: 'What stayed with you today?' });
  const failure = vi.spyOn(repository, 'writeDraft').mockRejectedValue(new StorageError('STORAGE_UNAVAILABLE'));
  await userEvent.type(editor, 'Fictional words that need copying.');
  await userEvent.click(screen.getByRole('button', { name: 'Account' }));
  await userEvent.click(screen.getByRole('button', { name: 'Sign out of account' }));
  expect(await screen.findByText('Some words are not saved. Return to your entry and copy them before signing out.')).toBeVisible();
  expect(editor).toHaveValue('Fictional words that need copying.'); failure.mockRestore();
});

it('offers an explicit ownership choice for an earlier diary without assigning it automatically', async () => {
  backend({ state: { account: alice } });
  const database = new DiaryDatabase(`fictional-legacy-account-ui-${crypto.randomUUID()}`); databases.push(database);
  const repository = new DiaryRepository(database);
  const legacy = await repository.openWorkspace('mock', 'personal');
  await repository.completeSetup(legacy.diaryId, 'A fictional earlier world.');
  const draft = await repository.createDraft(legacy.diaryId, '2026-12-28');
  const original = 'Fictional earlier words beside Blue Door.';
  await repository.saveEntry(legacy.diaryId, draft.entryId, original, 0, 0);
  render(<MemoryRouter initialEntries={['/home']}><App repository={repository} initialProfile="mock"/></MemoryRouter>);
  const move = await screen.findByRole('button', { name: 'Move my earlier diary here' });
  expect(move).toBeDisabled(); expect(screen.queryByText(original)).not.toBeInTheDocument();
  expect((await repository.getDiary(legacy.diaryId))?.ownerId).toBeUndefined();
  await userEvent.click(screen.getByLabelText('This earlier diary belongs to me.'));
  await userEvent.click(move);
  expect(await screen.findByRole('link', { name: /Fictional earlier words beside Blue Door/ })).toBeVisible();
  const owned = await repository.openWorkspace('mock', 'personal', alice.id);
  expect(owned.ownerId).toBe(alice.id); expect(owned.diaryId).not.toBe(legacy.diaryId);
});
