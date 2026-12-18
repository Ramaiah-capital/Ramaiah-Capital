import { useEffect, useMemo, useState } from "react";
import { Info, Loader2 } from "lucide-react";
import { PageHero, Card, Field, Button, SubmissionSuccess } from "../components/ui";
import { submitComplaint } from "../services/customerService";
import useSeo from "../hooks/useSeo";
import { useContent } from "../hooks/useContent";
import { supabase, isSupabaseConfigured } from "../services/supabase";
import { setCached, notifyUpdate } from "../services/dataCache";

const empty = { name: "", mobile: "", email: "", product: "", category: "", description: "", contactMethod: "" };
const categories = ["Loan Application", "Repayment", "Service", "Documentation", "Staff Behaviour", "Other"];

export default function Complaints() {
  useSeo("Complaints & Grievance Redressal | Ramaiah Capital", "Register a complaint with Ramaiah Capital and receive a reference number for your grievance.");
  // Live Supabase-backed grievance details, company info, and loan products.
  const { grievanceRedressal, loanProducts } = useContent();

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;
    supabase
      .from("site_content")
      .select("key,data")
      .in("key", ["loanProducts", "grievanceRedressal", "companyInfo"])
      .then(({ data, error }) => {
        if (!active || error || !Array.isArray(data)) return;
        for (const row of data) {
          if (row?.key) setCached(row.key, row.data);
        }
        notifyUpdate();
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Show only actual loan products (including those inside master products), never master products themselves.
  const productOptions = useMemo(
    () => [
      ...loanProducts
        .filter((p) => !p.isMaster && p.name)
        .map((p) => p.name),
      "Not applicable",
    ],
    [loanProducts]
  );
  const [form, setForm] = useState(empty);
  const [err, setErr] = useState({});
  const [ref, setRef] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const x = {};
    if (!form.name.trim()) x.name = "Name is required";
    if (!/^[6-9]\d{9}$/.test(form.mobile)) x.mobile = "Valid 10-digit mobile required";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) x.email = "Valid email required";
    if (!form.category) x.category = "Select a complaint category";
    if (form.description.trim().length < 10) x.description = "Please describe your complaint (min 10 characters)";
    if (!form.contactMethod) x.contactMethod = "Select preferred contact method";
    setErr(x);
    if (Object.keys(x).length) return;
    setSubmitting(true);
    try {
      const saved = await submitComplaint(form);
      setRef(saved.reference);
      setForm(empty);
      window.scrollTo({ top: 200, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  };
  const E = ({ k }) => (err[k] ? <p className="mt-1 text-xs text-[#e63847]">{err[k]}</p> : null);

  return (
    <>
      <PageHero title="We are here to listen." subtitle="If something hasn't met your expectations, our grievance mechanism lets you raise your concern and track it with a reference number." crumbs={[{ label: "Complaints" }]} />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6 md:p-8" hover={false}>
            {ref ? (
              <SubmissionSuccess
                title="Your complaint has been registered!"
                reference={ref}
                message="Please retain this reference number for future correspondence. Our Grievance Redressal team will review your concern."
                actionLabel="Register Another Complaint"
                onReset={() => setRef(null)}
              />
            ) : (
              <>
                <h2 className="text-lg font-semibold">Complaint Registration Form</h2>
                <form onSubmit={submit} noValidate className="mt-5 grid sm:grid-cols-2 gap-5">
                  <div><Field label="Customer Name" name="name" required value={form.name} onChange={set} /><E k="name" /></div>
                  <div><Field label="Mobile Number" name="mobile" required value={form.mobile} onChange={set} inputMode="numeric" /><E k="mobile" /></div>
                  <div><Field label="Email" name="email" type="email" required value={form.email} onChange={set} /><E k="email" /></div>
                  <div><Field label="Loan / Product" name="product" as="select" value={form.product} onChange={set} options={productOptions} /></div>
                  <div><Field label="Complaint Category" name="category" as="select" required value={form.category} onChange={set} options={categories} /><E k="category" /></div>
                  <div><Field label="Preferred Contact Method" name="contactMethod" as="select" required value={form.contactMethod} onChange={set} options={["Phone Call", "Email", "WhatsApp", "SMS"]} /><E k="contactMethod" /></div>
                  <div className="sm:col-span-2"><Field label="Description" name="description" as="textarea" required value={form.description} onChange={set} placeholder="Describe your concern in detail" /><E k="description" /></div>
                  <div className="sm:col-span-2 flex gap-3">
                    <Button type="submit" disabled={submitting}>
                      {submitting ? (
                        <><Loader2 className="h-4 w-4 animate-spin" /> Submitting...</>
                      ) : (
                        "Submit Complaint"
                      )}
                    </Button>
                    <Button type="button" variant="secondary" disabled={submitting} onClick={() => setForm(empty)}>Reset</Button>
                  </div>
                </form>
              </>
            )}
          </Card>
        </div>

        <aside className="space-y-5 h-fit">
          <Card className="p-6 bg-[#f7f7f7]" hover={false}>
            <Info className="h-6 w-6 text-[#e63847]" />
            <h2 className="mt-3 font-semibold">Grievance Redressal</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div><dt className="text-[#666]">Grievance Officer</dt><dd className="font-medium whitespace-pre-line">{grievanceRedressal.officer}</dd></div>
              <div><dt className="text-[#666]">Email</dt><dd className="font-medium">{grievanceRedressal.email}</dd></div>
              <div><dt className="text-[#666]">Phone</dt><dd className="font-medium">{grievanceRedressal.phone}</dd></div>
              <div><dt className="text-[#666]">Resolution Timeline</dt><dd className="font-medium whitespace-pre-line">{grievanceRedressal.resolutionTimeline}</dd></div>
              <div><dt className="text-[#666]">Escalation Process</dt><dd className="font-medium whitespace-pre-line">{grievanceRedressal.escalationProcess}</dd></div>
            </dl>
            {grievanceRedressal.note && (
              <p className="mt-4 text-xs text-[#666] whitespace-pre-line">{grievanceRedressal.note}</p>
            )}
          </Card>
          <Card className="p-6" hover={false}>
            <h2 className="font-semibold">Please note</h2>
            <p className="mt-2 text-sm text-[#666] leading-relaxed whitespace-pre-line">{grievanceRedressal.pleaseNote}</p>
          </Card>
        </aside>
      </section>
    </>
  );
}
