import { createClient } from '@supabase/supabase-js';

const DEFAULT_SITE_URL = 'https://ramaiahcapital.com';

const DEFAULT_CEO = {
  name: 'Mr. Vishwanath Bhat',
  role: 'Chief Executive Officer',
  image: '/assets/ceo.jpeg',
  paragraphs: [
    'Vishwanath Bhat, Visionary financial services leader with over 25 years of experience in building, scaling, and transforming Retail and Inclusive Finance institutions.',
  ],
};

function getSiteUrl(req) {
  const envUrl = process.env.PUBLIC_SITE_URL || process.env.VITE_SITE_URL;
  if (envUrl) return envUrl.replace(/\/+$/, '');
  const host = req?.headers?.['x-forwarded-host'] || req?.headers?.host;
  const proto = req?.headers?.['x-forwarded-proto'] || 'https';
  return host ? `${proto}://${host}` : DEFAULT_SITE_URL;
}

function escHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toAbsolute(siteUrl, url = '') {
  const s = String(url || '').trim();
  if (!s || s.startsWith('data:') || s.startsWith('blob:')) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return `${siteUrl}${s.startsWith('/') ? '' : '/'}${s}`;
}

export default async function handler(req, res) {
  const siteUrl = getSiteUrl(req);
  const rawPath = String(req.query?.path || '/').split('?')[0];
  const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const cleanPath = path === '/' ? '/' : path.replace(/\/+$/, '');

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';

  let byKey = {};
  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const { data } = await supabase
        .from('site_content')
        .select('key,data')
        .in('key', [
          'companyInfo',
          'topManagement',
          'boardOfDirectors',
          'loanProducts',
          'policies',
          'branches',
          'careersPage',
          'faqData',
          'navbar',
          'images',
          'seoMetaTags',
          'aboutPage',
          'hero',
        ]);
      byKey = Object.fromEntries((data || []).map((r) => [r.key, r.data]));
    } catch {
      // Continue with fallback defaults if Supabase request fails
    }
  }

  const company = byKey.companyInfo || {};
  const companyName = company.name || 'Ramaiah Capital Private Limited';
  const seoConfig = byKey.seoMetaTags || {};
  const images = byKey.images || {};
  const rawTopMgmt = byKey.topManagement;
  const topLeaders = Array.isArray(rawTopMgmt)
    ? rawTopMgmt
    : rawTopMgmt && typeof rawTopMgmt === 'object'
    ? [rawTopMgmt]
    : [DEFAULT_CEO];
  const ceo = topLeaders[0] || DEFAULT_CEO;
  const ceoName = ceo.name || DEFAULT_CEO.name;
  const ceoRole = ceo.role || DEFAULT_CEO.role;
  const ceoImage = toAbsolute(siteUrl, ceo.image || images.ceo || '/assets/ceo.jpeg');
  const directors = Array.isArray(byKey.boardOfDirectors) ? byKey.boardOfDirectors : [];
  const products = (Array.isArray(byKey.loanProducts) ? byKey.loanProducts : []).filter((p) => p && p.active !== false);
  const branches = Array.isArray(byKey.branches) ? byKey.branches : [];
  const jobs = (Array.isArray(byKey.careersPage?.jobs) ? byKey.careersPage.jobs : []).filter((j) => j && j.active !== false);
  const faqCategories = Array.isArray(byKey.faqData) ? byKey.faqData : [];
  const navItems = Array.isArray(byKey.navbar?.items) ? byKey.navbar.items : [];

  // Prioritized Sitelinks (Contact Us, About Us, Careers, Branches, Top Management first)
  const prioritizedLinks = [
    { label: 'Contact Us', to: '/contact' },
    { label: 'About Us', to: '/about' },
    { label: 'Careers', to: '/careers' },
    { label: 'Branches', to: '/branches' },
    { label: 'Top Management', to: '/top-management' },
    { label: 'Board of Directors', to: '/board-of-directors' },
    { label: 'Loan Products', to: '/products' },
    { label: 'EMI Calculator', to: '/emi-calculator' },
    { label: 'FAQ', to: '/faq' },
    { label: 'Partner With Us', to: '/partner' },
  ];

  // Append any new admin-added navbar section links
  const seenNav = new Set(prioritizedLinks.map((l) => l.to));
  for (const item of navItems) {
    if (!item || item.visible === false) continue;
    const to = String(item.to || '').trim();
    if (to.startsWith('/section/') && !seenNav.has(to)) {
      seenNav.add(to);
      prioritizedLinks.push({ label: item.label || to, to });
    }
  }

  // Match admin SEO Meta Tags entry for current path
  const matchedSeo = (Array.isArray(seoConfig.entries) ? seoConfig.entries : []).find(
    (e) => String(e?.targetPath || '').trim().toLowerCase() === cleanPath.toLowerCase()
  );

  let title = matchedSeo?.title || `${companyName} | NBFC in Bangalore — Loans & Financial Solutions`;
  let description =
    matchedSeo?.description ||
    company.description ||
    'Ramaiah Capital Private Limited is an RBI-registered NBFC in Ashwath Nagar, Bangalore providing accessible and transparent loan products.';
  let ogImage = toAbsolute(siteUrl, images.hero || '/favicon.png');
  let mainHtml = '';
  const extraSchemas = [];

  if (cleanPath === '/top-management') {
    title = matchedSeo?.title || `Top Management | ${ceoName} (${ceoRole}) | Ramaiah Capital`;
    description = `Meet ${ceoName}, ${ceoRole} and the leadership team of ${companyName} in Bangalore.`;
    ogImage = ceoImage || ogImage;
    mainHtml = `
      <h1>Top Management — ${escHtml(companyName)}</h1>
      ${topLeaders
        .map((leader) => {
          const paras = Array.isArray(leader.paragraphs) ? leader.paragraphs : [];
          return `<article><h2>${escHtml(leader.name || '')} — ${escHtml(leader.role || '')}</h2>${paras
            .map((p) => `<p>${escHtml(p)}</p>`)
            .join('')}</article>`;
        })
        .join('')}
    `;
    extraSchemas.push({
      '@type': 'ItemList',
      name: `Top Management — ${companyName}`,
      itemListElement: topLeaders.map((leader, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        item: {
          '@type': 'Person',
          name: leader.name,
          jobTitle: leader.role,
          description: (Array.isArray(leader.paragraphs) ? leader.paragraphs : []).join(' '),
          image: toAbsolute(siteUrl, leader.image || (idx === 0 ? images.ceo : '')) || undefined,
          worksFor: { '@id': `${siteUrl}/#organization` },
        },
      })),
    });
  } else if (cleanPath === '/board-of-directors') {
    title = matchedSeo?.title || `Board of Directors | ${companyName}`;
    description = `Meet the Board of Directors guiding ${companyName} in Bangalore.`;
    mainHtml = `
      <h1>Board of Directors — ${escHtml(companyName)}</h1>
      ${directors
        .map(
          (d) => `<article><h2>${escHtml(d.name)} — ${escHtml(d.role)}</h2>${(d.paragraphs || [])
            .map((p) => `<p>${escHtml(p)}</p>`)
            .join('')}</article>`
        )
        .join('')}
    `;
  } else if (cleanPath === '/contact') {
    title = matchedSeo?.title || `Contact Us | ${companyName}`;
    description = `Contact ${companyName} at ${company.address || 'Ashwath Nagar, RMV II Stage, Bengaluru'}. Phone: ${company.phone || '080 2351 9708'}, Email: ${company.email || 'info@ramaiahcapital.com'}.`;
    mainHtml = `
      <h1>Contact ${escHtml(companyName)}</h1>
      <p><strong>Address:</strong> ${escHtml(company.address || '')}</p>
      <p><strong>Phone:</strong> ${escHtml(company.phone || '')}</p>
      <p><strong>Email:</strong> ${escHtml(company.email || '')}</p>
      <p><strong>Business Hours:</strong> ${escHtml(company.hours || '')}</p>
    `;
  } else if (cleanPath === '/about') {
    const about = byKey.aboutPage || {};
    title = matchedSeo?.title || `About Us | ${companyName}`;
    description = about.whoWeAre1 || description;
    mainHtml = `
      <h1>About ${escHtml(companyName)}</h1>
      <p>${escHtml(about.whoWeAre1 || company.description || '')}</p>
      ${about.whoWeAre2 ? `<p>${escHtml(about.whoWeAre2)}</p>` : ''}
      ${about.mission ? `<h2>Our Mission</h2><p>${escHtml(about.mission)}</p>` : ''}
      ${about.vision ? `<h2>Our Vision</h2><p>${escHtml(about.vision)}</p>` : ''}
    `;
  } else if (cleanPath === '/branches') {
    title = matchedSeo?.title || `Ramaiah Capital Branches | NBFC Near Me in Bangalore`;
    description = `Find Ramaiah Capital branches in Ashwath Nagar, RMV II Stage, Bangalore and nearby locations.`;
    mainHtml = `
      <h1>Branches — ${escHtml(companyName)}</h1>
      <ul>
        ${branches
          .map(
            (b) => `<li><h2>${escHtml(b.name || 'Branch')}</h2><p>${escHtml(b.address || '')}</p><p>${escHtml(b.phone || '')}</p></li>`
          )
          .join('')}
      </ul>
    `;
  } else if (cleanPath === '/careers' || cleanPath.startsWith('/careers/')) {
    title = matchedSeo?.title || `Careers at ${companyName} | NBFC Jobs in Bangalore`;
    description = byKey.careersPage?.subtitle || `Explore current job openings at ${companyName} in Bangalore.`;
    mainHtml = `
      <h1>Careers at ${escHtml(companyName)}</h1>
      <ul>
        ${jobs
          .map(
            (j) => `<li><h2>${escHtml(j.title || '')}</h2><p>${escHtml(j.location || '')} • ${escHtml(j.type || '')}</p><p>${escHtml(j.description || '')}</p></li>`
          )
          .join('')}
      </ul>
    `;
  } else if (cleanPath === '/products' || cleanPath.startsWith('/products/')) {
    const slug = cleanPath.startsWith('/products/') ? cleanPath.replace('/products/', '') : '';
    const product = slug ? products.find((p) => p.slug === slug) : null;
    if (product) {
      title = matchedSeo?.title || `${product.name} | ${companyName}`;
      description = product.short || product.overview || description;
      ogImage = toAbsolute(siteUrl, product.image) || ogImage;
      mainHtml = `
        <h1>${escHtml(product.name)}</h1>
        <p>${escHtml(product.overview || product.short || '')}</p>
      `;
    } else {
      title = matchedSeo?.title || `Loan Products | ${companyName}`;
      mainHtml = `
        <h1>Loan Products — ${escHtml(companyName)}</h1>
        <ul>
          ${products.map((p) => `<li><a href="${siteUrl}/products/${escHtml(p.slug)}">${escHtml(p.name)}</a>: ${escHtml(p.short || '')}</li>`).join('')}
        </ul>
      `;
    }
  } else if (cleanPath === '/faq') {
    title = matchedSeo?.title || `FAQ | ${companyName}`;
    mainHtml = `
      <h1>Frequently Asked Questions</h1>
      ${faqCategories
        .map(
          (cat) => `<section><h2>${escHtml(cat.category)}</h2>${(cat.items || [])
            .map((item) => `<h3>${escHtml(item.q)}</h3><p>${escHtml(item.a)}</p>`)
            .join('')}</section>`
        )
        .join('')}
    `;
  } else if (cleanPath.startsWith('/section/')) {
    const navMatch = navItems.find((n) => String(n?.to || '').trim() === cleanPath);
    const secTitle = navMatch?.content?.title || navMatch?.label || companyName;
    const secDesc = navMatch?.content?.description || description;
    title = matchedSeo?.title || `${secTitle} | ${companyName}`;
    description = matchedSeo?.description || secDesc;
    ogImage = toAbsolute(siteUrl, navMatch?.content?.image) || ogImage;
    mainHtml = `
      <h1>${escHtml(secTitle)}</h1>
      <p>${escHtml(secDesc)}</p>
      ${navMatch?.content?.body ? `<div>${escHtml(navMatch.content.body)}</div>` : ''}
    `;
  } else {
    const hero = byKey.hero || {};
    mainHtml = `
      <h1>${escHtml(hero.heading || companyName)}</h1>
      <p>${escHtml(hero.subheading || company.description || '')}</p>
      <section>
        <h2>Leadership</h2>
        <p>${escHtml(ceoName)} — ${escHtml(ceoRole)}</p>
      </section>
      <section>
        <h2>Loan Products</h2>
        <ul>
          ${products.map((p) => `<li><a href="${siteUrl}/products/${escHtml(p.slug)}">${escHtml(p.name)}</a> — ${escHtml(p.short || '')}</li>`).join('')}
        </ul>
      </section>
    `;
  }

  const canonicalUrl = `${siteUrl}${cleanPath}`;
  const keywords = [matchedSeo?.keywords, seoConfig.globalKeywords]
    .filter(Boolean)
    .join(', ');

  const graph = [
    {
      '@type': 'FinancialService',
      '@id': `${siteUrl}/#organization`,
      name: companyName,
      url: `${siteUrl}/`,
      logo: toAbsolute(siteUrl, '/favicon.png'),
      image: ogImage,
      description: company.description || description,
      telephone: company.phone || undefined,
      email: company.email || undefined,
      employee: {
        '@type': 'Person',
        name: ceoName,
        jobTitle: ceoRole,
      },
      sameAs: (company.social || []).map((s) => s.href).filter(Boolean),
    },
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      url: `${siteUrl}/`,
      name: 'Ramaiah Capital',
      publisher: { '@id': `${siteUrl}/#organization` },
    },
    {
      '@type': 'ItemList',
      '@id': `${siteUrl}/#sitelinks`,
      name: 'Primary Site Navigation',
      itemListElement: prioritizedLinks.map((link, idx) => ({
        '@type': 'SiteNavigationElement',
        position: idx + 1,
        name: link.label,
        url: `${siteUrl}${link.to}`,
      })),
    },
    ...extraSchemas,
  ];

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escHtml(title)}</title>
    <meta name="description" content="${escHtml(description)}" />
    ${keywords ? `<meta name="keywords" content="${escHtml(keywords)}" />` : ''}
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <link rel="canonical" href="${escHtml(canonicalUrl)}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Ramaiah Capital" />
    <meta property="og:title" content="${escHtml(title)}" />
    <meta property="og:description" content="${escHtml(description)}" />
    <meta property="og:url" content="${escHtml(canonicalUrl)}" />
    <meta property="og:image" content="${escHtml(ogImage)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escHtml(title)}" />
    <meta name="twitter:description" content="${escHtml(description)}" />
    <meta name="twitter:image" content="${escHtml(ogImage)}" />
    <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>
  </head>
  <body>
    <header>
      <nav aria-label="Primary Navigation">
        <ul>
          ${prioritizedLinks.map((l) => `<li><a href="${siteUrl}${escHtml(l.to)}">${escHtml(l.label)}</a></li>`).join('')}
        </ul>
      </nav>
    </header>
    <main>${mainHtml}</main>
    <footer>
      <p>${escHtml(companyName)} — ${escHtml(company.address || '')}</p>
    </footer>
  </body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  res.status(200).send(html);
}
