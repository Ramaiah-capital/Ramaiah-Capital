import { PageHero } from "../components/ui";
import useSeo from "../hooks/useSeo";
import { useContent } from "../hooks/useContent";

export default function TopManagement() {
  const { images } = useContent();
  useSeo(
    "Top Management | Ramaiah Capital",
    "Meet the leadership team guiding Ramaiah Capital with experience and expertise."
  );
  return (
    <>
      <PageHero
        title="Top Management"
        subtitle="The experienced leaders guiding Ramaiah Capital in serving our customers."
        crumbs={[{ label: "About Us", to: "/about" }, { label: "Top Management" }]}
        compact
      />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 md:py-8">
        <div className="grid lg:grid-cols-[minmax(0,300px)_1fr] gap-8 md:gap-12 items-start">
          <div className="relative max-w-[300px] mx-auto lg:mx-0 w-full">
            <div className="absolute -top-3 -left-3 h-16 w-16 border-l-4 border-t-4 border-[#e63847] rounded-tl-xl hidden md:block" />
            <img
              src={images.ceo || "/assets/ceo.jpeg"}
              alt="Mr. Vishwanath Bhat, Chief Executive Officer"
              className="w-full rounded-2xl object-cover shadow-lg"
            />
            <div className="absolute -bottom-3 -right-3 h-16 w-16 border-r-4 border-b-4 border-[#e63847] rounded-br-xl hidden md:block" />
            <div className="mt-5 rounded-xl border border-[#e5e5e5] bg-white p-4 text-center shadow-sm">
              <p className="font-bold text-[#171717]">Mr. Vishwanath Bhat</p>
              <p className="text-sm font-medium text-[#e63847] mt-0.5">Chief Executive Officer</p>
            </div>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-[#171717] flex items-center gap-3">
              <span className="h-8 w-1.5 bg-[#e63847] rounded-full shrink-0" />
              Chief Executive Officer
            </h2>
            <p className="mt-4 text-[#666] leading-relaxed text-[17px]">
              Vishwanath Bhat, Visionary financial services leader with over 25 years of experience in building, scaling, and transforming Retail and Inclusive Finance institutions. Recognized for integrating technology, analytics, and human‑centric design to create high‑impact financial ecosystems across rural, semi‑urban, and urban markets.
            </p>
            <p className="mt-4 text-[#666] leading-relaxed text-[17px]">
              As Founder of Nivasa Finance and Senior role as Business Head across Axis Bank, Suryoday SFB, and CreditAccess Grameen, have institutionalized agile operating models, data-driven decision-making, and governance frameworks that deliver profitability with purpose.
            </p>
            <p className="mt-4 text-[#666] leading-relaxed text-[17px]">
              Known for blending human-centric inclusion with technology, driving growth across rural, semi-urban, and urban markets through innovation, partnerships, and strong regulatory stewardship
            </p>
            <p className="mt-4 text-[#666] leading-relaxed text-[17px]">
              Vishwanath&apos;s educational background includes a B Tech from NIT Calicut and MBA from VTU
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
