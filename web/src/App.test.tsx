import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';

function openApp(path = '/') {
  return render(<MemoryRouter initialEntries={[path]}><App/></MemoryRouter>);
}

describe('the P0 diary shell', () => {
  it('opens the labelled fictional sample without any request or storage write', async () => {
    const request = vi.spyOn(globalThis, 'fetch');
    const storage = vi.spyOn(Storage.prototype, 'setItem');
    openApp();
    await userEvent.click(screen.getByRole('link', { name: /Try a sample/ }));
    expect(screen.getByRole('heading', { name: 'A Knock in Reply' })).toBeVisible();
    expect(screen.getByText('Fictional sample')).toBeVisible();
    expect(screen.getByText(/No audio has been generated/)).toBeVisible();
    expect(request).not.toHaveBeenCalled();
    expect(storage).not.toHaveBeenCalled();
  });

  it('keeps the fictional original separate and returns to its originating destination', async () => {
    openApp('/diary');
    await userEvent.click(screen.getByRole('link', { name: /Read a fictional diary/ }));
    await userEvent.click(screen.getByText('The moment behind the story'));
    expect(screen.getByText('“I finally let someone hear the story I wrote.”')).toBeVisible();
    await userEvent.click(screen.getByRole('link', { name: 'Back to diary' }));
    expect(screen.getByRole('heading', { name: /Your days/ })).toBeVisible();
    expect(screen.getByRole('link', { name: /Read a fictional diary/ })).toHaveFocus();
  });

  it('provides the three destinations with the active page identified', async () => {
    openApp('/today');
    const nav = screen.getByRole('navigation', { name: 'Your diary' });
    expect(nav).toBeVisible();
    expect(screen.getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByRole('link', { name: 'My Book' }));
    expect(screen.getByRole('heading', { name: /Your first chapter/ })).toBeVisible();
    expect(screen.getByRole('link', { name: 'My Book' })).toHaveAttribute('aria-current', 'page');
  });

  it('renders a direct sample route without inventing playback or acceptance actions', () => {
    openApp('/sample');
    expect(screen.getByRole('heading', { name: 'A Knock in Reply' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Listen|Add to my book|Save/ })).not.toBeInTheDocument();
    expect(screen.getByText(/adds nothing to your book/)).toBeVisible();
  });
});
