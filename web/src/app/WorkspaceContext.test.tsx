import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Link } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { DiaryRepository } from '../storage';
import { WorkspaceProvider, useWorkspace } from './WorkspaceContext';

it('keeps personal words out of the sample when storage is denied', async () => {
  const repository = new DiaryRepository();
  vi.spyOn(repository, 'openWorkspace').mockRejectedValue(new DOMException('Denied', 'SecurityError'));
  function Page() {
    const { volatileText, setVolatileText } = useWorkspace();
    return <><label>Unsaved words<input value={volatileText} onChange={event => setVolatileText(event.target.value)}/></label><Link to="/today?workspace=sample">Sample workspace</Link><Link to="/today">Personal workspace</Link></>;
  }
  render(<MemoryRouter initialEntries={['/today']}><WorkspaceProvider repository={repository} initialProfile="mock"><Page/></WorkspaceProvider></MemoryRouter>);
  await userEvent.type(screen.getByRole('textbox', { name: 'Unsaved words' }), 'PRIVATE_FICTIONAL_MARKER');
  await userEvent.click(screen.getByRole('link', { name: 'Sample workspace' }));
  expect(screen.getByRole('textbox', { name: 'Unsaved words' })).toHaveValue('');
  await userEvent.type(screen.getByRole('textbox', { name: 'Unsaved words' }), 'SAMPLE_FICTIONAL_MARKER');
  await userEvent.click(screen.getByRole('link', { name: 'Personal workspace' }));
  expect(screen.getByRole('textbox', { name: 'Unsaved words' })).toHaveValue('PRIVATE_FICTIONAL_MARKER');
});
