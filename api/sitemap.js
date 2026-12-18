import { createClient } from '@supabase/supabase-js';

const DEFAULT_SITE_URL = 'https://ramaiahcapital.com';

function getSiteUrl(req) {
  const envUrl = process.env.PUBLIC_SITE_URL || process.env.VITE_SITE_URL;
  if (envUrl) return envUrl.replace(/\/+$/, '');
  const host = req?.headers?.['x-forwarded-host'] || req?.headers?.host;
  const proto = req?.headers?.['x-forwarded-proto'] || 'https';
  return host ? `${proto}://${host}` : DEFAULT_SITE_URL;
}

function escXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toAbsolute(siteUrl, url = '') {
  const s = String(url || '').trim();
  if (!s || s.startsWith('data:') || s.startsWith('blob:')) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return `${siteUrl}${s.startsWith('/') ? '' : '/'}${s}`;
}

function buildUrlNode(siteUrl, path, priority = '0.7', changefreq = 'weekly', lastmod = '', images = []) {
  const loc = `${siteUrl}${path.startsWith('/') ? path : `/${path}`}`;
  const imgXml = images
    .map((img) => {
      const abs = toAbsolute(siteUrl, img.url);
      if (!abs) return '';
      return `<image:image><image:loc>${escXml(abs)}</image:loc>${img.title ? `<image:title>${escXml(img.title)}</image:title>` : ''}</image:image>`;
    })
    .filter(Boolean)
    .join('');
  const lastmodXml = lastmod ? `<lastmod>${escXml(new Date(lastmod).toISOString())}</lastmod>` : '';
  return `<url><loc>${escXml(loc)}</loc>${lastmodXml}<changefreq>${changefreq}</changefreq><priority>${priority}</priority>${imgXml}</url>`;
}

export default async function handler(req, res) {
  const siteUrl = getSiteUrl(req);
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';

  let byKey = {};
  let updatedAtByKey = {};

  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const { data } = await supabase
        .from('site_content')
        .select('key,data,updated_at')
        .in('key', [
          'loanProducts',
          'policies',
          'careersPage',
          'navbar',
          'branches',
          'images',
          'topManagement',
          'boardOfDirectors',
          'companyInfo',
        ]);
      for (const row of data || []) {
        byKey[row.key] = row.data;
        if (row.updated_at) updatedAtByKey[row.key] = row.updated_at;
      }
    } catch {
      // Fall back to static routes if Supabase is temporarily unreachable
    }
  }

  const siteImages = byKey.images || {};
  const homeImages = [
    ...(siteImages.hero ? [{ url: siteImages.hero, title: 'Ramaiah Capital Hero' }] : []),
    ...(siteImages.ceo ? [{ url: siteImages.ceo, title: byKey.topManagement?.name || 'Ramaiah Capital CEO' }] : []),
  ];
  const galleryImgs = Array.isArray(siteImages.gallery)
    ? siteImages.gallery.map((url, idx) => ({ url, title: `Ramaiah Capital Gallery ${idx + 1}` }))
    : [];
  const branches = Array.isArray(byKey.branches) ? byKey.branches : [];
  const branchImgs = branches
    .filter((b) => b?.image)
    .map((b) => ({ url: b.image, title: b.name || 'Ramaiah Capital Branch' }));

  // Prioritized Sitelinks first: Contact Us, About Us, Careers, Branches, Top Management
  const nodes = [
    buildUrlNode(siteUrl, '/', '1.0', 'daily', updatedAtByKey.companyInfo, homeImages),
    buildUrlNode(siteUrl, '/contact', '0.95', 'weekly', updatedAtByKey.companyInfo),
    buildUrlNode(siteUrl, '/about', '0.95', 'weekly', updatedAtByKey.companyInfo),
    buildUrlNode(siteUrl, '/careers', '0.95', 'weekly', updatedAtByKey.careersPage),
    buildUrlNode(siteUrl, '/branches', '0.95', 'weekly', updatedAtByKey.branches, branchImgs),
    buildUrlNode(siteUrl, '/top-management', '0.95', 'weekly', updatedAtByKey.topManagement, siteImages.ceo ? [{ url: siteImages.ceo, title: byKey.topManagement?.name || 'Chief Executive Officer' }] : []),
    buildUrlNode(siteUrl, '/board-of-directors', '0.90', 'monthly', updatedAtByKey.boardOfDirectors),
    buildUrlNode(siteUrl, '/products', '0.90', 'weekly', updatedAtByKey.loanProducts),
    buildUrlNode(siteUrl, '/emi-calculator', '0.85', 'monthly'),
    buildUrlNode(siteUrl, '/faq', '0.85', 'weekly'),
    buildUrlNode(siteUrl, '/partner', '0.85', 'monthly'),
    buildUrlNode(siteUrl, '/downloads', '0.80', 'weekly'),
    buildUrlNode(siteUrl, '/policies', '0.80', 'monthly', updatedAtByKey.policies),
    buildUrlNode(siteUrl, '/gallery', '0.80', 'weekly', updatedAtByKey.images, galleryImgs),
    buildUrlNode(siteUrl, '/guiding-light', '0.75', 'monthly'),
  ];

  // Dynamic products
  const products = Array.isArray(byKey.loanProducts) ? byKey.loanProducts : [];
  for (const p of products) {
    if (!p || p.active === false || !p.slug) continue;
    const imgs = [
      ...(p.image ? [{ url: p.image, title: p.name }] : []),
      ...(Array.isArray(p.gallery) ? p.gallery.map((g) => ({ url: g, title: p.name })) : []),
    ];
    nodes.push(buildUrlNode(siteUrl, `/products/${p.slug}`, '0.88', 'weekly', updatedAtByKey.loanProducts, imgs));
  }

  // Dynamic policies
  const policies = Array.isArray(byKey.policies) ? byKey.policies : [];
  for (const pol of policies) {
    if (!pol?.slug) continue;
    nodes.push(buildUrlNode(siteUrl, `/policies/${pol.slug}`, '0.75', 'monthly', updatedAtByKey.policies));
  }

  // Dynamic job openings
  const jobs = Array.isArray(byKey.careersPage?.jobs) ? byKey.careersPage.jobs : [];
  for (const job of jobs) {
    if (!job || job.active === false || !job.id) continue;
    nodes.push(buildUrlNode(siteUrl, `/careers/${encodeURIComponent(job.id)}`, '0.80', 'weekly', updatedAtByKey.careersPage));
  }

  // Dynamic admin-created navbar sections (/section/:slug)
  const navItems = Array.isArray(byKey.navbar?.items) ? byKey.navbar.items : [];
  const seenPaths = new Set(['/', '/contact', '/about', '/careers', '/branches', '/top-management', '/board-of-directors', '/products', '/emi-calculator', '/faq', '/partner', '/downloads', '/policies', '/gallery', '/guiding-light']);
  const walkNav = (items) => {
    for (const item of items) {
      if (!item || item.visible === false) continue;
      const to = String(item.to || '').trim();
      if (to.startsWith('/') && !seenPaths.has(to)) {
        seenPaths.add(to);
        const secImg = item.content?.image ? [{ url: item.content.image, title: item.label }] : [];
        nodes.push(buildUrlNode(siteUrl, to, '0.85', 'weekly', updatedAtByKey.navbar, secImg));
      }
      if (Array.isArray(item.children)) walkNav(item.children);
    }
  };
  walkNav(navItems);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${nodes.join('\n')}
</urlset>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  res.status(200).send(xml);
}
