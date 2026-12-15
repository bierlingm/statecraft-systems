/**
 * Email notification for form submissions.
 *
 * Uses Cloudflare Email Sending REST API to send to verified destination addresses.
 * Sending to verified destinations is free on all plans, including Workers Free.
 *
 * Required environment variables:
 *   CF_EMAIL_TOKEN  - Cloudflare API token with Email Sending: Send permission
 *   CF_ACCOUNT_ID   - Cloudflare account ID
 */

export interface NotifyEnv {
  CF_EMAIL_TOKEN?: string;
  CF_ACCOUNT_ID?: string;
}

export interface Answer {
  id: string;
  title: string;
  answer: string;
}

export interface SubmissionRecord {
  submission_id: string;
  received_at: string;
  reviewer: { name: string; id?: string };
  page?: string;
  progress?: { answered: number; total: number; notes: number };
  picks?: Record<string, string>;
  fields?: Record<string, string>;
  answers: Answer[];
}

const NOTIFY_TO = 'contact@statecraft.systems';
const NOTIFY_FROM = 'Statecraft Forms <forms@notifications.statecraft.systems>';

function formatAnswers(answers: Answer[]): string {
  return answers.map((a) => `${a.title}\n${a.answer}`).join('\n\n');
}

function formatPicks(picks: Record<string, string> | undefined): string {
  if (!picks || !Object.keys(picks).length) return '';
  return Object.entries(picks)
    .map(([k, v]) => `  ${k}: ${v}`)
    .join('\n');
}

function formatFields(fields: Record<string, string> | undefined): string {
  if (!fields || !Object.keys(fields).length) return '';
  return Object.entries(fields)
    .map(([k, v]) => `  ${k}: ${v}`)
    .join('\n');
}

export async function sendSubmissionNotification(
  env: NotifyEnv,
  form: 'Prosser' | 'PNW',
  record: SubmissionRecord,
  isTest = false
): Promise<void> {
  if (!env.CF_EMAIL_TOKEN || !env.CF_ACCOUNT_ID) {
    console.log('[notify] Email not configured, skipping notification');
    return;
  }

  const testPrefix = isTest ? '[TEST] ' : '';
  const subject = `${testPrefix}${form} Form Submission from ${record.reviewer.name}`;

  let textBody = `New ${form} form submission received.\n\n`;
  textBody += `Form: ${form}\n`;
  textBody += `Reviewer: ${record.reviewer.name}`;
  if (record.reviewer.id) textBody += ` (${record.reviewer.id})`;
  textBody += '\n';
  textBody += `Submission ID: ${record.submission_id}\n`;
  textBody += `Timestamp: ${record.received_at}\n`;
  if (record.page) textBody += `Page: ${record.page}\n`;

  if (record.progress) {
    textBody += `\nProgress: ${record.progress.answered} of ${record.progress.total} answered`;
    if (record.progress.notes) textBody += `, ${record.progress.notes} notes`;
    textBody += '\n';
  }

  if (record.picks && Object.keys(record.picks).length) {
    textBody += '\n--- Picks ---\n';
    textBody += formatPicks(record.picks);
    textBody += '\n';
  }

  if (record.fields && Object.keys(record.fields).length) {
    textBody += '\n--- Fields ---\n';
    textBody += formatFields(record.fields);
    textBody += '\n';
  }

  textBody += '\n--- Answers ---\n\n';
  textBody += formatAnswers(record.answers);

  const body = {
    from: NOTIFY_FROM,
    to: NOTIFY_TO,
    subject,
    text: textBody,
  };

  try {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/email/sending/send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.CF_EMAIL_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      const errText = (await r.text()).slice(0, 500);
      console.error(`[notify] Email send failed: ${r.status} ${errText}`);
    } else {
      console.log(`[notify] Email sent for ${form} submission ${record.submission_id}`);
    }
  } catch (err) {
    console.error('[notify] Email send error:', err);
  }
}
