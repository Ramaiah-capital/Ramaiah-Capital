import { Link } from "react-router-dom";
import * as Icons from "lucide-react";
import { ArrowRight, Check } from "lucide-react";
import { Card } from "./ui";
import { useContent } from "../hooks/useContent";
import { resolveLucideIcon } from "../utils/icon";

export default function LoanCard({ product }) {
  const { loanProducts } = useContent();
  const Icon = resolveLucideIcon(product.icon, Icons.BadgeIndianRupee);
  const childNames = product.isMaster
    ? (product.childSlugs || [])
        .map((slug) => loanProducts.find((p) => p.slug === slug)?.name)
        .filter(Boolean)
    : [];
  return (
    <Card className="p-0 flex flex-col h-full group overflow-hidden">
      {/* Product Image or Icon */}
      {product.image ? (
        <div className="w-full h-48 bg-gray-100 overflow-hidden shrink-0">
          <img 
            src={product.image} 
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      ) : (
        <div className="w-full h-48 bg-gradient-to-br from-[#fff5f6] to-[#f7f7f7] border-b border-[#e5e5e5] flex items-center justify-center shrink-0">
          <div className="h-14 w-14 rounded-2xl bg-white border border-[#e63847]/15 shadow-sm flex items-center justify-center">
            <Icon className="h-7 w-7 text-[#e63847]" />
          </div>
        </div>
      )}
      
      <div className="p-6 flex flex-col flex-1">
        <h3 className="text-lg font-semibold text-[#171717] leading-snug">{product.name}</h3>
        {product.isMaster && (product.childSlugs || []).length > 0 && (
          <span className="mt-2 inline-flex w-fit rounded-full bg-[#e63847]/8 px-2.5 py-1 text-[11px] font-semibold text-[#e63847]">
            {product.childSlugs.length} loan product{product.childSlugs.length === 1 ? '' : 's'} included
          </span>
        )}
        {(product.short || (product.isMaster && product.description)) && (
          <p className="mt-2 text-sm text-[#666666] leading-relaxed">
            {product.short || product.description}
          </p>
        )}
        <ul className="mt-4 space-y-1.5">
          {product.highlights.slice(0, 4).map((h) => (
            <li key={h} className="flex items-start gap-2 text-sm text-[#171717]/80">
              <Check className="h-4 w-4 text-[#e63847] mt-0.5 shrink-0" /> {h}
            </li>
          ))}
        </ul>
        {childNames.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#666] mb-2">Loans included</p>
            <ul className="space-y-1.5">
              {childNames.map((name) => (
                <li key={name} className="flex items-start gap-2 text-sm text-[#171717]">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#e63847] shrink-0" />
                  {name}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-auto pt-4 border-t border-[#e5e5e5] flex items-center justify-between gap-3">
          <Link
            to={`/products/${product.slug}`}
            className="text-sm font-semibold text-[#e63847] inline-flex items-center gap-1.5 group-hover:gap-2.5 transition-all"
          >
            {product.isMaster ? 'View Loans' : 'View Details'} <ArrowRight className="h-4 w-4" />
          </Link>
          {!product.isMaster && (
            <Link to="/contact" className="text-sm font-medium text-[#666] hover:text-[#171717]">Contact Us</Link>
          )}
        </div>
      </div>
    </Card>
  );
}
