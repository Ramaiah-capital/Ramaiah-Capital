import { useParams, Link } from "react-router-dom";
import { FileText, ArrowLeft } from "lucide-react";
import { PageHero, Button, Card } from "../components/ui";
import useSeo from "../hooks/useSeo";
import { getPolicyDetails } from "../data/policyContent";
import { useState, useEffect } from "react";

function Content({ content }) {
  const blocks = content.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="space-y-5">
      {blocks.map((block, i) => (
        <p key={i} className="text-[15px] leading-7 text-[#333]">
          {block}
        </p>
      ))}
    </div>
  );
}

function SectionContent({ sections }) {
  if (!sections || sections.length === 0) {
    return <p className="text-[15px] text-gray-500 italic">No content available.</p>;
  }

  return (
    <div className="space-y-6">
      {sections.map((section, idx) => {
        if (section.type === 'heading') {
          return (
            <h2 key={idx} className="text-xl font-bold text-[#171717] mt-8 first:mt-0">
              {section.content}
            </h2>
          );
        }
        
        if (section.type === 'paragraph') {
          return (
            <p key={idx} className="text-[15px] leading-7 text-[#333]">
              {section.content}
            </p>
          );
        }
        
        if (section.type === 'bulletList') {
          return (
            <ul key={idx} className="list-disc list-outside ml-6 space-y-2">
              {(section.items || []).map((item, iIdx) => (
                <li key={iIdx} className="text-[15px] leading-7 text-[#333] pl-2">
                  {item}
                </li>
              ))}
            </ul>
          );
        }
        
        if (section.type === 'numberedList') {
          return (
            <ol key={idx} className="list-decimal list-outside ml-6 space-y-2">
              {(section.items || []).map((item, iIdx) => (
                <li key={iIdx} className="text-[15px] leading-7 text-[#333] pl-2">
                  {item}
                </li>
              ))}
            </ol>
          );
        }
        
        return null;
      })}
    </div>
  );
}

export default function PolicyDetail() {
  const { slug } = useParams();
  const [policyDetails, setPolicyDetails] = useState(() => getPolicyDetails());
  const policy = policyDetails.find((p) => p.slug === slug);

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

  useSeo(
    policy ? `${policy.title} | Ramaiah Capital` : "Policy | Ramaiah Capital",
    policy?.summary || "Ramaiah Capital policy document."
  );

  if (!policy) {
    return (
      <>
        <PageHero title="Policy Not Found" subtitle="The policy document you are looking for does not exist." crumbs={[{ label: "Policies", to: "/policies" }]} />
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <Button to="/policies"><ArrowLeft className="h-4 w-4" /> Back to Policies</Button>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHero title={policy.title} subtitle={policy.summary} crumbs={[{ label: "Policies", to: "/policies" }, { label: policy.title }]} />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <Card className="p-6 md:p-10" hover={false}>
            <div className="flex flex-wrap items-center gap-3 border-b border-[#e5e5e5] pb-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e63847]/10">
                <FileText className="h-5 w-5 text-[#e63847]" />
              </span>
              <div>
                <p className="font-semibold text-[#171717]">{policy.title}</p>
                <p className="text-xs text-[#666]">Ramaiah Capital Private Limited</p>
              </div>
            </div>
            <div className="mt-6">
              {policy.sections ? (
                <SectionContent sections={policy.sections} />
              ) : (
                <Content content={policy.content} />
              )}
            </div>
        </Card>
      </section>
    </>
  );
}
