import { useState } from "react";
import { FileText, Download, Eye } from "lucide-react";
import { PageHero, Button, Modal, Alert } from "../components/ui";
import { downloads, downloadFiles } from "../data/policyData";
import useSeo from "../hooks/useSeo";

const actionClass =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[#e63847]/30";

export default function Downloads() {
  useSeo("Download Center | Ramaiah Capital", "Download Ramaiah Capital forms, policy documents, brochures and customer notices.");
  const [active, setActive] = useState(null);

  const findFile = (name) => downloadFiles.find(f => f.name === name);

  return (
    <>
      <PageHero title="Download Center" subtitle="Forms available to view and download in one place." crumbs={[{ label: "Download" }]} />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <Alert tone="info" title="Note">
          Available forms can be viewed or downloaded below.
        </Alert>

        {downloads.map((group) => (
          <div key={group.category}>
            <h2 className="text-xl font-bold text-[#171717]">{group.category}</h2>
            <div className="mt-4 overflow-hidden rounded-xl border border-[#e5e5e5]">
              {group.items.map((item, i) => {
                const file = findFile(item);
                return (
                  <div key={item} className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 md:px-5 ${i ? "border-t border-[#e5e5e5]" : ""} bg-white hover:bg-[#f7f7f7] transition`}>
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-[#e63847] shrink-0" />
                      <div>
                        <p className="font-medium text-[#171717] text-sm">{item}</p>
                        <p className="text-xs text-[#666]">
                          {file ? `PDF • ${file.size}` : "PDF • Available soon"}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {file ? (
                        <>
                          <a
                            href={file.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`${actionClass} border border-[#e63847] text-[#e63847] hover:bg-[#e63847] hover:text-white`}
                          >
                            <Eye className="h-4 w-4" /> View
                          </a>
                          <a
                            href={file.href}
                            download={file.name}
                            className={`${actionClass} bg-[#e63847] text-white hover:bg-[#c4303c]`}
                          >
                            <Download className="h-4 w-4" /> Download
                          </a>
                        </>
                      ) : (
                        <>
                          <Button size="sm" variant="secondary" onClick={() => setActive(item)}>
                            <Eye className="h-4 w-4" /> View
                          </Button>
                          <Button size="sm" onClick={() => setActive(item)}>
                            <Download className="h-4 w-4" /> Download
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      <Modal open={!!active} onClose={() => setActive(null)} title={active}>
        <div className="rounded-lg border border-dashed border-[#e5e5e5] bg-[#f7f7f7] p-8 text-center">
          <FileText className="h-8 w-8 text-[#e63847] mx-auto" />
          <p className="mt-3 font-semibold text-[#171717]">Document not uploaded yet</p>
          <p className="mt-1 text-sm text-[#666]">“{active}” will be available for download once uploaded by Ramaiah Capital.</p>
        </div>
      </Modal>
    </>
  );
}
