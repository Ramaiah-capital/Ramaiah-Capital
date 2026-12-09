import { useState, useEffect } from "react";
import { PageHero, Card, Button, Alert } from "../components/ui";
import {
  getApplications, getContacts, getComplaints, getPartnerEnquiries, getCareerApplications, clearAll,
} from "../services/customerService";
import useSeo from "../hooks/useSeo";

const Table = ({ rows, cols }) => {
  if (!rows.length) return <p className="text-sm text-[#666] p-5">No records yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="bg-[#f7f7f7] text-left text-xs uppercase tracking-wider text-[#666]">
          <tr>{cols.map((c) => <th key={c.key} className="px-4 py-3 whitespace-nowrap font-semibold">{c.label}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-[#e5e5e5]">
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-[#f7f7f7]">
              {cols.map((c) => <td key={c.key} className="px-4 py-3 whitespace-nowrap text-[#171717]">{String(r[c.key] ?? "—")}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default function DemoDashboard() {
  useSeo("Demo Dashboard | Ramaiah Capital", "Reporting dashboard showing records stored in the Supabase database.");
  const [, force] = useState(0);
  useEffect(() => {
    const refresh = () => force((value) => value + 1);
    window.addEventListener('contentUpdated', refresh);
    return () => window.removeEventListener('contentUpdated', refresh);
  }, []);
  const apps = getApplications();
  const contacts = getContacts();
  const complaints = getComplaints();
  const partners = getPartnerEnquiries();
  const careers = getCareerApplications();

  const date = (d) => new Date(d).toLocaleDateString("en-IN");

  const sections = [
    { title: "Loan Applications", rows: apps.map((a) => ({ ...a, createdAt: date(a.createdAt) })), cols: [{ key: "reference", label: "Reference" }, { key: "fullName", label: "Name" }, { key: "loanProduct", label: "Product" }, { key: "loanAmount", label: "Amount" }, { key: "city", label: "City" }, { key: "createdAt", label: "Date" }] },
    { title: "Complaints", rows: complaints.map((a) => ({ ...a, createdAt: date(a.createdAt) })), cols: [{ key: "reference", label: "Reference" }, { key: "name", label: "Name" }, { key: "category", label: "Category" }, { key: "product", label: "Product" }, { key: "createdAt", label: "Date" }] },
    { title: "Contact Enquiries", rows: contacts.map((a) => ({ ...a, createdAt: date(a.createdAt) })), cols: [{ key: "name", label: "Name" }, { key: "email", label: "Email" }, { key: "subject", label: "Subject" }, { key: "createdAt", label: "Date" }] },
    { title: "Partner Enquiries", rows: partners.map((a) => ({ ...a, createdAt: date(a.createdAt) })), cols: [{ key: "organization", label: "Organization" }, { key: "contactPerson", label: "Contact" }, { key: "partnershipType", label: "Type" }, { key: "createdAt", label: "Date" }] },
    { title: "Career Applications", rows: careers.map((a) => ({ ...a, createdAt: date(a.createdAt) })), cols: [{ key: "name", label: "Name" }, { key: "position", label: "Position" }, { key: "email", label: "Email" }, { key: "resumeName", label: "Resume" }, { key: "createdAt", label: "Date" }] },
  ];

  const stats = [
    ["Total Applications", apps.length],
    ["Total Complaints", complaints.length],
    ["Total Enquiries", contacts.length + partners.length],
    ["Career Applications", careers.length],
  ];

  return (
    <>
      <PageHero title="Demo Dashboard — Supabase Data" subtitle="This page shows records stored in the Supabase database. It is a frontend demonstration only and is not a secure production admin panel." crumbs={[{ label: "Demo Dashboard" }]} />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <Alert tone="info" title="Demo Dashboard — Supabase Data">
          Data shown here is read from the shared Supabase database and is visible to the admin panel.
        </Alert>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map(([k, v]) => (
            <Card key={k} className="p-6"><p className="text-sm text-[#666]">{k}</p><p className="mt-2 text-3xl font-bold text-[#e63847]">{v}</p></Card>
          ))}
        </div>

        {sections.map((s) => (
          <div key={s.title}>
            <h2 className="text-xl font-bold text-[#171717] mb-3">{s.title}</h2>
            <Card className="overflow-hidden" hover={false}><Table rows={s.rows} cols={s.cols} /></Card>
          </div>
        ))}

        <Button variant="secondary" onClick={() => { clearAll(); force((n) => n + 1); }}>Clear All Demo Data</Button>
      </section>
    </>
  );
}
