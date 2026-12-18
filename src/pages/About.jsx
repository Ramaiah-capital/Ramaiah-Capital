import { Users, Eye, HandCoins, Target, Compass } from "lucide-react";
import { PageHero, Card, SectionHeader, Button } from "../components/ui";
import useSeo from "../hooks/useSeo";
import { useContent } from "../hooks/useContent";

export default function About() {
  const { companyInfo, aboutPage } = useContent();

  useSeo(
    "About Ramaiah Capital",
    "Learn about Ramaiah Capital, an NBFC in Bangalore providing accessible and transparent financial solutions.",
    {
      keywords: "About Ramaiah Capital, Ramaiah Capital Private Limited, RBI Registered NBFC Bangalore, NBFC Ashwath Nagar, Financial Services Bengaluru",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "AboutPage",
        name: "About Ramaiah Capital",
        description: aboutPage?.whoWeAre1 || "Learn about Ramaiah Capital, an NBFC providing accessible and transparent financial solutions.",
        mainEntity: {
          "@type": "Organization",
          name: companyInfo?.name || "Ramaiah Capital Private Limited",
          description: aboutPage?.mission || "",
          telephone: companyInfo?.phone || undefined,
          email: companyInfo?.email || undefined,
          address: companyInfo?.address
            ? {
                "@type": "PostalAddress",
                streetAddress: companyInfo.address,
                addressLocality: "Bengaluru",
                addressRegion: "Karnataka",
                addressCountry: "IN",
              }
            : undefined,
        },
      },
    }
  );
  return (
    <>
      <PageHero title="About Ramaiah Capital" subtitle="An NBFC built on trust, transparency and responsible financing." crumbs={[{ label: "About Us" }]} />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 md:py-18 grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <h2 className="text-2xl font-bold text-[#171717]">Who We Are</h2>
          <p className="mt-4 text-[#666] leading-relaxed text-[17px]">{aboutPage.whoWeAre1}</p>
          <p className="mt-4 text-[#666] leading-relaxed">{aboutPage.whoWeAre2}</p>
          <div className="mt-8 grid sm:grid-cols-2 gap-4">
            <Card className="p-6"><Target className="h-6 w-6 text-[#e63847]" /><h3 className="mt-3 font-semibold">Our Mission</h3><p className="mt-2 text-sm text-[#666]">{aboutPage.mission}</p></Card>
            <Card className="p-6"><Compass className="h-6 w-6 text-[#e63847]" /><h3 className="mt-3 font-semibold">Our Vision</h3><p className="mt-2 text-sm text-[#666]">{aboutPage.vision}</p></Card>
          </div>
        </div>
        <Card className="p-6 h-fit bg-[#f7f7f7]" hover={false}>
          <h3 className="font-semibold text-[#171717]">Company Information</h3>
          <dl className="mt-4 space-y-3 text-sm">
            {[["Registered Name", companyInfo.name], ["Registration Details", companyInfo.registration], ["Head Office", companyInfo.address], ["Phone", companyInfo.phone], ["Email", companyInfo.email], ["Business Hours", companyInfo.hours]].map(([k, v]) => (
              <div key={k} className="flex flex-col border-b border-[#e5e5e5] pb-2 last:border-0">
                <dt className="text-[#666]">{k}</dt>
                <dd className="font-medium text-[#171717] break-words">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-[#666]">Official regulatory and registration details will be published once provided by the company.</p>
        </Card>
      </section>

      <section className="bg-[#f7f7f7] border-y border-[#e5e5e5]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <SectionHeader eyebrow="Our Values" title="What we stand for" />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {aboutPage.values.map(({ title, desc }, i) => {
              const icons = [Users, Eye, HandCoins];
              const Icon = icons[i] || Users;
              return (
                <Card key={title} className="p-6"><Icon className="h-6 w-6 text-[#e63847]" /><h3 className="mt-4 font-semibold">{title}</h3><p className="mt-2 text-sm text-[#666] leading-relaxed">{desc}</p></Card>
              );
            })}
          </div>
          <div className="mt-10 text-center"><Button to="/products">Explore Loan Products</Button></div>
        </div>
      </section>
    </>
  );
}
