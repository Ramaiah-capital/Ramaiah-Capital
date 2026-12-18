import { Link } from "react-router-dom";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import Logo from "./Logo";
import { Button } from "./ui";
import { useContent } from "../hooks/useContent";

const InstagramIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

const FacebookIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

const LinkedinIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const SOCIAL_ICONS = {
  instagram: InstagramIcon,
  facebook: FacebookIcon,
  linkedin: LinkedinIcon,
};

const Col = ({ title, links }) => (
  <div>
    <h3 className="text-sm font-semibold text-white uppercase tracking-wider">{title}</h3>
    <ul className="mt-4 space-y-2.5">
      {links.map((l) => (
        <li key={l.label}>
          <Link to={l.to} className="text-sm text-white/60 hover:text-[#e63847] transition-colors">
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

const ExternalCol = ({ title, links }) => (
  <div>
    <h3 className="text-sm font-semibold text-white uppercase tracking-wider">{title}</h3>
    <ul className="mt-4 space-y-2.5">
      {links.map((l) => (
        <li key={l.label}>
          <a
            href={l.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-white/60 hover:text-[#e63847] transition-colors"
          >
            {l.label}
          </a>
        </li>
      ))}
    </ul>
  </div>
);

export default function Footer() {
  // Get dynamic content
  const { companyInfo, footer, topLevelProducts } = useContent();
  return (
    <footer className="bg-[#171717] text-white mt-auto">
      <div className="border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-center justify-between gap-5 text-center md:text-left">
          <div>
            <h2 className="text-xl md:text-2xl font-bold">{footer.ctaHeading}</h2>
            <p className="text-white/60 text-sm mt-1">{footer.ctaSubtext}</p>
          </div>
          <div className="flex gap-3 shrink-0">
            <Button to="/contact">Contact Us</Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10">
        <div className="rounded-xl overflow-hidden border border-white/10">
          <iframe
            title="Ramaiah Capital Office Location"
            src="https://maps.google.com/maps?q=NO%204%2FA%20RESHMA%2080%20Feet%20Rd%20RMV%202nd%20Stage%20Ashwath%20Nagar%20Bengaluru%20Karnataka%20560094&t=&z=16&ie=UTF8&iwloc=&output=embed"
            width="100%"
            height="300"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-12 xl:grid-cols-12 items-start">
        <div className="sm:col-span-2 lg:col-span-5">
          <div className="bg-white rounded-lg inline-block px-3 py-2">
            <Logo />
          </div>
          <p className="mt-4 text-sm text-white/60 leading-relaxed max-w-md">{companyInfo.description}</p>
          <ul className="mt-5 space-y-2.5 text-sm text-white/60">
            <li className="flex items-start gap-2.5"><MapPin className="h-4 w-4 text-[#e63847] shrink-0 mt-0.5" /><span className="min-w-0 break-words">{companyInfo.address}</span></li>
            <li className="flex items-start gap-2.5"><Phone className="h-4 w-4 text-[#e63847] shrink-0 mt-0.5" /><span className="min-w-0 break-words">{companyInfo.phone}</span></li>
            <li className="flex items-start gap-2.5"><Mail className="h-4 w-4 text-[#e63847] shrink-0 mt-0.5" /><span className="min-w-0 break-all">{companyInfo.email}</span></li>
            <li className="flex items-start gap-2.5"><Clock className="h-4 w-4 text-[#e63847] shrink-0 mt-0.5" /><span className="min-w-0 break-words">{companyInfo.hours}</span></li>
          </ul>
          {Array.isArray(companyInfo.social) && companyInfo.social.length > 0 && (
            <div className="mt-5 flex items-center gap-3">
              {companyInfo.social.map((s) => {
                const Icon = SOCIAL_ICONS[String(s.label || "").toLowerCase()];
                if (!Icon || !s.href) return null;
                return (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    title={s.label}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/75 hover:border-[#e63847] hover:bg-[#e63847] hover:text-white transition-colors"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-2">
          <Col
            title="Quick Links"
            links={[
              { label: "Home", to: "/" },
              { label: "About Us", to: "/about" },
              { label: "Products", to: "/products" },
              { label: "EMI Calculator", to: "/emi-calculator" },
              { label: "FAQ", to: "/faq" },
            ]}
          />
        </div>
        <div className="lg:col-span-2">
          <Col
            title="Customer Support"
            links={[
              { label: "Complaints", to: "/complaints" },
              { label: "Policies", to: "/policies" },
              { label: "Downloads", to: "/downloads" },
              { label: "Careers", to: "/careers" },
              { label: "Contact Us", to: "/contact" },
            ]}
          />
        </div>
        <div className="sm:col-span-2 lg:col-span-2">
          <Col title="Products" links={topLevelProducts.map((p) => ({ label: p.name.replace("Ramaiah ", ""), to: `/products/${p.slug}` }))} />
        </div>
        <div className="lg:col-span-2">
          <ExternalCol
            title="Portals"
            links={[
              { label: "RBI Portal", href: "https://rbi.org.in/" },
              { label: "Sachet Portal", href: "https://sachet.rbi.org.in/sachet/home" },
            ]}
          />
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 text-xs text-white/50 text-center sm:text-left">
          <p className="mb-3 leading-relaxed">{footer.disclaimer}</p>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <p>{footer.copyright}</p>
            <div className="flex flex-wrap justify-center sm:justify-end gap-4">
              <Link to="/policies" className="hover:text-[#e63847] transition-colors">Privacy Policy</Link>
              <Link to="/policies" className="hover:text-[#e63847] transition-colors">Terms &amp; Conditions</Link>
              <Link to="/policies" className="hover:text-[#e63847] transition-colors">Disclaimer</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
