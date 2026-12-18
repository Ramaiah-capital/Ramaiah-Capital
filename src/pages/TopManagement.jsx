import { PageHero } from "../components/ui";
import useSeo from "../hooks/useSeo";
import { useContent } from "../hooks/useContent";

const initialsOf = (name) => {
  const parts = String(name || "")
    .replace(/^(mr\.|dr\.|ms\.|mrs\.)\s*/i, "")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "RC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return parts.slice(0, 2).map((w) => w[0]).join("").toUpperCase();
};

export default function TopManagement() {
  const { images, topManagement } = useContent();
  const leaders = Array.isArray(topManagement) ? topManagement : topManagement ? [topManagement] : [];
  const primary = leaders[0] || {};
  const primaryImage = primary.image || images?.ceo || "/assets/ceo.jpeg";

  useSeo(
    primary.name
      ? `Top Management | ${primary.name} (${primary.role || "Leadership"}) | Ramaiah Capital`
      : "Top Management | Ramaiah Capital",
    primary.name
      ? `Meet ${primary.name}${primary.role ? `, ${primary.role}` : ""} and the leadership team of Ramaiah Capital Private Limited in Bangalore.`
      : "Meet the leadership team guiding Ramaiah Capital Private Limited in Bangalore.",
    {
      image: primaryImage,
      keywords: `Ramaiah Capital CEO, ${leaders.map((l) => l.name).filter(Boolean).join(", ")}, Ramaiah Capital Top Management, Ramaiah Capital Leadership Bangalore`,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Top Management — Ramaiah Capital Private Limited",
        itemListElement: leaders.map((leader, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: {
            "@type": "Person",
            name: leader.name,
            jobTitle: leader.role,
            description: Array.isArray(leader.paragraphs) ? leader.paragraphs.join(" ") : "",
            image: leader.image || (idx === 0 ? images?.ceo : undefined) || undefined,
            worksFor: {
              "@type": "FinancialService",
              name: "Ramaiah Capital Private Limited",
            },
          },
        })),
      },
    }
  );

  return (
    <>
      <PageHero
        title="Top Management"
        subtitle="The experienced leaders guiding Ramaiah Capital in serving our customers."
        crumbs={[{ label: "About Us", to: "/about" }, { label: "Top Management" }]}
        compact
      />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        {leaders.length === 0 ? (
          <p className="text-center text-[#666] py-12">Leadership profiles will be updated shortly.</p>
        ) : (
          <div className="space-y-14 md:space-y-20">
            {leaders.map((leader, idx) => {
              const photoUrl = leader.image || (idx === 0 ? images?.ceo || "/assets/ceo.jpeg" : "");
              const paragraphs = Array.isArray(leader.paragraphs) ? leader.paragraphs : [];
              return (
                <article
                  key={leader.id || leader.name || idx}
                  className={`grid lg:grid-cols-[minmax(0,300px)_1fr] gap-8 md:gap-12 items-start ${
                    idx > 0 ? "border-t border-[#eee] pt-14 md:pt-20" : ""
                  }`}
                >
                  <div className="relative max-w-[300px] mx-auto lg:mx-0 w-full">
                    <div className="absolute -top-3 -left-3 h-16 w-16 border-l-4 border-t-4 border-[#e63847] rounded-tl-xl hidden md:block" />
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt={`${leader.name}${leader.role ? `, ${leader.role}` : ""}`}
                        className="w-full rounded-2xl object-cover shadow-lg"
                      />
                    ) : (
                      <div className="flex aspect-[4/5] w-full items-center justify-center rounded-2xl border border-[#e5e5e5] bg-[#f7f7f7] text-4xl font-bold text-[#e63847] shadow-sm">
                        {initialsOf(leader.name)}
                      </div>
                    )}
                    <div className="absolute -bottom-3 -right-3 h-16 w-16 border-r-4 border-b-4 border-[#e63847] rounded-br-xl hidden md:block" />
                    <div className="mt-5 rounded-xl border border-[#e5e5e5] bg-white p-4 text-center shadow-sm">
                      <p className="font-bold text-[#171717]">{leader.name}</p>
                      <p className="text-sm font-medium text-[#e63847] mt-0.5">{leader.role}</p>
                    </div>
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-[#171717] flex items-center gap-3">
                      <span className="h-8 w-1.5 bg-[#e63847] rounded-full shrink-0" />
                      {leader.role || leader.name}
                    </h2>
                    {paragraphs.map((para, pIdx) => (
                      <p key={pIdx} className="mt-4 text-[#666] leading-relaxed text-[17px]">
                        {para}
                      </p>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
