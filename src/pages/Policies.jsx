import { useState, useEffect } from "react";
import { FileText, Download, Eye, Info } from "lucide-react";
import { PageHero, Card, Button, Modal, Alert } from "../components/ui";
import { getPolicyDetails } from "../data/policyContent";
import useSeo from "../hooks/useSeo";

export default function Policies() {
  useSeo("Policies | Ramaiah Capital", "Access Ramaiah Capital policy documents including Privacy Policy, Fair Practices Code, Grievance Redressal Policy and KYC Policy.");
  const [active, setActive] = useState(null);
  const [policyDetails, setPolicyDetails] = useState(() => getPolicyDetails());

  // Reload policies when content updates
  useEffect(() => {
    const handleContentUpdate = () => {
      setPolicyDetails(getPolicyDetails());
    };
    
    window.addEventListener('contentUpdated', handleContentUpdate);
    window.addEventListener('storage', handleContentUpdate);
    
    return () => {
      window.removeEventListener('contentUpdated', handleContentUpdate);
      window.removeEventListener('storage', handleContentUpdate);
    };
  }, []);

  return (
    <>
      <PageHero title="Policies & Disclosures" subtitle="Transparency is central to how we operate. Our policy documents will be published here." crumbs={[{ label: "Policies" }]} />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <Alert tone="info" title="Note">
          Select a policy below to view the full document.
        </Alert>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {policyDetails.map((p) => {
            const title = p.title || p.label || "Policy";
            const summary = p.summary || p.desc || "";
            return (
              <Card key={p.slug || title} className="p-6 flex flex-col">
                <FileText className="h-6 w-6 text-[#e63847]" />
                <h2 className="mt-4 font-semibold text-[#171717] leading-snug">{title}</h2>
                <p className="mt-2 text-sm text-[#666] leading-relaxed flex-1">{summary}</p>
                <div className="mt-5 flex gap-2">
                  <Button size="sm" variant="secondary" to={p.slug ? `/policies/${p.slug}` : undefined} onClick={p.slug ? undefined : () => setActive({ name: title, desc: summary })}><Eye className="h-4 w-4" /> View</Button>
                  <Button size="sm" to={p.slug ? `/policies/${p.slug}` : undefined} onClick={p.slug ? undefined : () => setActive({ name: title, desc: summary })}><Download className="h-4 w-4" /> PDF</Button>
                </div>
              </Card>
            );
          })}
        </div>

        <Card className="mt-10 p-6 flex gap-4 bg-[#f7f7f7]" hover={false}>
          <Info className="h-6 w-6 text-[#e63847] shrink-0" />
          <p className="text-sm text-[#666] leading-relaxed">
            Ramaiah Capital is committed to fair practices, responsible lending and clear communication. Once official
            documents are provided, each card above will link to the corresponding signed PDF.
          </p>
        </Card>
      </section>

      <Modal open={!!active} onClose={() => setActive(null)} title={active?.name}>
        <p className="text-sm text-[#666] leading-relaxed">{active?.desc}</p>
        <div className="mt-4 rounded-lg border border-dashed border-[#e5e5e5] bg-[#f7f7f7] p-8 text-center">
          <FileText className="h-8 w-8 text-[#e63847] mx-auto" />
          <p className="mt-3 font-semibold text-[#171717]">[Official Policy PDF]</p>
          <p className="mt-1 text-sm text-[#666]">The official document for “{active?.name}” will appear here once uploaded.</p>
        </div>
      </Modal>
    </>
  );
}
