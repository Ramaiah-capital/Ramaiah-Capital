import { useEffect, useState } from 'react';
import { Building2, MapPin } from 'lucide-react';
import { getBranches } from '../services/contentService';
import useSeo from '../hooks/useSeo';

export default function Branches() {
  const [branches, setBranches] = useState(getBranches);

  useEffect(() => {
    const refresh = () => setBranches(getBranches());
    window.addEventListener('contentUpdated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('contentUpdated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  useSeo(
    'Branches | Ramaiah Capital',
    'Find a Ramaiah Capital branch near you with address and location details.',
    {
      image: branches.find((b) => b.image)?.image,
      keywords: ['Branches', 'Ramaiah Capital', ...branches.map((b) => b.name).filter(Boolean)],
      jsonLd: branches.length
        ? {
            "@context": "https://schema.org",
            "@graph": branches.map((b) => ({
              "@type": "FinancialService",
              name: b.name,
              address: b.address,
              image: b.image || undefined,
            })),
          }
        : undefined,
    }
  );

  return (
    <section className="bg-[#fafafa]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#e63847]">Our Presence</p>
          <h1 className="mt-2 text-3xl font-bold text-[#171717] sm:text-4xl">Branches</h1>
          <p className="mt-3 text-[15px] leading-7 text-[#555]">
            Find a Ramaiah Capital branch near you. Each branch is listed with its address and Jio tag.
          </p>
        </div>

        {branches.length === 0 ? (
          <div className="mt-10 rounded-xl border border-dashed border-[#ddd] bg-white p-10 text-center text-sm text-[#777]">
            Branch details will be updated soon.
          </div>
        ) : (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {branches.map((branch) => (
              <article key={branch.id} className="overflow-hidden rounded-xl border border-[#e5e5e5] bg-white shadow-sm">
                {branch.image && (
                  <img
                    src={branch.image}
                    alt={branch.name}
                    className="h-48 w-full object-cover"
                  />
                )}
                <div className="p-5">
                  <div className="flex items-start gap-3">
                    {!branch.image && (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#fff1f2] text-[#e63847]">
                        <Building2 className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-[#171717]">{branch.name}</h2>
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#fff1f2] px-2.5 py-0.5 text-[11px] font-semibold text-[#e63847]">
                        <MapPin className="h-3 w-3" /> {branch.jioTag}
                      </span>
                    </div>
                  </div>
                  <p className="mt-4 whitespace-pre-line text-sm leading-6 text-[#555]">{branch.address}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
