import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { FeedbackPage } from './FeedbackPage';
import { feedbackAddress, feedbackEmailUrl, feedbackMessage, feedbackSubject } from './feedback-email';

afterEach(() => vi.unstubAllGlobals());

function open() {
  const user = userEvent.setup();
  render(<MemoryRouter initialEntries={['/feedback']}><Routes>
    <Route path="/feedback" element={<FeedbackPage/>}/>
    <Route path="/" element={<h1>Fictional home</h1>}/>
  </Routes></MemoryRouter>);
  return user;
}

it('encodes only explicit feedback as a fixed-recipient email body, including Hindi and header-like text', () => {
  const text = 'अच्छा लगा & bcc=someone@example.test\nSubject: still feedback # ?';
  const message = feedbackMessage({ liked: text, difficult: '  ', ideas: 'A clearer button.' });
  const url = new URL(feedbackEmailUrl(message));
  expect(url.protocol).toBe('mailto:');
  expect(url.pathname).toBe(feedbackAddress);
  expect([...url.searchParams.keys()]).toEqual(['subject', 'body']);
  expect(url.searchParams.get('subject')).toBe(feedbackSubject);
  expect(url.searchParams.get('body')).toBe(message.replace(/\n/gu, '\r\n'));
  expect(message).not.toContain('What didn’t work for me');
});

it('blocks whitespace-only feedback and focuses the first question without opening an email client', async () => {
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  const user = open();
  await user.type(screen.getByLabelText('What did you like?'), '   ');
  await user.click(screen.getByRole('button', { name: 'Open email draft' }));
  expect(screen.getByRole('alert')).toHaveTextContent('at least one question');
  expect(screen.getByLabelText('What did you like?')).toHaveFocus();
  expect(click).not.toHaveBeenCalled();
});

it('opens a draft from one answer while retaining feedback and never claiming it was sent', async () => {
  let opened = '';
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function(this: HTMLAnchorElement) { opened = this.href; });
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
  const user = open();
  await user.type(screen.getByLabelText('What should we improve?'), 'Fictional feedback: make the kite button clearer.');
  await user.click(screen.getByRole('button', { name: 'Open email draft' }));
  expect(new URL(opened).searchParams.get('body')).toContain('Fictional feedback: make the kite button clearer.');
  expect(screen.getByRole('status')).toHaveTextContent('Review and send the draft in your email app.');
  expect(screen.getByLabelText('What should we improve?')).toHaveValue('Fictional feedback: make the kite button clearer.');
  expect(screen.queryByText(/feedback sent|successfully sent/iu)).not.toBeInTheDocument();
  expect(fetcher).not.toHaveBeenCalled();
});

it('copies a complete addressed message without sending any network request', async () => {
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
  const user = open();
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  await user.type(screen.getByLabelText('What did you like?'), 'Fictional feedback: the quiet writing page.');
  await user.click(screen.getByRole('button', { name: 'Copy feedback' }));
  expect(copy).toHaveBeenCalledWith(`To: ${feedbackAddress}\nSubject: ${feedbackSubject}\n\nWhat I liked\nFictional feedback: the quiet writing page.`);
  expect(await screen.findByRole('status')).toHaveTextContent('Feedback copied.');
  expect(screen.getByLabelText('What did you like?')).toHaveValue('Fictional feedback: the quiet writing page.');
  expect(fetcher).not.toHaveBeenCalled();
});

it('offers selectable prepared text on clipboard failure and preserves every entered answer', async () => {
  const user = open();
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('Fictional denied clipboard'));
  await user.type(screen.getByLabelText('What didn’t work for you?'), 'Fictional feedback: a small label.');
  await user.click(screen.getByRole('button', { name: 'Copy feedback' }));
  const prepared = await screen.findByLabelText('Prepared email text');
  expect((prepared as HTMLTextAreaElement).value).toContain('Fictional feedback: a small label.');
  await waitFor(() => expect(prepared).toHaveFocus());
  expect(screen.getByRole('status')).toHaveTextContent('Automatic copying is unavailable.');
  expect(screen.getByLabelText('What didn’t work for you?')).toHaveValue('Fictional feedback: a small label.');
});

it('lets a writer cancel leaving feedback that has not been copied or handed to an email app', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  const user = open();
  await user.type(screen.getByLabelText('What did you like?'), 'Fictional feedback not copied yet.');
  await user.click(screen.getByRole('link', { name: 'Back to the app' }));
  expect(confirm).toHaveBeenCalledOnce();
  expect(screen.getByLabelText('What did you like?')).toHaveValue('Fictional feedback not copied yet.');
  confirm.mockReturnValue(true);
  await user.click(screen.getByRole('link', { name: 'Back to the app' }));
  expect(await screen.findByRole('heading', { name: 'Fictional home' })).toBeVisible();
});
