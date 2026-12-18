import { useMemo, useState } from 'react';
import { PageHero } from '../components/ui';
import useSeo from '../hooks/useSeo';
import { useContent } from '../hooks/useContent';

const imageCandidates = (base, customImage) => {
  if (customImage) return [customImage];
  if (!base) return [];
  const bases = Array.isArray(base) ? base : [base];
  const names = new Set();
  for (const value of bases) {
    [
      value,
      value.toLowerCase(),
      value.toUpperCase(),
      value.replace(/\s+/g, '_'),
      value.replace(/\s+/g, '-'),
      value.replace(/\s+/g, ''),
    ].forEach((name) => names.add(name));
  }
  const extensions = ['jpg', 'jpeg', 'png', 'webp'];
  return ['/directors', '/images'].flatMap((folder) =>
    [...names].flatMap((name) => extensions.map((ext) => `${folder}/${name}.${ext}`))
  );
};

const initialsOf = (name) => {
  const parts = String(name || '').replace(/^(mr\.|dr\.)\s*/i, '').split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'RC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return parts.slice(0, 2).map((word) => word[0]).join('').toUpperCase();
};

function DirectorPhoto({ director }) {
  const candidates = useMemo(
    () => imageCandidates(director.imageBase, director.image),
    [director.imageBase, director.image]
  );
  const [index, setIndex] = useState(0);

  if (index >= candidates.length) {
    return (
      <div className="flex aspect-[4/5] w-full items-center justify-center rounded-2xl border border-[#e5e5e5] bg-[#f7f7f7] text-4xl font-bold text-[#e63847] shadow-sm">
        {initialsOf(director.name)}
      </div>
    );
  }

  return (
    <img
      src={candidates[index]}
      alt={director.name}
      onError={() => setIndex((current) => current + 1)}
      className="w-full rounded-2xl object-cover shadow-lg"
    />
  );
}

export default function BoardOfDirectors() {
  const { boardOfDirectors } = useContent();
  const directors = Array.isArray(boardOfDirectors) ? boardOfDirectors : [];

  useSeo(
    'Board of Directors | Ramaiah Capital',
    'Meet the Board of Directors of Ramaiah Capital Private Limited in Bangalore.',
    {
      keywords: 'Ramaiah Capital Board of Directors, Ramaiah Capital Directors, Kodandaram Ramaiah, Ramaiah Capital Leadership',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Board of Directors — Ramaiah Capital Private Limited',
        itemListElement: directors.map((d, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'Person',
            name: d.name,
            jobTitle: d.role,
            description: Array.isArray(d.paragraphs) ? d.paragraphs.join(' ') : '',
            worksFor: {
              '@type': 'FinancialService',
              name: 'Ramaiah Capital Private Limited',
            },
          },
        })),
      },
    }
  );

  return (
    <>
      <PageHero
        title="Board of Directors"
        subtitle="The experienced leaders guiding Ramaiah Capital with their knowledge, vision and commitment."
        crumbs={[
          { label: 'About Us', to: '/about' },
          { label: 'Board of Directors' },
        ]}
      />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 md:py-18">
        <div className="space-y-14 md:space-y-20">
          {directors.map((director, index) => (
            <article
              key={director.name}
              className={`grid items-start gap-8 lg:grid-cols-[minmax(0,320px)_1fr] lg:gap-12 ${
                index > 0 ? 'border-t border-[#eee] pt-14 md:pt-20' : ''
              }`}
            >
              <div className="relative mx-auto w-full max-w-[320px] lg:mx-0">
                <div className="absolute -top-3 -left-3 h-16 w-16 border-l-4 border-t-4 border-[#e63847] rounded-tl-xl hidden md:block" />
                <DirectorPhoto director={director} />
                <div className="absolute -bottom-3 -right-3 h-16 w-16 border-r-4 border-b-4 border-[#e63847] rounded-br-xl hidden md:block" />
                <div className="mt-5 rounded-xl border border-[#e5e5e5] bg-white p-4 text-center shadow-sm">
                  <p className="font-bold text-[#171717]">{director.name}</p>
                  <p className="mt-0.5 text-sm font-medium text-[#e63847]">{director.role}</p>
                </div>
              </div>

              <div>
                <h2 className="flex items-center gap-3 text-2xl font-bold text-[#171717]">
                  <span className="h-8 w-1.5 shrink-0 rounded-full bg-[#e63847]" />
                  {director.name}
                </h2>
                <p className="mt-2 text-sm font-semibold uppercase tracking-wider text-[#e63847]">
                  {director.role}
                </p>
                {director.paragraphs.map((paragraph, paragraphIndex) => (
                  <p
                    key={paragraphIndex}
                    className="mt-4 text-[17px] leading-relaxed text-[#666]"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
