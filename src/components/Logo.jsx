import { Link } from "react-router-dom";

export default function Logo({ dark = false, className = "" }) {
  return (
    <Link to="/" className={`flex items-center gap-2.5 shrink-0 ${className}`} aria-label="Ramaiah Capital home">
      <img
        src="/images/logo.png"
        alt="Ramaiah Capital logo"
        className="h-14 w-auto object-contain sm:h-16"
      />
    </Link>
  );
}
