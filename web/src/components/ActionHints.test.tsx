import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { ActionHints } from './ActionHints';
import { actionDescriptions, explicitActionDescriptions } from './action-hints';
import { message } from '../app/InterfaceLanguage';

afterEach(() => vi.restoreAllMocks());
function open(children: React.ReactNode) { return render(<MemoryRouter>{children}<ActionHints/></MemoryRouter>); }

it('explains hover without invoking the action and preserves existing accessible descriptions', async () => {
  const action = vi.fn(); const fetch = vi.spyOn(globalThis, 'fetch');
  open(<><button className="button" data-action-hint="entry-done" aria-describedby="existing" onClick={action}>Done</button><p id="existing">A prior description.</p></>);
  const done = screen.getByRole('button', { name: 'Done' });
  await userEvent.hover(done);
  const tooltip = await screen.findByRole('tooltip');
  expect(tooltip).toHaveTextContent('Return to this saved original in Diary.');
  expect(done.getAttribute('aria-describedby')?.split(' ')).toEqual(['existing', tooltip.id]);
  expect(action).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  expect(done).toHaveAttribute('aria-describedby', 'existing');
  await userEvent.unhover(done); await userEvent.hover(done);
  expect(await screen.findByRole('tooltip')).toBeVisible();
  await userEvent.click(done); expect(action).toHaveBeenCalledOnce();
});
it('supports keyboard focus and removes the explanation on blur or route change', async () => {
  open(<><button className="quiet-button">New entry</button><Link className="text-link" to="/another">View all files</Link><input aria-label="Writing"/></>);
  await userEvent.tab();
  const entry = screen.getByRole('button', { name: 'New entry' });
  expect(entry).toHaveFocus(); expect(await screen.findByRole('tooltip')).toHaveTextContent('Start a blank entry');
  await userEvent.tab();
  expect(await screen.findByRole('tooltip')).toHaveTextContent('Browse your saved diary entries');
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  expect(entry).not.toHaveAttribute('aria-describedby');
  await userEvent.tab(); expect(screen.getByRole('textbox')).toHaveFocus();
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
});
it('keeps the help open while the pointer moves into it and ignores unknown labels and disabled actions', async () => {
  open(<><button className="button">Save entry</button><button disabled className="button">Create story</button><button className="button">A fictional private sentence</button></>);
  const save = screen.getByRole('button', { name: 'Save entry' });
  await userEvent.hover(save); const tooltip = await screen.findByRole('tooltip');
  fireEvent.pointerOut(save, { relatedTarget: tooltip }); fireEvent.pointerOver(tooltip, { relatedTarget: save });
  expect(screen.getByRole('tooltip')).toHaveTextContent('Save these words to Diary');
  fireEvent.pointerDown(save, { pointerType: 'touch' });
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  fireEvent.pointerOver(save, { pointerType: 'touch' });
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  await userEvent.hover(screen.getByRole('button', { name: 'A fictional private sentence' }));
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  await userEvent.hover(screen.getByRole('button', { name: 'Create story' }));
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
});
it('provides Hindi explanations for every catalogued action without translating supplied prose', () => {
  for (const text of [...Object.values(actionDescriptions), ...Object.values(explicitActionDescriptions)]) {
    expect(message(text, 'hi'), text).not.toBe(text);
  }
  expect(message('Blue Door', 'hi')).toBe('Blue Door');
});

it('reopens on a new pointer visit after Escape during the close grace period', async () => {
  open(<button className="quiet-button">Edit</button>);
  const edit = screen.getByRole('button', { name: 'Edit' });
  await userEvent.hover(edit); await screen.findByRole('tooltip');
  fireEvent.pointerOut(edit, { relatedTarget: document.body });
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  fireEvent.pointerOver(edit, { relatedTarget: document.body, pointerType: 'mouse' });
  expect(await screen.findByRole('tooltip')).toHaveTextContent('Revise a local copy.');
});

it('closes after the pointer leaves both the action and the help area', async () => {
  open(<button className="quiet-button">Edit</button>);
  const edit = screen.getByRole('button', { name: 'Edit' });
  await userEvent.hover(edit); await screen.findByRole('tooltip');
  fireEvent.pointerOut(edit, { relatedTarget: document.body });
  fireEvent.pointerOver(document.body, { relatedTarget: edit, pointerType: 'mouse' });
  await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  expect(edit).not.toHaveAttribute('aria-describedby');
});
