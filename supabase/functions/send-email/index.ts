// Supabase Edge Function: send-email
// Securely sends emails via Google Gmail API using server-side OAuth2 secrets.
//
// Deploy & configure secrets with:
//   supabase secrets set GOOGLE_CLIENT_ID="275557162783-58ac5hl8dvihvst38n7vph88s4b12j50.apps.googleusercontent.com"
//   supabase secrets set GOOGLE_CLIENT_SECRET="YOUR_CLIENT_SECRET"
//   supabase secrets set GOOGLE_REFRESH_TOKEN="YOUR_OAUTH_REFRESH_TOKEN"
//   supabase functions deploy send-email --no-verify-jwt

const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') || '';
  const allowOrigin =
    ALLOWED_ORIGINS.length > 0
      ? (ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0])
      : (origin || '*');
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Vary': 'Origin',
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeHeaderValue(value = ''): string {
  return String(value).replace(/[\r\n\0]+/g, ' ').trim();
}

function encodeMimeSubject(subject = ''): string {
  const bytes = new TextEncoder().encode(subject);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `=?UTF-8?B?${btoa(binary)}?=`;
}

function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function getGoogleAccessToken(): Promise<string> {
  const clientId = Deno.env.get('GOOGLE_CLIENT_ID');
  const clientSecret = Deno.env.get('GOOGLE_CLIENT_SECRET');
  const refreshToken = Deno.env.get('GOOGLE_REFRESH_TOKEN');

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Missing GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, or GOOGLE_REFRESH_TOKEN secret.');
  }

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Failed to refresh Google token: ${err}`);
  }

  const data = await res.json();
  if (!data.access_token) {
    throw new Error('Google OAuth response did not include access_token.');
  }
  return data.access_token;
}

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const from = sanitizeHeaderValue(body.from);
    const fromName = sanitizeHeaderValue(body.fromName).replace(/"/g, "'").slice(0, 120);
    const to = sanitizeHeaderValue(body.to);
    const replyTo = sanitizeHeaderValue(body.replyTo);
    const subject = sanitizeHeaderValue(body.subject);
    const { text, html } = body;

    const toList = to.split(',').map((addr) => addr.trim()).filter(Boolean);
    const allRecipientsValid = toList.length > 0 && toList.length <= 20 && toList.every((addr) => EMAIL_RE.test(addr));

    if (!EMAIL_RE.test(from) || !allRecipientsValid || !subject || subject.length > 300) {
      return new Response(
        JSON.stringify({ error: 'Invalid email parameters.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }
    if (replyTo && !EMAIL_RE.test(replyTo)) {
      return new Response(
        JSON.stringify({ error: 'Invalid reply-to email address.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const rawBody = String(html || text || '');
    if (rawBody.length > 200_000) {
      return new Response(
        JSON.stringify({ error: 'Email content exceeds maximum allowed size.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const accessToken = await getGoogleAccessToken();
    const content = rawBody.replace(/\r?\n/g, '\r\n');
    const contentType = html
      ? 'Content-Type: text/html; charset=utf-8'
      : 'Content-Type: text/plain; charset=utf-8';

    const lines = [
      `From: ${fromName ? `"${fromName}" <${from}>` : from}`,
      `To: ${toList.join(', ')}`,
      replyTo ? `Reply-To: ${replyTo}` : null,
      `Subject: ${encodeMimeSubject(subject)}`,
      'MIME-Version: 1.0',
      contentType,
      '',
      content,
    ].filter((line): line is string => line !== null);

    const raw = encodeBase64Url(lines.join('\r\n'));

    const gmailRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    });

    if (!gmailRes.ok) {
      const errText = await gmailRes.text();
      console.error(`Gmail API error ${gmailRes.status}:`, errText);
      return new Response(
        JSON.stringify({ error: 'Email delivery failed. Please try again later.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const result = await gmailRes.json();
    return new Response(
      JSON.stringify({ ok: true, id: result.id }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    console.error('send-email error:', error);
    return new Response(
      JSON.stringify({ error: 'Unable to process email request.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
