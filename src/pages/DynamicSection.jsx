import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExternalLink, FileText } from 'lucide-react';
import { getNavbar } from '../services/contentService';
import { getPdfUrl } from '../services/pdfStorage';
import useSeo from '../hooks/useSeo';

const findSection = (slug) => {
  const items = getNavbar().items || [];
  return items.find((item) =>
    item.to === `/section/${slug}` || item.slug === slug
  );
};

export default function DynamicSection() {
  const { slug } = useParams();
  const [section, setSection] = useState(() => findSection(slug));

  useEffect(() => {
    const refresh = () => setSection(findSection(slug));
    // The route component is reused when navigating between sections, so the
    // state initializer does not run again. Refresh on every slug change too.
    refresh();
    window.addEventListener('contentUpdated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('contentUpdated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [slug]);

  const c = section?.content || {};
  const documents = Array.isArray(c.documents)
    ? c.documents.filter(d => d && (d.name || d.fileName || d.dataUrl || d.pdfId))
    : [];
  const documentKey = documents.map(d => d.pdfId || d.dataUrl || '').join('|');
  const [pdfUrls, setPdfUrls] = useState({});

  // Resolve Supabase Storage public URLs for uploaded PDFs.
  useEffect(() => {
    let active = true;
    const next = {};

    Promise.all(documents.map(async (doc) => {
      if (!doc.pdfId) return;
      try {
        const url = await getPdfUrl(doc.pdfId);
        if (url) next[doc.pdfId] = url;
      } catch {
        // A missing PDF still shows its name with a disabled link.
      }
    })).then(() => {
      if (active) setPdfUrls(next);
    });

    return () => {
      active = false;
    };
  }, [documentKey]);

  const firstParagraph = Array.isArray(c.paragraphs) ? c.paragraphs.find(Boolean) : '';
  useSeo(
    section?.label ? `${section.label} | Ramaiah Capital` : 'Section | Ramaiah Capital',
    c.intro || firstParagraph || undefined,
    {
      image: c.image || undefined,
      keywords: [
        section?.label,
        ...documents.map((d) => d.name || d.fileName).filter(Boolean),
      ],
      jsonLd: section
        ? {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: section.label,
            description: c.intro || firstParagraph || "",
            primaryImageOfPage: c.image ? { "@type": "ImageObject", url: c.image } : undefined,
            hasPart: documents.map((d) => ({
              "@type": "DigitalDocument",
              name: d.name || d.fileName || "Document",
              url: (d.pdfId ? pdfUrls[d.pdfId] : d.dataUrl) || undefined,
            })),
          }
        : undefined,
    }
  );

  if (!section) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-28 text-center">
        <h1 className="text-2xl font-bold text-[#171717]">Section not found</h1>
        <p className="mt-2 text-[#666]">This navbar section has been removed or renamed.</p>
        <div className="mt-7">
          <Link to="/" className="inline-flex items-center rounded-md bg-[#e63847] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#c62d3c]">
            Back to Home
          </Link>
        </div>
      </section>
    );
  }

  const paragraphs = Array.isArray(c.paragraphs) ? c.paragraphs.filter(Boolean) : [];
  const bullets = Array.isArray(c.bullets) ? c.bullets.filter(Boolean) : [];
  const order = Array.isArray(c.order) && c.order.length
    ? c.order
    : ['heading', 'subheading', 'paragraphs', 'bullets', 'documents', 'image'];
  const hasContent = Boolean(
    c.heading || c.subheading || paragraphs.length || bullets.length || documents.length || c.image
  );

  const renderBlock = (type) => {
    if (type === 'heading') {
      return c.heading ? (
        <h1 className="text-3xl font-bold text-[#171717] sm:text-4xl">{c.heading}</h1>
      ) : null;
    }

    if (type === 'subheading') {
      return c.subheading ? <p className="text-lg text-[#555]">{c.subheading}</p> : null;
    }

    if (type === 'paragraphs') {
      return paragraphs.length ? (
        <div className="space-y-4 text-[15px] leading-7 text-[#444]">
          {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        </div>
      ) : null;
    }

    if (type === 'bullets') {
      return bullets.length ? (
        <div>
          <h2 className="mb-4 text-lg font-semibold text-[#171717]">Highlights</h2>
          <ul className="space-y-3">
            {bullets.map((b, i) => (
              <li key={i} className="flex gap-3 rounded-lg border border-[#eee] bg-[#fafafa] px-4 py-3 text-[15px] text-[#444]">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#e63847]" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null;
    }

    if (type === 'documents') {
      return documents.length ? (
        <div>
          <h2 className="mb-4 text-lg font-semibold text-[#171717]">Documents</h2>
          <div className="space-y-3">
            {documents.map((doc, i) => {
              const href = doc.pdfId ? pdfUrls[doc.pdfId] : doc.dataUrl;
              return (
                <div key={doc.id || i}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e5e5e5] bg-white px-4 py-3">
                  <span className="text-[15px] font-medium text-[#333]">
                    {doc.name || doc.fileName || 'Document'}
                  </span>
                  {href ? (
                    <a href={href} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#e63847] px-3 py-1.5 text-xs font-semibold text-[#e63847] hover:bg-[#e63847] hover:text-white transition-colors">
                      <FileText className="h-3.5 w-3.5" /> PDF
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="text-xs text-[#999]">
                      {doc.pdfId ? 'PDF loading…' : 'PDF not uploaded'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : null;
    }

    if (type === 'image') {
      return c.image ? (
        <figure>
          <img
            src={c.image}
            alt={c.imageCaption || section.label}
            className="w-full rounded-xl border border-[#e5e5e5] object-cover"
          />
          {c.imageCaption && (
            <figcaption className="mt-3 text-center text-sm text-[#777]">{c.imageCaption}</figcaption>
          )}
        </figure>
      ) : null;
    }

    return null;
  };

  return (
    <section className="bg-white">
      <div className="mx-auto max-w-4xl px-4 py-16 sm:py-20">
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[#e63847]">
          {section.label}
        </p>

        {order.map((type) => {
          const block = renderBlock(type);
          return block ? <div key={type} className="mt-8 first:mt-0">{block}</div> : null;
        })}

        {!hasContent && (
          <p className="mt-8 rounded-lg border border-dashed border-[#ddd] bg-[#fafafa] p-6 text-center text-sm text-[#777]">
            Content for this section has not been added yet.
          </p>
        )}
      </div>
    </section>
  );
}
