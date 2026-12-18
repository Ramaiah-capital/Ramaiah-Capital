// Supabase Edge Function: sitemap
// Generates a live XML sitemap (with image tags) from admin-published site_content
// in Supabase so newly added products, gallery images, policies, careers, branches,
// and dynamic navbar sections are immediately discoverable by search engines.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SITE_URL = (Deno.env.get('PUBLIC_SITE_URL') || 'https://ramaiahcapital.com').replace(/\/+$/, '');

function escXml(str = ''): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toAbsolute(url = ''): string {
  const s = String(url || '').trim();
  if (!s || s.startsWith('data:') || s.startsWith('blob:')) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return `${SITE_URL}${s.startsWith('/') ? '' : '/'}${s}`;
}

function buildUrlNode(loc: string, priority = '0.7', images: Array<{ url: string; title?: string }> = []): string {
  const imgXml = images
    .map((img) => {
      const abs = toAbsolute(img.url);
      if (!abs) return '';
      return `<image:image><image:loc>${escXml(abs)}</image:loc>${img.title ? `<image:title>${escXml(img.title)}</image:title>` : ''}</image:image>`;
    })
    .filter(Boolean)
    .join('');

  return `<url><loc>${escXml(loc)}</loc><changefreq>weekly</changefreq><priority>${priority}</priority>${imgXml}</url>`;
}

Deno.serve(async () => {
  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY') || '';

  const nodes: string[] = [
    buildUrlNode(`${SITE_URL}/`, '1.0'),
    buildUrlNode(`${SITE_URL}/contact`, '0.95'),
    buildUrlNode(`${SITE_URL}/about`, '0.95'),
    buildUrlNode(`${SITE_URL}/careers`, '0.95'),
    buildUrlNode(`${SITE_URL}/branches`, '0.95'),
    buildUrlNode(`${SITE_URL}/top-management`, '0.95'),
    buildUrlNode(`${SITE_URL}/board-of-directors`, '0.90'),
    buildUrlNode(`${SITE_URL}/products`, '0.90'),
    buildUrlNode(`${SITE_URL}/emi-calculator`, '0.85'),
    buildUrlNode(`${SITE_URL}/faq`, '0.85'),
    buildUrlNode(`${SITE_URL}/partner`, '0.85'),
    buildUrlNode(`${SITE_URL}/policies`, '0.80'),
    buildUrlNode(`${SITE_URL}/downloads`, '0.80'),
    buildUrlNode(`${SITE_URL}/gallery`, '0.80'),
  ];

  if (supabaseUrl && supabaseKey) {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data } = await supabase
      .from('site_content')
      .select('key,data')
      .in('key', ['loanProducts', 'policies', 'careersPage', 'navbar', 'branches', 'images']);

    const byKey = Object.fromEntries((data || []).map((row) => [row.key, row.data]));

    const siteImages = byKey.images || {};
    const homeImages = [
      ...(siteImages.hero ? [{ url: siteImages.hero, title: 'Ramaiah Capital Hero' }] : []),
      ...(siteImages.ceo ? [{ url: siteImages.ceo, title: 'Ramaiah Capital Leadership' }] : []),
    ];
    if (homeImages.length) {
      nodes[0] = buildUrlNode(`${SITE_URL}/`, '1.0', homeImages);
    }

    const galleryImgs = Array.isArray(siteImages.gallery)
      ? siteImages.gallery.map((url: string, idx: number) => ({ url, title: `Ramaiah Capital Gallery ${idx + 1}` }))
      : [];
    if (galleryImgs.length) {
      const gIdx = nodes.findIndex((n) => n.includes('/gallery<'));
      if (gIdx !== -1) nodes[gIdx] = buildUrlNode(`${SITE_URL}/gallery`, '0.80', galleryImgs);
    }

    const branches = Array.isArray(byKey.branches) ? byKey.branches : [];
    const branchImgs = branches
      .filter((b) => b?.image)
      .map((b) => ({ url: b.image, title: b.name || 'Ramaiah Capital Branch' }));
    if (branchImgs.length) {
      const bIdx = nodes.findIndex((n) => n.includes('/branches<'));
      if (bIdx !== -1) nodes[bIdx] = buildUrlNode(`${SITE_URL}/branches`, '0.95', branchImgs);
    }

    const products = Array.isArray(byKey.loanProducts) ? byKey.loanProducts : [];
    for (const p of products) {
      if (!p || p.active === false || !p.slug) continue;
      const imgs = [
        ...(p.image ? [{ url: p.image, title: p.name }] : []),
        ...(Array.isArray(p.gallery) ? p.gallery.map((g: string) => ({ url: g, title: p.name })) : []),
      ];
      nodes.push(buildUrlNode(`${SITE_URL}/products/${p.slug}`, '0.88', imgs));
    }

    const policies = Array.isArray(byKey.policies) ? byKey.policies : [];
    for (const pol of policies) {
      if (!pol?.slug) continue;
      nodes.push(buildUrlNode(`${SITE_URL}/policies/${pol.slug}`, '0.75'));
    }

    const jobs = Array.isArray(byKey.careersPage?.jobs) ? byKey.careersPage.jobs : [];
    for (const job of jobs) {
      if (!job || job.active === false || !job.id) continue;
      nodes.push(buildUrlNode(`${SITE_URL}/careers/${job.id}`, '0.80'));
    }

    const navItems = Array.isArray(byKey.navbar?.items) ? byKey.navbar.items : [];
    for (const item of navItems) {
      if (!item || item.visible === false || !String(item.to || '').startsWith('/section/')) continue;
      const secImg = item.content?.image ? [{ url: item.content.image, title: item.label }] : [];
      nodes.push(buildUrlNode(`${SITE_URL}${item.to}`, '0.85', secImg));
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${nodes.join('\n')}\n</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
});
