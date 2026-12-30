export const feedbackAddress = 'amanrakesh309@gmail.com';
export const feedbackSubject = 'Days Retold feedback';

export interface FeedbackFields {
  liked: string;
  difficult: string;
  ideas: string;
}

/** Include only explicitly entered feedback, never workspace or account data. */
export function feedbackMessage(fields: FeedbackFields) {
  return [
    ['What I liked', fields.liked],
    ['What didn’t work for me', fields.difficult],
    ['What I’d improve', fields.ideas],
  ].filter(([, value]) => value.trim()).map(([label, value]) => `${label}\n${value.trim()}`).join('\n\n');
}

export function feedbackEmailUrl(message: string) {
  return `mailto:${feedbackAddress}?subject=${encodeURIComponent(feedbackSubject)}&body=${encodeURIComponent(message.replace(/\r?\n/gu, '\r\n'))}`;
}

export function feedbackCopy(message: string) {
  return `To: ${feedbackAddress}\nSubject: ${feedbackSubject}\n\n${message}`;
}
