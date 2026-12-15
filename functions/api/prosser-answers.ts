/**
 * Prosser project room form handler (statecraft.systems/prosser).
 *
 *   POST /api/prosser-answers  -> stores the submission, returns { ok, submissionId, answerCount }
 *
 * Submissions are stored in KV with keys:
 *   - prosser:submission:<uuid>  -> full record (expires after 365 days)
 *   - prosser:latest:<reviewer-id> -> pointer to most recent submission for this reviewer
 *   - prosser:index -> JSON array of all submission IDs (append-only log)
 *
 * On each new (non-duplicate) submission, an email notification is sent to contact@statecraft.systems.
 *
 * To read all answers: wrangler kv:key list --namespace-id <INTAKE_FORMS> --prefix "prosser:submission:"
 * then wrangler kv:key get --namespace-id <INTAKE_FORMS> "prosser:submission:<uuid>"
 */
import { NotifyEnv, sendSubmissionNotification } from '../lib/notify';

interface IntakeEnv extends NotifyEnv {
  INTAKE_FORMS?: KVNamespace;
}

const ALLOWED_ORIGINS = [
  /^https:\/\/statecraft\.systems$/,
  /^https:\/\/www\.statecraft\.systems$/,
  /^https:\/\/[a-z0-9-]+\.statecraft-systems\.pages\.dev$/,
  /^http:\/\/localhost(:\d+)?$/,
];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BYTES = 100_000;
const TTL_SECONDS = 365 * 24 * 3600;

function cors(origin: string | undefined): Record<string, string> {
  const ok = origin && ALLOWED_ORIGINS.some((r) => r.test(origin));
  return {
    'Access-Control-Allow-Origin': ok ? origin! : 'https://statecraft.systems',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

const json = (data: unknown, status: number, origin?: string) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...cors(origin), 'Content-Type': 'application/json; charset=utf-8' },
  });

function str(v: unknown, min: number, max: number): string | null {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return s.length >= min && s.length <= max ? s : null;
}

export const onRequestOptions: PagesFunction<IntakeEnv> = async (ctx) => {
  return new Response(null, { status: 204, headers: cors(ctx.request.headers.get('Origin') || undefined) });
};

export const onRequestPost: PagesFunction<IntakeEnv> = async (ctx) => {
  const origin = ctx.request.headers.get('Origin') || undefined;
  if (!origin || !ALLOWED_ORIGINS.some((r) => r.test(origin))) {
    return json({ error: 'Origin not allowed' }, 403, origin);
  }
  if (!ctx.env.INTAKE_FORMS) {
    return json({ error: 'Storage not configured' }, 503, origin);
  }

  const raw = await ctx.request.text();
  if (raw.length > MAX_BYTES) return json({ error: 'Too large' }, 413, origin);

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: 'Invalid JSON' }, 400, origin);
  }

  const submissionId =
    typeof body?.submission_id === 'string' && UUID_RE.test(body.submission_id)
      ? body.submission_id.toLowerCase()
      : null;
  const name = str(body?.reviewer?.name, 1, 100);
  if (!submissionId) return json({ error: 'submission_id must be a UUID' }, 400, origin);
  if (!name) return json({ error: 'reviewer.name is required' }, 400, origin);

  const answersRaw = body.answers;
  if (!Array.isArray(answersRaw) || answersRaw.length < 1 || answersRaw.length > 50) {
    return json({ error: 'answers must have 1 to 50 items' }, 400, origin);
  }

  const answers: { id: string; title: string; answer: string }[] = [];
  for (const a of answersRaw) {
    const id = str(a?.id, 1, 80);
    const title = str(a?.title, 1, 200);
    const answer = str(a?.answer, 1, 8000);
    if (!id || !title || !answer) return json({ error: 'each answer needs id, title and answer' }, 400, origin);
    answers.push({ id, title, answer });
  }

  const existing = await ctx.env.INTAKE_FORMS.get(`prosser:submission:${submissionId}`);
  if (existing) {
    return json({ ok: true, submissionId, answerCount: answers.length, duplicate: true }, 200, origin);
  }

  const reviewerId = str(body?.reviewer?.id, 1, 100) || name;
  const record = {
    submission_id: submissionId,
    received_at: new Date().toISOString(),
    reviewer: { name, id: reviewerId },
    page: str(body?.page, 1, 500),
    origin,
    ip: ctx.request.headers.get('CF-Connecting-IP') || 'unknown',
    user_agent: ctx.request.headers.get('User-Agent') || null,
    answers,
  };

  try {
    await ctx.env.INTAKE_FORMS.put(`prosser:submission:${submissionId}`, JSON.stringify(record), {
      expirationTtl: TTL_SECONDS,
    });
    await ctx.env.INTAKE_FORMS.put(`prosser:latest:${reviewerId}`, submissionId, { expirationTtl: TTL_SECONDS });

    const indexRaw = await ctx.env.INTAKE_FORMS.get('prosser:index');
    const index: string[] = indexRaw ? JSON.parse(indexRaw) : [];
    if (!index.includes(submissionId)) {
      index.push(submissionId);
      await ctx.env.INTAKE_FORMS.put('prosser:index', JSON.stringify(index));
    }
  } catch (err) {
    console.error('[prosser-answers] write failed', err);
    return json({ error: 'Could not save, please try again' }, 500, origin);
  }

  // Email runs after the response. A send failure is logged and never fails the save.
  const isTest = name.startsWith('ZO-TEST');
  ctx.waitUntil(
    sendSubmissionNotification(ctx.env, 'Prosser', record, isTest).catch((err) => {
      console.error('[prosser-answers] notification failed', err);
    }),
  );

  return json({ ok: true, submissionId, answerCount: answers.length }, 201, origin);
};
