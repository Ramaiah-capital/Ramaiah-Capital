import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { PageHero, Accordion, Button, Card } from "../components/ui";
import useSeo from "../hooks/useSeo";
import { useContent } from "../hooks/useContent";

export default function Faq() {
  const { faq: faqData } = useContent();

  const faqSchema = useMemo(() => {
    const questions = (faqData || []).flatMap((category) =>
      (category.items || []).map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      }))
    );
    if (!questions.length) return null;
    return {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: questions,
    };
  }, [faqData]);

  useSeo(
    "FAQ | Ramaiah Capital",
    "Answers to frequently asked questions about Ramaiah Capital loan products, EMI, applications, repayment and support.",
    {
      keywords: "Ramaiah Capital FAQ, NBFC Loan Questions Bangalore, Loan Eligibility FAQ, Salary Advance FAQ, EMI FAQ",
      jsonLd: faqSchema,
    }
  );
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const cats = ["All", ...faqData.map((c) => c.category)];

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return faqData
      .filter((c) => cat === "All" || c.category === cat)
      .map((c) => ({ ...c, items: c.items.filter((i) => !term || i.q.toLowerCase().includes(term) || i.a.toLowerCase().includes(term)) }))
      .filter((c) => c.items.length);
  }, [q, cat]);

  return (
    <>
      <PageHero title="Frequently Asked Questions" subtitle="Find answers about our products, EMI calculation, applications, repayment and customer support." crumbs={[{ label: "FAQ" }]} />

      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#999]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search questions…"
            aria-label="Search FAQs"
            className="w-full rounded-lg border border-[#e5e5e5] py-3 pl-10 pr-4 text-sm focus:border-[#e63847] focus:outline-none focus:ring-2 focus:ring-[#e63847]/15"
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {cats.map((c) => (
            <button key={c} onClick={() => setCat(c)} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${cat === c ? "bg-[#e63847] text-white border-[#e63847]" : "border-[#e5e5e5] text-[#666] hover:border-[#e63847] hover:text-[#e63847]"}`}>{c}</button>
          ))}
        </div>

        <div className="mt-8 space-y-8">
          {filtered.length === 0 && <p className="text-center text-[#666] py-10">No questions match your search.</p>}
          {filtered.map((c) => (
            <div key={c.category}>
              <h2 className="text-xl font-bold text-[#171717] mb-3">{c.category}</h2>
              <Accordion items={c.items} />
            </div>
          ))}
        </div>

        <Card className="mt-12 p-8 text-center bg-[#f7f7f7]" hover={false}>
          <h2 className="text-xl font-bold">Still have questions?</h2>
          <p className="mt-2 text-sm text-[#666]">Our team is happy to help with anything not covered here.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3"><Button to="/contact">Contact Us</Button></div>
        </Card>
      </section>
    </>
  );
}
