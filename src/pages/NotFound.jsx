import { Button } from "../components/ui";
import useSeo from "../hooks/useSeo";

export default function NotFound() {
  useSeo("Page Not Found | Ramaiah Capital");
  return (
    <section className="mx-auto max-w-3xl px-4 py-28 text-center">
      <p className="text-6xl font-bold text-[#e63847]">404</p>
      <h1 className="mt-4 text-2xl font-bold text-[#171717]">Page not found</h1>
      <p className="mt-2 text-[#666]">The page you are looking for doesn't exist or has been moved.</p>
      <div className="mt-7 flex justify-center gap-3"><Button to="/">Back to Home</Button><Button to="/products" variant="secondary">View Products</Button></div>
    </section>
  );
}
