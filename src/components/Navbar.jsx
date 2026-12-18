import { useEffect, useRef, useState } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { Menu, X, Phone, ChevronDown } from "lucide-react";
import Logo from "./Logo";
import { Button } from "./ui";
import { useContent } from "../hooks/useContent";
import { downloadFiles } from "../data/policyData";

export const navItems = [
  { label: "Home", to: "/" },
  { label: "About Us", to: "/about", dropdown: "about" },
  { label: "Products", to: "/products", dropdown: "products" },
  { label: "EMI Calculator", to: "/emi-calculator", parent: "products" },
  { label: "Policies", to: "/policies", parent: "products" },
  { label: "Investor", to: "/section/investor", dropdown: "investor" },
  { label: "Invest in Growth", to: "/section/invest-in-growth", parent: "investor" },
  { label: "Financial Performance", to: "/section/financial-performance", parent: "investor" },
  { label: "Credit Ratings", to: "/section/credit-ratings", parent: "investor" },
  { label: "Our Partners", to: "/section/our-partners", parent: "investor" },
  { label: "Partners", to: "/section/partners", parent: "investor" },
  { label: "Annual Report", to: "/section/annual-report", parent: "investor" },
  { label: "Partner With Us", to: "/partner" },
  { label: "FAQ", to: "/faq" },
  { label: "Download", to: "/downloads", dropdown: "download" },
  { label: "Gallery", to: "/gallery", parent: "about" },
  { label: "Careers", to: "/careers" },
  { label: "Complaints", to: "/complaints" },
];

export const aboutDropdown = [
  { label: "Our Guiding Light", to: "/guiding-light" },
  { label: "Top Management", to: "/top-management" },
  { label: "Board of Directors", to: "/board-of-directors" },
];

export const productsDropdown = [
  { label: "EMI Calculator", to: "/emi-calculator" },
  { label: "Policies", to: "/policies" },
];

export const downloadDropdown = downloadFiles.map(file => ({
  label: file.name,
  href: file.href,
}));

export const investorDropdown = [
  { label: "Invest in Growth", to: "/section/invest-in-growth" },
  { label: "Financial Performance", to: "/section/financial-performance" },
  { label: "Credit Ratings", to: "/section/credit-ratings" },
  { label: "Our Partners", to: "/section/our-partners" },
  { label: "Partners", to: "/section/partners" },
  { label: "Annual Report", to: "/section/annual-report" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [mobileDropdown, setMobileDropdown] = useState(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [investorOpen, setInvestorOpen] = useState(false);
  const { pathname } = useLocation();
  const aboutRef = useRef(null);
  const productsRef = useRef(null);
  const downloadRef = useRef(null);
  const investorRef = useRef(null);

  // Get dynamic content
  const { companyInfo, navbar } = useContent();

  // Navbar sections are managed from the admin panel. Links marked with a
  // `parent` live inside that parent's dropdown, so they are not top-level.
  const allItems = Array.isArray(navbar.items) ? navbar.items : navItems;
  const items = allItems.filter((n) => n.visible !== false && !n.parent);
  const childLinks = (parent) => allItems
    .filter((n) => n.parent === parent && n.visible !== false)
    .map((n) => ({ label: n.label, to: n.to }));
  const aboutLinks = [...aboutDropdown, ...childLinks("about")];
  const savedProductLinks = childLinks("products");
  const productLinks = savedProductLinks.length ? savedProductLinks : productsDropdown;
  const savedInvestorLinks = childLinks("investor");
  const investorLinks = savedInvestorLinks.length ? savedInvestorLinks : investorDropdown;

  const closeDropdowns = () => {
    setAboutOpen(false);
    setProductsOpen(false);
    setDownloadOpen(false);
    setInvestorOpen(false);
  };
  const openDropdown = (key) => {
    setAboutOpen(key === "about");
    setProductsOpen(key === "products");
    setDownloadOpen(key === "download");
    setInvestorOpen(key === "investor");
  };
  const toggleDropdown = (key) => {
    const states = {
      about: aboutOpen,
      products: productsOpen,
      download: downloadOpen,
      investor: investorOpen,
    };
    openDropdown(states[key] ? null : key);
  };

  useEffect(() => {
    setOpen(false);
    closeDropdowns();
  }, [pathname]);

  useEffect(() => {
    const fn = (e) => {
      const inside = [aboutRef, productsRef, downloadRef, investorRef].some(
        (ref) => ref.current && ref.current.contains(e.target)
      );
      if (!inside) closeDropdowns();
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  return (
    <div className="sticky top-0 z-50">
      <div className="hidden md:block bg-[#171717] text-white/85 text-xs sm:text-[13px]">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 h-10 flex items-center justify-between">
          <p>{navbar.topBarText}</p>          <p className="flex items-center gap-2">
            <Phone className="h-3.5 w-3.5 text-[#e63847]" /> {companyInfo.phone}
          </p>
        </div>
      </div>

      <header className="bg-white border-b border-[#e5e5e5] shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="flex h-20 items-center justify-between gap-4">
            <Logo />

            <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5">
              {items.map((n) => {
                if (n.dropdown === "about") {
                  return (
                    <div
                      key={n.id || n.to}
                      className="relative shrink-0"
                      ref={aboutRef}
                      onMouseEnter={() => openDropdown("about")}
                      onMouseLeave={() => setAboutOpen(false)}
                    >
                      <div className="flex items-center">
                        <NavLink
                          to={n.to}
                          end={n.to === "/"}
                          className={({ isActive }) =>
                            `whitespace-nowrap lg:pl-2 lg:pr-1 xl:pl-2.5 xl:pr-1 py-2.5 text-[13.5px] xl:text-sm font-medium rounded-l-md transition-colors ${
                              isActive || pathname.startsWith("/guiding-light") ||
                              pathname.startsWith("/top-management") ||
                              pathname.startsWith("/board-of-directors") ||
                              pathname.startsWith("/gallery")
                                ? "text-[#e63847]"
                                : "text-[#171717] hover:text-[#e63847]"
                            }`
                          }
                        >
                          {n.label}
                        </NavLink>
                        <button
                          onClick={() => toggleDropdown("about")}
                          className="lg:pr-1.5 xl:pr-2 py-2 rounded-r-md text-[#171717] hover:text-[#e63847] transition-colors"
                          aria-label="Toggle About Us dropdown"
                          aria-expanded={aboutOpen}
                        >
                          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${aboutOpen ? "rotate-180" : ""}`} />
                        </button>
                      </div>
                      {aboutOpen && (
                        <div className="absolute left-0 top-full pt-2 z-50">
                          <div className="min-w-[200px] rounded-lg border border-[#e5e5e5] bg-white shadow-lg p-1.5">
                            {aboutLinks.map((d) => (
                              <Link
                                key={`${d.label}-${d.to}`}
                                to={d.to}
                                onClick={() => closeDropdowns()}
                                className="block px-3 py-2 rounded-md text-[13px] font-medium text-[#171717] hover:bg-[#f7f7f7] hover:text-[#e63847] transition-colors"
                              >
                                {d.label}
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                if (n.dropdown === "products") {
                  const productActive =
                    pathname.startsWith("/products") ||
                    pathname === "/emi-calculator" ||
                    pathname.startsWith("/policies");
                  return (
                    <div
                      key={n.id || n.to}
                      className="relative shrink-0"
                      ref={productsRef}
                      onMouseEnter={() => openDropdown("products")}
                      onMouseLeave={() => setProductsOpen(false)}
                    >
                      <div className="flex items-center">
                        <NavLink
                          to={n.to}
                          end={n.to === "/"}
                          className={({ isActive }) =>
                            `whitespace-nowrap lg:pl-2 lg:pr-1 xl:pl-2.5 xl:pr-1 py-2.5 text-[13.5px] xl:text-sm font-medium rounded-l-md transition-colors ${
                              isActive || productActive
                                ? "text-[#e63847]"
                                : "text-[#171717] hover:text-[#e63847]"
                            }`
                          }
                        >
                          {n.label}
                        </NavLink>
                        <button
                          onClick={() => toggleDropdown("products")}
                          className="lg:pr-1.5 xl:pr-2 py-2 rounded-r-md text-[#171717] hover:text-[#e63847] transition-colors"
                          aria-label="Toggle Products dropdown"
                          aria-expanded={productsOpen}
                        >
                          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${productsOpen ? "rotate-180" : ""}`} />
                        </button>
                      </div>
                      {productsOpen && (
                        <div className="absolute left-0 top-full pt-2 z-50">
                          <div className="min-w-[210px] rounded-lg border border-[#e5e5e5] bg-white shadow-lg p-1.5">
                            {productLinks.map((d) => (
                              <Link
                                key={`${d.label}-${d.to}`}
                                to={d.to}
                                onClick={() => closeDropdowns()}
                                className="block px-3 py-2 rounded-md text-[13px] font-medium text-[#171717] hover:bg-[#f7f7f7] hover:text-[#e63847] transition-colors"
                              >
                                {d.label}
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                if (n.dropdown === "download") {
                  return (
                    <div
                      key={n.id || n.to}
                      className="relative shrink-0"
                      ref={downloadRef}
                      onMouseEnter={() => openDropdown("download")}
                      onMouseLeave={() => setDownloadOpen(false)}
                    >
                      <button
                        onClick={() => toggleDropdown("download")}
                        className={`whitespace-nowrap lg:px-2 xl:px-2.5 py-2.5 text-[13.5px] xl:text-sm font-medium rounded-md inline-flex items-center gap-1 transition-colors ${
                          pathname === n.to ? "text-[#e63847]" : "text-[#171717] hover:text-[#e63847]"
                        }`}
                        aria-label="Toggle Download dropdown"
                        aria-expanded={downloadOpen}
                      >
                        {n.label}
                        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${downloadOpen ? "rotate-180" : ""}`} />
                      </button>
                      {downloadOpen && (
                        <div className="absolute left-0 top-full pt-2 z-50">
                          <div className="min-w-[240px] rounded-lg border border-[#e5e5e5] bg-white shadow-lg p-1.5">
                            {downloadDropdown.map((d) => d.to ? (
                              <Link
                                key={d.label}
                                to={d.to}
                                onClick={() => setDownloadOpen(false)}
                                className="block px-3 py-2 rounded-md text-[13px] font-medium text-[#171717] hover:bg-[#f7f7f7] hover:text-[#e63847] transition-colors"
                              >
                                {d.label}
                              </Link>
                            ) : (
                              <a
                                key={d.label}
                                href={d.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => setDownloadOpen(false)}
                                className="block px-3 py-2 rounded-md text-[13px] font-medium text-[#171717] hover:bg-[#f7f7f7] hover:text-[#e63847] transition-colors"
                              >
                                {d.label}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                if (n.dropdown === "investor") {
                  const investorActive =
                    pathname === n.to || investorLinks.some((d) => pathname === d.to);
                  return (
                    <div
                      key={n.id || n.to}
                      className="relative shrink-0"
                      ref={investorRef}
                      onMouseEnter={() => openDropdown("investor")}
                      onMouseLeave={() => setInvestorOpen(false)}
                    >
                      <div className="flex items-center">
                        <NavLink
                          to={n.to}
                          end={n.to === "/"}
                          className={({ isActive }) =>
                            `whitespace-nowrap lg:pl-2 lg:pr-1 xl:pl-2.5 xl:pr-1 py-2.5 text-[13.5px] xl:text-sm font-medium rounded-l-md transition-colors ${
                              isActive || investorActive
                                ? "text-[#e63847]"
                                : "text-[#171717] hover:text-[#e63847]"
                            }`
                          }
                        >
                          {n.label}
                        </NavLink>
                        <button
                          onClick={() => toggleDropdown("investor")}
                          className="lg:pr-1.5 xl:pr-2 py-2 rounded-r-md text-[#171717] hover:text-[#e63847] transition-colors"
                          aria-label="Toggle Investor dropdown"
                          aria-expanded={investorOpen}
                        >
                          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${investorOpen ? "rotate-180" : ""}`} />
                        </button>
                      </div>
                      {investorOpen && (
                        <div className="absolute left-0 top-full pt-2 z-50">
                          <div className="min-w-[230px] rounded-lg border border-[#e5e5e5] bg-white shadow-lg p-1.5">
                            {investorLinks.map((d) => (
                              <Link
                                key={`${d.label}-${d.to}`}
                                to={d.to}
                                onClick={() => closeDropdowns()}
                                className="block px-3 py-2 rounded-md text-[13px] font-medium text-[#171717] hover:bg-[#f7f7f7] hover:text-[#e63847] transition-colors"
                              >
                                {d.label}
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <NavLink
                    key={n.id || n.to}
                    to={n.to}
                    end={n.to === "/"}
                    className={({ isActive }) =>
                      `whitespace-nowrap shrink-0 lg:px-2 xl:px-2.5 py-2.5 text-[13.5px] xl:text-sm font-medium rounded-md transition-colors ${
                        isActive ? "text-[#e63847]" : "text-[#171717] hover:text-[#e63847]"
                      }`
                    }
                  >
                    {n.label}
                  </NavLink>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <Button to={navbar.applyBtnLink} size="sm" className="hidden lg:inline-flex">{navbar.applyBtnText}</Button>
              <button
                type="button"
                className="lg:hidden inline-flex items-center justify-center h-10 w-10 rounded-lg border border-[#e5e5e5] bg-white text-[#171717] hover:bg-[#f7f7f7] transition-colors shrink-0"
                onClick={() => {
                  setOpen((v) => {
                    if (v) setMobileDropdown(null);
                    return !v;
                  });
                }}
                aria-label="Toggle menu"
                aria-expanded={open}
              >
                {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {open && (
          <div className="lg:hidden border-t border-[#e5e5e5] bg-white max-h-[calc(100vh-5rem)] overflow-y-auto shadow-lg">
            <nav className="mx-auto max-w-7xl px-4 sm:px-6 py-4 flex flex-col space-y-1">
              {items.map((n) => {
                const subItems =
                  n.dropdown === "about"
                    ? aboutLinks
                    : n.dropdown === "products"
                    ? productLinks
                    : n.dropdown === "investor"
                    ? investorLinks
                    : n.dropdown === "download"
                    ? downloadDropdown
                    : null;
                const isExpanded = Boolean(n.dropdown && mobileDropdown === n.dropdown);

                return (
                  <div key={n.id || n.to} className="w-full">
                    <div className="flex items-center justify-between gap-1">
                      <NavLink
                        to={n.to}
                        end={n.to === "/"}
                        onClick={() => {
                          setOpen(false);
                          setMobileDropdown(null);
                        }}
                        className={({ isActive }) =>
                          `flex-1 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                            isActive ? "bg-[#e63847]/8 text-[#e63847]" : "text-[#171717] hover:bg-[#f7f7f7]"
                          }`
                        }
                      >
                        {n.label}
                      </NavLink>
                      {subItems && subItems.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setMobileDropdown((curr) => (curr === n.dropdown ? null : n.dropdown))
                          }
                          aria-label={`Toggle ${n.label} submenu`}
                          aria-expanded={isExpanded}
                          className="inline-flex items-center justify-center h-9 w-9 rounded-lg text-[#666] hover:bg-[#f7f7f7] hover:text-[#171717] transition-colors shrink-0"
                        >
                          <ChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ${
                              isExpanded ? "rotate-180 text-[#e63847]" : ""
                            }`}
                          />
                        </button>
                      )}
                    </div>

                    {isExpanded && subItems && (
                      <div className="mt-1 mb-2 ml-3 pl-3 border-l-2 border-[#e5e5e5] flex flex-col space-y-0.5">
                        {subItems.map((d) =>
                          d.to ? (
                            <NavLink
                              key={`${d.label}-${d.to}`}
                              to={d.to}
                              onClick={() => {
                                setOpen(false);
                                setMobileDropdown(null);
                              }}
                              className={({ isActive }) =>
                                `px-3 py-2 rounded-md text-sm font-medium block transition-colors ${
                                  isActive
                                    ? "text-[#e63847] bg-[#fff5f6]"
                                    : "text-[#666] hover:text-[#e63847] hover:bg-[#f7f7f7]"
                                }`
                              }
                            >
                              {d.label}
                            </NavLink>
                          ) : (
                            <a
                              key={d.label}
                              href={d.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => {
                                setOpen(false);
                                setMobileDropdown(null);
                              }}
                              className="px-3 py-2 rounded-md text-sm font-medium block text-[#666] hover:text-[#e63847] hover:bg-[#f7f7f7] transition-colors"
                            >
                              {d.label}
                            </a>
                          )
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              <div className="pt-3 border-t border-[#e5e5e5]">
                <Button
                  to={navbar.applyBtnLink || "/contact"}
                  onClick={() => {
                    setOpen(false);
                    setMobileDropdown(null);
                  }}
                  className="w-full justify-center"
                >
                  {navbar.applyBtnText || "Contact Us"}
                </Button>
              </div>
            </nav>
          </div>
        )}
      </header>
    </div>
  );
}
