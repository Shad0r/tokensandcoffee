// Shared helper for lead/pitch forms. Not a route: it exports no onRequest handler.

function escapeHtml(value = '') {
  return String(value).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
}

function normalizeText(value) {
  return String(value || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export function isLikelyGuestPitchSpam(kind, data) {
  if (kind !== 'guest-pitch') return false;

  const context = normalizeText(data.context);
  const contact = normalizeText(data.contact);
  const company = normalizeText(data.company);
  const role = normalizeText(data.role);
  const blob = [context, contact, company, role].join(' ');

  let score = 0;
  const phraseGroups = [
    ['google maps', 'organic search results'],
    ['technical seo', 'core web vitals'],
    ['backlink profile', 'crawl errors'],
    ['pricing', 'crew availability'],
    ['increase organic traffic', '1st page'],
    ['seo', 'google']
  ];

  for (const group of phraseGroups) {
    if (group.every(phrase => blob.includes(phrase))) score += 2;
  }

  if ((blob.match(/https?:\/\//g) || []).length >= 2) score += 1;
  if (blob.includes('wa.link/') || blob.includes('whatsapp')) score += 1;
  if (blob.includes('website :') || blob.includes('website:')) score += 1;
  if (blob.includes('let us know if we can send pricing')) score += 2;
  if (blob.includes('top 10 local google')) score += 2;

  return score >= 3;
}

async function notifyTelegram(env, kind, data) {
  const token = env.TELEGRAM_BOT_TOKEN;
  const chatId = env.NEIL_TELEGRAM_CHAT_ID || env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return { ok: false, skipped: true };
  const lines = [
    `New TokensAndCoffee.com lead: ${kind}`,
    '',
    ...Object.entries(data)
      .filter(([k, v]) => v && !['company_site'].includes(k))
      .map(([k, v]) => `${k}: ${String(v).slice(0, 800)}`)
  ];
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: lines.join('\n') })
  });
  return { ok: res.ok, status: res.status };
}

async function parseBody(request) {
  const contentType = request.headers.get('content-type') || '';
  const raw = await request.text();
  if (raw.length > 1e6) throw new Error('body too large');
  if (contentType.includes('application/json')) return JSON.parse(raw || '{}');
  return Object.fromEntries(new URLSearchParams(raw || '').entries());
}

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export async function handleLead(context, kind) {
  const { request, env } = context;
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed' });
  try {
    const data = await parseBody(request);
    if (data.company_site) {
      return new Response('<p>Thanks.</p>', { status: 200, headers: { 'content-type': 'text/html' } });
    }
    if (!isLikelyGuestPitchSpam(kind, data)) {
      await notifyTelegram(env, kind, { ...data, submittedAt: new Date().toISOString() });
    }
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Thank you</title><style>body{font-family:Inter,system-ui,sans-serif;background:#070a12;color:#f5f9ff;display:grid;place-items:center;min-height:100vh;margin:0}.card{max-width:560px;padding:28px;border:1px solid rgba(125,231,255,.22);border-radius:24px;background:rgba(255,255,255,.05)}a{color:#38e8ff}</style></head><body><main class="card"><h1>Thanks, ${escapeHtml(data.name || 'there')}</h1><p>Your pitch has been received. Neil can follow up if it looks like a fit.</p><p><a href="/">Back to Tokens & Coffee</a></p></main></body></html>`;
    return new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  } catch (error) {
    return json(500, { error: 'Could not submit form' });
  }
}
