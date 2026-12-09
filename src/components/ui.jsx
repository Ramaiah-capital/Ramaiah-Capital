import { Link } from "react-router-dom";
import { ChevronRight, ChevronDown, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function Button({ as = "button", to, variant = "primary", size = "md", className = "", children, ...rest }) {
  const base =
    "inline-flex items-center justify-center gap-2 font-semibold rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#e63847]/30 disabled:opacity-60";
  const sizes = { sm: "px-4 py-2 text-sm", md: "px-5 py-3 text-sm", lg: "px-7 py-3.5 text-base" };
  const variants = {
    primary: "bg-[#e63847] text-white hover:bg-[#c4303c] shadow-sm hover:shadow-md",
    secondary: "bg-white text-[#e63847] border border-[#e63847] hover:bg-[#e63847]/5",
    dark: "bg-[#171717] text-white hover:bg-black",
    ghost: "text-[#171717] hover:text-[#e63847]",
  };
  const cls = `${base} ${sizes[size]} ${variants[variant]} ${className}`;
  if (to) return <Link to={to} className={cls} {...rest}>{children}</Link>;
  const Tag = as;
  return <Tag className={cls} {...rest}>{children}</Tag>;
}

export function SectionHeader({ eyebrow, title, subtitle, center = true, className = "" }) {
  return (
    <div className={`${center ? "text-center mx-auto max-w-2xl" : "max-w-2xl"} ${className}`}>
      {eyebrow && (
        <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#e63847]">
          <span className="h-px w-6 bg-[#e63847]" />
          {eyebrow}
        </span>
      )}
      <h2 className="mt-3 text-3xl md:text-[2.35rem] leading-tight font-bold text-[#171717]">{title}</h2>
      {subtitle && <p className="mt-3 text-[#666666] text-base md:text-[17px] leading-relaxed">{subtitle}</p>}
    </div>
  );
}

export function Card({ className = "", children, hover = true }) {
  return (
    <div
      className={`bg-white border border-[#e5e5e5] rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.04)] ${
        hover ? "transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 hover:border-[#e63847]/40" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function Breadcrumb({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-[#666666]">
      <Link to="/" className="hover:text-[#e63847]">Home</Link>
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-1">
          <ChevronRight className="h-3.5 w-3.5" />
          {it.to ? <Link to={it.to} className="hover:text-[#e63847]">{it.label}</Link> : <span className="text-[#171717] font-medium">{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export function PageHero({ title, subtitle, crumbs, compact = false }) {
  return (
    <header className="relative bg-[#f7f7f7] border-b border-[#e5e5e5] overflow-hidden">
      <div className="absolute -top-24 -right-16 h-64 w-64 rounded-full bg-[#e63847]/5" />
      <div className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative ${
        compact ? 'py-5 md:py-6' : 'py-6 md:py-8'
      }`}>
        {crumbs && <Breadcrumb items={crumbs} />}
        <h1 className={`text-2xl sm:text-3xl md:text-[2.25rem] font-bold tracking-tight text-[#171717] ${
          compact ? 'mt-1.5' : 'mt-2'
        }`}>{title}</h1>
        {subtitle && (
          <p className={`max-w-3xl text-[#666666] text-sm md:text-base leading-relaxed ${
            compact ? 'mt-1.5' : 'mt-2'
          }`}>{subtitle}</p>
        )}
        <div className={`h-1 w-14 bg-[#e63847] rounded-full ${compact ? 'mt-3' : 'mt-3.5'}`} />
      </div>
    </header>
  );
}

export function Field({ label, name, type = "text", as, options, required, className = "", ...rest }) {
  const cls =
    "w-full rounded-lg border border-[#e5e5e5] bg-white px-3.5 py-2.5 text-sm text-[#171717] placeholder:text-[#999] focus:border-[#e63847] focus:outline-none focus:ring-2 focus:ring-[#e63847]/15 transition";
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium text-[#171717]">
        {label} {required && <span className="text-[#e63847]">*</span>}
      </span>
      {as === "textarea" ? (
        <textarea name={name} rows={4} className={cls} {...rest} />
      ) : as === "select" ? (
        <select name={name} className={cls} {...rest}>
          <option value="">Select…</option>
          {options?.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      ) : (
        <input name={name} type={type} className={cls} {...rest} />
      )}
    </label>
  );
}

export function Alert({ tone = "success", title, children, onClose }) {
  const tones = {
    success: "bg-[#f7f7f7] border-[#e63847]/30",
    info: "bg-[#f7f7f7] border-[#e5e5e5]",
  };
  return (
    <div className={`relative rounded-xl border p-4 md:p-5 ${tones[tone]}`} role="status">
      {onClose && (
        <button onClick={onClose} className="absolute right-3 top-3 text-[#666]" aria-label="Close">
          <X className="h-4 w-4" />
        </button>
      )}
      {title && <p className="font-semibold text-[#171717]">{title}</p>}
      <div className="text-sm text-[#666666] mt-1">{children}</div>
    </div>
  );
}

export function Accordion({ items }) {
  const [open, setOpen] = useState(null);
  return (
    <div className="divide-y divide-[#e5e5e5] rounded-xl border border-[#e5e5e5] bg-white overflow-hidden">
      {items.map((it, i) => (
        <div key={i}>
          <button
            onClick={() => setOpen(open === i ? null : i)}
            className="flex w-full items-center justify-between gap-4 px-4 md:px-5 py-4 text-left hover:bg-[#f7f7f7] transition"
            aria-expanded={open === i}
          >
            <span className="font-medium text-[#171717] text-[15px]">{it.q}</span>
            <ChevronDown className={`h-4 w-4 shrink-0 text-[#e63847] transition-transform ${open === i ? "rotate-180" : ""}`} />
          </button>
          {open === i && <p className="px-4 md:px-5 pb-5 -mt-1 text-sm leading-relaxed text-[#666666] whitespace-pre-line">{it.a}</p>}
        </div>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, showClose = true, wide = false, closeOnBackdrop = true }) {
  useEffect(() => {
    const fn = (e) => e.key === "Escape" && closeOnBackdrop && onClose?.();
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [onClose, closeOnBackdrop]);
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60"
      onClick={closeOnBackdrop ? onClose : undefined}
    >
      <div
        className={`w-full rounded-xl bg-white max-h-[90vh] flex flex-col overflow-hidden ${wide ? 'max-w-5xl' : 'max-w-2xl'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white border-b border-[#eeeeee] px-5 py-4 md:px-6 flex items-center justify-between gap-4 shrink-0">
          <h3 className="text-lg font-semibold text-[#171717]">{title}</h3>
          {showClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg p-1 text-[#666] hover:bg-gray-100 hover:text-[#171717] transition-colors shrink-0"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
        <div className="p-5 md:p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function Reveal({ children, className = "" }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ob = new IntersectionObserver(
      ([e]) => e.isIntersecting && (setSeen(true), ob.disconnect()),
      { threshold: 0.12 }
    );
    ob.observe(el);
    return () => ob.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal ${seen ? "in-view" : ""} ${className}`}>
      {children}
    </div>
  );
}

export const inr = (n) =>
  "₹" + Math.round(n || 0).toLocaleString("en-IN");

export function SubmissionSuccess({ title, message, reference, actionLabel = "Submit Another", onReset }) {
  return (
    <div className="py-8 px-4 text-center">
      <div className="rc-success-icon mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-50 border border-green-200">
        <svg
          viewBox="0 0 24 24"
          className="h-11 w-11 text-green-600"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h3 className="mt-5 text-xl font-bold text-[#171717]">{title}</h3>
      {reference && (
        <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#f7f7f7] border border-[#e5e5e5] px-4 py-1.5 text-sm font-semibold text-[#171717]">
          Reference: <span className="text-[#e63847]">{reference}</span>
        </p>
      )}
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#666666]">{message}</p>
      {onReset && (
        <Button type="button" variant="secondary" className="mt-6" onClick={onReset}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
