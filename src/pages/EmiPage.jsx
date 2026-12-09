import { PageHero, Card } from "../components/ui";
import EmiCalculator from "../components/EmiCalculator";
import useSeo from "../hooks/useSeo";

export default function EmiPage() {
  useSeo("EMI Calculator | Ramaiah Capital", "Calculate your monthly EMI, total interest and total payable amount before applying for a loan with Ramaiah Capital.");
  return (
    <>
      <PageHero title="EMI Calculator" subtitle="Estimate your monthly instalment, total interest and total amount payable. Results update instantly and are indicative only." crumbs={[{ label: "EMI Calculator" }]} />
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <EmiCalculator />
        <div className="mt-10 grid md:grid-cols-3 gap-5">
          <Card className="p-6"><h2 className="font-semibold">How EMI is calculated</h2><p className="mt-2 text-sm text-[#666] leading-relaxed">EMI = [P × R × (1+R)^N] / [(1+R)^N − 1], where P is the principal, R is the monthly interest rate and N is the number of monthly instalments.</p></Card>
          <Card className="p-6"><h2 className="font-semibold">What affects your EMI</h2><p className="mt-2 text-sm text-[#666] leading-relaxed">Loan amount, applicable interest rate and tenure. A longer tenure lowers the EMI but increases total interest paid.</p></Card>
          <Card className="p-6"><h2 className="font-semibold">Important note</h2><p className="mt-2 text-sm text-[#666] leading-relaxed">This calculator does not store any information you enter. Actual terms are subject to eligibility, verification and applicable approval processes.</p></Card>
        </div>
      </section>
    </>
  );
}
