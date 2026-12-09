import { Navigate, useParams, Link } from "react-router-dom";
import * as Icons from "lucide-react";
import { Check, FileText, ArrowRight } from "lucide-react";
import { PageHero, Card, Button, Accordion } from "../components/ui";
import LoanCard from "../components/LoanCard";
import useSeo from "../hooks/useSeo";
import { useContent } from "../hooks/useContent";
import { resolveLucideIcon } from "../utils/icon";

export default function ProductDetail() {
  const { slug } = useParams();
  const { loanProducts, topLevelProducts } = useContent();
  const product = loanProducts.find(p => p.slug === slug);
  const childProducts = product?.isMaster
    ? (product.childSlugs || []).map(childSlug => loanProducts.find(p => p.slug === childSlug)).filter(Boolean)
    : [];
  useSeo(product ? `${product.name} | Ramaiah Capital` : "Product | Ramaiah Capital", product?.short);
  if (!product) return <Navigate to="/products" replace />;
  const Icon = resolveLucideIcon(product.icon, Icons.BadgeIndianRupee);

  return (
    <>
      <PageHero title={product.name} subtitle={product.short} crumbs={[{ label: "Products", to: "/products" }, { label: product.name }]} />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card className="p-6" hover={false}>
            <div className="flex items-start gap-4">
              <div className="h-11 w-11 rounded-lg bg-[#e63847]/8 flex items-center justify-center shrink-0"><Icon className="h-5 w-5 text-[#e63847]" /></div>
              <div><h2 className="text-lg font-semibold">Who Can Apply</h2><p className="mt-2 text-sm text-[#666] leading-relaxed">{product.who}</p></div>
            </div>
          </Card>

          {product.isMaster && product.description && (
            <Card className="p-6" hover={false}>
              <h2 className="text-lg font-semibold">About this loan group</h2>
              <p className="mt-2 text-sm text-[#666] leading-relaxed">{product.description}</p>
            </Card>
          )}

          {childProducts.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-[#171717]">Loan products included</h2>
              <p className="mt-1 text-sm text-[#666]">Select a product below to view its details and apply.</p>
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                {childProducts.map((child) => (
                  <LoanCard key={child.slug} product={child} />
                ))}
              </div>
            </div>
          )}

          {product.highlights?.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-[#171717]">Key Benefits</h2>
              <div className="mt-4 grid sm:grid-cols-2 gap-3">
                {product.highlights.map((h) => (
                  <div key={h} className="flex items-start gap-2.5 rounded-lg border border-[#e5e5e5] bg-white p-4 text-sm">
                    <Check className="h-4 w-4 text-[#e63847] mt-0.5 shrink-0" /> {h}
                  </div>
                ))}
              </div>
            </div>
          )}

          {(product.eligibility?.length > 0 || product.documents?.length > 0) && (
            <div className="grid sm:grid-cols-2 gap-5">
              {product.eligibility?.length > 0 && (
                <Card className="p-6" hover={false}>
                  <h2 className="text-lg font-semibold">Eligibility</h2>
                  <ul className="mt-3 space-y-2 text-sm text-[#666]">
                    {product.eligibility.map((e) => (<li key={e} className="flex gap-2"><span className="text-[#e63847]">•</span>{e}</li>))}
                  </ul>
                </Card>
              )}
              {product.documents?.length > 0 && (
                <Card className="p-6" hover={false}>
                  <h2 className="text-lg font-semibold">Required Documents</h2>
                  <ul className="mt-3 space-y-2 text-sm text-[#666]">
                    {product.documents.map((e) => (<li key={e} className="flex gap-2"><FileText className="h-4 w-4 text-[#e63847] shrink-0 mt-0.5" />{e}</li>))}
                  </ul>
                </Card>
              )}
            </div>
          )}

          {product.repayment && (
            <Card className="p-6" hover={false}>
              <h2 className="text-lg font-semibold">Repayment Information</h2>
              <p className="mt-2 text-sm text-[#666] leading-relaxed">{product.repayment}</p>
            </Card>
          )}

          {product.faqs?.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-[#171717] mb-4">Frequently Asked Questions</h2>
              <Accordion items={product.faqs} />
            </div>
          )}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-32 h-fit">
          <Card className="p-6 bg-[#f7f7f7]" hover={false}>
            {product.image ? (
              <div className="overflow-hidden rounded-xl border border-[#e5e5e5] bg-white">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full aspect-[4/3] object-cover"
                />
              </div>
            ) : (
              <div className="flex aspect-[4/3] w-full items-center justify-center rounded-xl border border-[#e5e5e5] bg-white">
                <Icon className="h-14 w-14 text-[#e63847]" />
              </div>
            )}
            {product.isMaster ? (
              <p className="mt-5 text-xs text-[#666] leading-relaxed">
                Select one of the loan products above to know more or calculate EMI.
              </p>
            ) : (
              <>
                <Button to="/contact" className="mt-5 w-full">Contact Us</Button>
                <Button to="/emi-calculator" variant="secondary" className="mt-2 w-full">Calculate EMI</Button>
              </>
            )}
          </Card>

          <Card className="p-6" hover={false}>
            <h2 className="font-semibold text-[#171717]">Other Products</h2>
            <ul className="mt-3 space-y-2">
              {topLevelProducts.filter((p) => p.slug !== slug).map((p) => (
                <li key={p.slug}>
                  <Link to={`/products/${p.slug}`} className="flex items-center justify-between gap-2 text-sm text-[#666] hover:text-[#e63847]">
                    {p.name.replace("Ramaiah ", "")} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </section>
    </>
  );
}
