import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import * as Icons from "lucide-react";
import { ArrowRight, ShieldCheck, Lock, FileText } from "lucide-react";
import { resolveLucideIcon } from "../utils/icon";
import { Button, Card, SectionHeader, Reveal, Accordion } from "../components/ui";
import LoanCard from "../components/LoanCard";
import EmiCalculator from "../components/EmiCalculator";
import Testimonials from "../components/Testimonials";
import useSeo from "../hooks/useSeo";
import { useContent } from "../hooks/useContent";

export default function Home() {
  // Get ALL dynamic content from admin panel
  const { companyInfo, hero, quickActions, aboutSection, whyChoose, howItWorks, ctaBanner, topLevelProducts, faq, images } = useContent();

  const previewFaqs = faq.slice(0, 4).map(cat => cat.items[0]).filter(Boolean);

  // Use hero image from admin or fallback to default
  const heroImg = images.hero || '/images/hero.jpg';

  useSeo(
    `${companyInfo.name || "Ramaiah Capital"} | Financial Solutions & Loans`,
    companyInfo.description || hero.description,
    {
      image: heroImg,
      keywords: [
        companyInfo.name,
        "NBFC",
        "Loans",
        ...topLevelProducts.map((p) => p.name).filter(Boolean),
      ],
      jsonLd: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "FinancialService",
            name: companyInfo.name || "Ramaiah Capital",
            description: companyInfo.description,
            telephone: companyInfo.phone,
            email: companyInfo.email,
            address: companyInfo.address,
            image: heroImg,
            sameAs: (companyInfo.social || []).map((s) => s.href).filter(Boolean),
          },
          {
            "@type": "ItemList",
            name: "Loan Products",
            itemListElement: topLevelProducts.map((p, idx) => ({
              "@type": "ListItem",
              position: idx + 1,
              name: p.name,
              description: p.short || p.overview || "",
              image: p.image || undefined,
              url: `${typeof window !== "undefined" ? window.location.origin : ""}/products/${p.slug}`,
            })),
          },
          ...(previewFaqs.length
            ? [
                {
                  "@type": "FAQPage",
                  mainEntity: previewFaqs.map((item) => ({
                    "@type": "Question",
                    name: item.q,
                    acceptedAnswer: { "@type": "Answer", text: item.a },
                  })),
                },
              ]
            : []),
        ],
      },
    }
  );

  const howItWorksRef = useRef(null);
  const howItWorksTrackRef = useRef(null);
  const howItWorksCardRefs = useRef([]);
  const [activeStepIdx, setActiveStepIdx] = useState(0);

  useEffect(() => {
    const count = howItWorks.length;
    if (!count) return;
    let rafId = 0;

    const updateOnScroll = () => {
      rafId = 0;
      const vh = window.innerHeight || 800;

      // Mobile / tablet (stacked cards): highlight whichever card reaches the
      // same focal vertical position where Card 1 activates.
      if (window.innerWidth < 1024) {
        const targetY = vh * 0.48;
        let closestIdx = 0;
        let closestDist = Infinity;

        for (let i = 0; i < count; i += 1) {
          const cardEl = howItWorksCardRefs.current[i];
          if (!cardEl) continue;
          const cardRect = cardEl.getBoundingClientRect();
          const cardCenter = cardRect.top + cardRect.height / 2;
          const dist = Math.abs(cardCenter - targetY);
          if (dist < closestDist) {
            closestDist = dist;
            closestIdx = i;
          }
        }

        setActiveStepIdx((prev) => (prev === closestIdx ? prev : closestIdx));
        return;
      }

      // Desktop (4-column row): section freezes in the viewport center via CSS sticky
      // while scrolling through 01 -> 04, then unfreezes once card 04 completes.
      const trackEl = howItWorksTrackRef.current;
      if (!trackEl) return;
      const rect = trackEl.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - vh);
      const raw = (-rect.top) / scrollable;
      const clamped = Math.max(0, Math.min(0.9999, raw));
      const nextIdx = Math.min(count - 1, Math.floor(clamped * count));
      setActiveStepIdx((prev) => (prev === nextIdx ? prev : nextIdx));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateOnScroll);
    };

    updateOnScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [howItWorks.length]);

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-white">
        <div className="absolute inset-y-0 right-0 w-1/2 bg-[#f7f7f7] hidden lg:block" />
        <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#e63847]/5 hidden lg:block" />
        <div className="relative mx-auto max-w-full px-6 sm:px-8 lg:px-12 xl:px-20 py-8 md:py-10">
          <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#e5e5e5] bg-white px-3 py-1.5 text-xs font-semibold text-[#171717]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#e63847]" /> {hero.badge}
              </span>
              <h1 className="mt-5 text-[2.2rem] leading-[1.1] sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight text-[#171717]">
                {hero.heading1} <span className="text-[#e63847]">{hero.heading2}</span>
              </h1>
              <p className="mt-5 text-[17px] leading-relaxed text-[#666666] max-w-xl">
                {hero.description}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button to={hero.primaryCtaLink} size="lg">{hero.primaryCta} <ArrowRight className="h-4 w-4" /></Button>
                <Button to={hero.secondaryCtaLink} size="lg" variant="secondary">{hero.secondaryCta}</Button>
              </div>
              <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3 text-sm text-[#666666]">
                <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#e63847]" /> {hero.trust1}</span>
                <span className="flex items-center gap-2"><Lock className="h-4 w-4 text-[#e63847]" /> {hero.trust2}</span>
                <span className="flex items-center gap-2"><FileText className="h-4 w-4 text-[#e63847]" /> {hero.trust3}</span>
              </div>
            </div>

            <div className="relative self-start">
              <div className="absolute -top-4 -left-4 h-24 w-24 border-l-4 border-t-4 border-[#e63847] rounded-tl-xl hidden md:block" />
              <img
                src={heroImg}
                alt="Ramaiah Capital loan advisor assisting a customer"
                className="w-full rounded-xl border border-[#e5e5e5] shadow-lg object-cover aspect-[4/3]"
                loading="eager"
              />
              <div className="hidden sm:block absolute -bottom-6 left-6 rounded-xl bg-white border border-[#e5e5e5] shadow-lg px-5 py-4">
                <p className="text-xs text-[#666]">Estimate before you apply</p>
                <p className="text-lg font-bold text-[#171717]">EMI Calculator <span className="text-[#e63847]">→</span></p>
                <Link to="/emi-calculator" className="absolute inset-0" aria-label="Open EMI calculator" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK ACTIONS */}
      <section className="border-y border-[#e5e5e5] bg-[#f7f7f7]">
        <div className="mx-auto max-w-full px-6 sm:px-8 lg:px-12 xl:px-20 py-12 md:py-14">
          <div className="max-w-7xl mx-auto grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {quickActions.map((q, i) => {
              const Icon = resolveLucideIcon(q.icon, Icons.Zap);
              return (
                <Reveal key={q.title} className={`[animation-delay:${i * 60}ms]`}>
                  <Link to={q.to} className="block h-full">
                    <Card className="p-5 h-full">
                      <Icon className="h-6 w-6 text-[#e63847]" />
                      <h3 className="mt-3.5 font-semibold text-[#171717]">{q.title}</h3>
                      <p className="mt-1.5 text-sm text-[#666666] leading-relaxed">{q.text}</p>
                    </Card>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* PRODUCTS */}
      <section className="mx-auto max-w-full px-6 sm:px-8 lg:px-12 xl:px-20 py-16 md:py-20">
        <div className="max-w-7xl mx-auto">
          <SectionHeader eyebrow="Loan Products" title="Financing built for every requirement" subtitle="Explore our range of loan products designed for employees, salaried individuals, non-salaried customers and businesses." />
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {topLevelProducts.slice(0, 3).map((p, idx) => (
              <div key={p.slug} className={idx === 2 ? "hidden md:block h-full" : "h-full"}>
                <Reveal className="h-full"><LoanCard product={p} /></Reveal>
              </div>
            ))}
          </div>
          {topLevelProducts.length > 2 && (
            <div className={`mt-8 text-center ${topLevelProducts.length === 3 ? "md:hidden" : ""}`}>
              <Button to="/products" variant="secondary">More Products</Button>
            </div>
          )}
        </div>
      </section>

      {/* WHY CHOOSE */}
      <section className="bg-[#171717] text-white">
        <div className="mx-auto max-w-full px-6 sm:px-8 lg:px-12 xl:px-20 py-16 md:py-20">
          <div className="max-w-7xl mx-auto">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#e63847]">Why Us</span>
              <h2 className="mt-3 text-3xl md:text-[2.35rem] font-bold">Why Choose Ramaiah Capital?</h2>
              <p className="mt-3 text-white/60">A financial partner focused on clarity, convenience and customer support.</p>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {whyChoose.map((w) => {
                const Icon = resolveLucideIcon(w.icon, Icons.Star);
                return (
                  <div key={w.title} className="rounded-xl border border-white/10 bg-white/[0.04] p-6 hover:bg-white/[0.07] transition">
                    <Icon className="h-6 w-6 text-[#e63847]" />
                    <h3 className="mt-4 font-semibold">{w.title}</h3>
                    <p className="mt-2 text-sm text-white/60 leading-relaxed">{w.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section className="mx-auto max-w-full px-6 sm:px-8 lg:px-12 xl:px-20 py-16 md:py-20">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-10 items-center">
        <div>
          <SectionHeader center={false} eyebrow="About Us" title="Who We Are" subtitle="Ramaiah Capital is an NBFC focused on providing accessible financial solutions to individuals, salaried employees, non-salaried customers and businesses." />
          <div className="mt-7 grid sm:grid-cols-2 gap-4">
            <Card className="p-5"><h3 className="font-semibold text-[#171717]">Our Mission</h3><p className="mt-2 text-sm text-[#666]">{aboutSection.mission}</p></Card>
            <Card className="p-5"><h3 className="font-semibold text-[#171717]">Our Vision</h3><p className="mt-2 text-sm text-[#666]">{aboutSection.vision}</p></Card>
          </div>
          <Button to="/about" variant="secondary" className="mt-6">Learn More About Us</Button>
        </div>
        <div className="grid gap-4">
          {aboutSection.pillars.map(({ title, desc }, i) => (
            <Card key={title} className="p-5 flex gap-4 items-start">
              <span className="h-9 w-9 shrink-0 rounded-lg bg-[#e63847] text-white text-sm font-bold flex items-center justify-center">{i + 1}</span>
              <div><h3 className="font-semibold text-[#171717]">{title}</h3><p className="text-sm text-[#666] mt-1">{desc}</p></div>
            </Card>
          ))}
        </div>
        </div>
      </section>

      {/* EMI PREVIEW */}
      <section className="bg-[#f7f7f7] border-y border-[#e5e5e5]">
        <div className="mx-auto max-w-full px-6 sm:px-8 lg:px-12 xl:px-20 py-16 md:py-20">
          <div className="max-w-7xl mx-auto">
            <SectionHeader eyebrow="EMI Calculator" title="Plan your repayment in seconds" subtitle="Adjust the loan amount, interest rate and tenure to see an indicative monthly instalment." />
            <div className="mt-10"><EmiCalculator /></div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section ref={howItWorksTrackRef} className="mx-auto max-w-full px-6 sm:px-8 lg:px-12 xl:px-20 py-16 md:py-20 lg:py-0 lg:min-h-[calc(100vh+1400px)]">
        <div className="max-w-7xl mx-auto lg:sticky lg:top-0 lg:min-h-screen lg:flex lg:flex-col lg:justify-center lg:py-12">
          <SectionHeader eyebrow="Process" title="How It Works" subtitle="A simple four-step journey — subject to eligibility, verification and applicable approval processes." />
          <div ref={howItWorksRef} className="relative mt-10">
            {howItWorks.length > 1 && (
              <>
                {/* Desktop horizontal connecting line */}
                <div className="hidden lg:block pointer-events-none absolute left-[12.5%] right-[12.5%] top-1/2 -translate-y-1/2 h-1 rounded-full bg-[#e5e5e5] z-0 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#e63847] transition-all duration-700 ease-out"
                    style={{ width: `${(activeStepIdx / Math.max(1, howItWorks.length - 1)) * 100}%` }}
                  />
                </div>
                {/* Mobile / tablet vertical connecting line */}
                <div className="lg:hidden pointer-events-none absolute top-10 bottom-10 left-1/2 -translate-x-1/2 w-1 rounded-full bg-[#e5e5e5] z-0 overflow-hidden">
                  <div
                    className="w-full rounded-full bg-[#e63847] transition-all duration-300 ease-out"
                    style={{ height: `${(activeStepIdx / Math.max(1, howItWorks.length - 1)) * 100}%` }}
                  />
                </div>
              </>
            )}
            <div className="relative z-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {howItWorks.map((s, idx) => {
                const isActive = idx === activeStepIdx;
                return (
                  <Reveal key={s.step}>
                    <div
                      ref={(el) => {
                        howItWorksCardRefs.current[idx] = el;
                      }}
                      className="h-full"
                    >
                      <Card
                        hover={false}
                        className={`p-6 h-full transition-all duration-300 lg:duration-700 ease-out ${
                          isActive
                            ? "-translate-y-2 border-[#e63847] bg-gradient-to-br from-[#fff5f6] via-white to-white shadow-[0_14px_30px_-10px_rgba(230,56,71,0.28)] ring-1 ring-[#e63847]/20"
                            : "hover:-translate-y-1 hover:border-[#e63847]/40 hover:shadow-md"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`inline-flex items-center justify-center rounded-lg px-2.5 py-1 text-xl font-bold transition-all duration-300 lg:duration-700 ${
                              isActive
                                ? "bg-[#e63847] text-white scale-105 shadow-sm"
                                : "bg-[#e63847]/10 text-[#e63847]"
                            }`}
                          >
                            {s.step}
                          </span>
                          <span
                            className={`h-2.5 w-2.5 rounded-full transition-all duration-300 ${
                              isActive ? "bg-[#e63847] scale-110" : "bg-[#e5e5e5]"
                            }`}
                          />
                        </div>
                        <h3 className={`mt-4 font-semibold transition-colors duration-300 ${isActive ? "text-[#e63847]" : "text-[#171717]"}`}>
                          {s.title}
                        </h3>
                        <p className="mt-2 text-sm text-[#666] leading-relaxed">{s.text}</p>
                      </Card>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* CUSTOMER / SERVICE INFO */}
      <section className="bg-[#f7f7f7] border-y border-[#e5e5e5]">
        <div className="mx-auto max-w-full px-6 sm:px-8 lg:px-12 xl:px-20 py-16 md:py-20">
          <div className="max-w-7xl mx-auto grid gap-5 md:grid-cols-3">
          {[
            { icon: "FileCheck2", t: "Policies & Disclosures", d: "Access our policy documents including Fair Practices Code and Grievance Redressal.", to: "/policies", cta: "View Policies" },
            { icon: "MessageSquareWarning", t: "Grievance Redressal", d: "Raise a concern and receive a reference number for your submission.", to: "/complaints", cta: "Raise a Complaint" },
            { icon: "Download", t: "Download Center", d: "Forms, brochures and customer notices available in one place.", to: "/downloads", cta: "Go to Downloads" },
          ].map((c) => {
            const Icon = resolveLucideIcon(c.icon, Icons.FileText);
            return (
              <Card key={c.t} className="p-6">
                <Icon className="h-6 w-6 text-[#e63847]" />
                <h3 className="mt-4 font-semibold text-[#171717]">{c.t}</h3>
                <p className="mt-2 text-sm text-[#666] leading-relaxed">{c.d}</p>
                <Link to={c.to} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#e63847]">{c.cta} <ArrowRight className="h-4 w-4" /></Link>
              </Card>
            );
          })}
        </div>
        </div>
      </section>

      {/* FAQ PREVIEW */}
      <section className="mx-auto max-w-full px-6 sm:px-8 lg:px-12 xl:px-20 py-16 md:py-20">
        <div className="max-w-7xl mx-auto">
          <SectionHeader eyebrow="FAQ" title="Frequently Asked Questions" />
          <div className="mt-8 max-w-3xl mx-auto"><Accordion items={previewFaqs} /></div>
          <div className="mt-6 text-center"><Button to="/faq" variant="secondary">View All FAQs</Button></div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <Testimonials />

      {/* CTA */}
      <section className="border-t border-[#e5e5e5]">
        <div className="mx-auto max-w-full px-6 sm:px-8 lg:px-12 xl:px-20 py-14">
          <div className="max-w-7xl mx-auto">
            <div className="rounded-2xl bg-[#e63847] px-6 py-12 md:px-12 text-center text-white">
              <h2 className="text-2xl md:text-3xl font-bold">{ctaBanner.heading}</h2>
              <p className="mt-3 text-white/85 max-w-2xl mx-auto">{ctaBanner.subtext}</p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Button to={ctaBanner.primaryCtaLink} variant="dark" size="lg">{ctaBanner.primaryCta}</Button>
                <Button to={ctaBanner.secondaryCtaLink} variant="secondary" size="lg" className="!bg-white !text-[#e63847] !border-white hover:!bg-gray-100">{ctaBanner.secondaryCta}</Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
