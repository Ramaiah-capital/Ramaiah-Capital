import { PageHero, SectionHeader, Reveal, Button } from "../components/ui";
import LoanCard from "../components/LoanCard";
import useSeo from "../hooks/useSeo";
import { useContent } from "../hooks/useContent";

export default function Products() {
  useSeo("Loan Products | Ramaiah Capital", "Explore Ramaiah Capital loan products: employee personal loans, salary advance loans, personal loans for salaried and non-salaried customers and business development loans.");
  const { topLevelProducts } = useContent();
  return (
    <>
      <PageHero title="Loan Products" subtitle="Explore our financing solutions for employees, salaried individuals, non-salaried customers and businesses. All products are subject to eligibility and applicable approval processes." crumbs={[{ label: "Products" }]} />
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {topLevelProducts.map((p) => (<Reveal key={p.slug} className="h-full"><LoanCard product={p} /></Reveal>))}
        </div>
        <div className="mt-14 rounded-xl border border-[#e5e5e5] bg-[#f7f7f7] p-8 text-center">
          <SectionHeader title="Not sure which product suits you?" subtitle="Share your requirement and our team will help you identify the right option." />
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button to="/contact">Contact Us</Button>
          </div>
        </div>
      </section>
    </>
  );
}
