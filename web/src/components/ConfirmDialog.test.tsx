import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';

it('focuses Cancel, traps keyboard focus and restores the opener and original scroll setting', async () => {
  const opener = document.createElement('button'); document.body.append(opener); opener.focus();
  const overflow = document.body.style.overflow; document.body.style.overflow = 'auto';
  const cancel = vi.fn(), confirm = vi.fn();
  const { unmount } = render(<ConfirmDialog title="Delete this entry?" confirmLabel="Delete entry" onCancel={cancel} onConfirm={confirm}><p>Only the selected fictional entry will be removed.</p></ConfirmDialog>);
  try {
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(document.body.style.overflow).toBe('hidden');
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription('Only the selected fictional entry will be removed.');
    await userEvent.tab({ shift: true }); expect(screen.getByRole('button', { name: 'Delete entry' })).toHaveFocus();
    await userEvent.tab(); expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await userEvent.keyboard('{Escape}'); expect(cancel).toHaveBeenCalledOnce(); expect(confirm).not.toHaveBeenCalled();
    unmount(); expect(opener).toHaveFocus(); expect(document.body.style.overflow).toBe('auto');
  } finally { unmount(); opener.remove(); document.body.style.overflow = overflow; }
});

it('prevents dismissal and repeated confirmation while the local operation is pending', async () => {
  const cancel = vi.fn(), confirm = vi.fn();
  render(<ConfirmDialog title="Save changes?" confirmLabel="Save changes" busy onCancel={cancel} onConfirm={confirm}><p>The local save is in progress.</p></ConfirmDialog>);
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  const action = screen.getByRole('button', { name: 'Please wait…' }); expect(action).toBeDisabled();
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
  fireEvent.click(screen.getByRole('dialog').parentElement!); await userEvent.click(action);
  expect(cancel).not.toHaveBeenCalled(); expect(confirm).not.toHaveBeenCalled();
});
