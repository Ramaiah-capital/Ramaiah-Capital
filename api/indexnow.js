const INDEXNOW_KEY = 'rcplindexnow2026ramaiahcapital';
const DEFAULT_SITE_URL = 'https://ramaiahcapital.com';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const hostUrl = (process.env.PUBLIC_SITE_URL || process.env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
  const host = new URL(hostUrl).hostname;

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const rawPaths = Array.isArray(body.paths) && body.paths.length > 0
    ? body.paths.slice(0, 100)
    : ['/', '/contact', '/about', '/careers', '/branches', '/top-management', '/board-of-directors', '/products'];

  const urlList = rawPaths
    .map((p) => String(p || '/').trim())
    .filter((p) => p.startsWith('/') && !p.startsWith('//'))
    .map((p) => `${hostUrl}${p}`);

  try {
    const response = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host,
        key: INDEXNOW_KEY,
        keyLocation: `${hostUrl}/rcpl-indexnow-key.txt`,
        urlList,
      }),
    });

    return res.status(200).json({
      ok: response.ok,
      status: response.status,
      submitted: urlList.length,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'IndexNow request failed',
    });
  }
}
