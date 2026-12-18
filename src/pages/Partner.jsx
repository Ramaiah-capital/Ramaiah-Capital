import { useState } from "react";
import { Building2, Users, Handshake, Network, Landmark, Loader2 } from "lucide-react";
import { PageHero, Card, Field, Button, SectionHeader, SubmissionSuccess } from "../components/ui";
import { submitPartnerEnquiry } from "../services/customerService";
import useSeo from "../hooks/useSeo";

const categories = [
  { Icon: Building2, t: "Corporate Partners", d: "Organisations looking to offer financial solutions to their workforce." },
  { Icon: Users, t: "Employers", d: "Employers enabling salary advance and employee loan facilities." },
  { Icon: Handshake, t: "Business Partners", d: "Businesses seeking structured financing collaborations." },
  { Icon: Network, t: "Channel Partners", d: "Agents and DSAs sourcing customers for our loan products." },
  { Icon: Landmark, t: "Financial / Service Partners", d: "Service providers supporting lending operations and technology." },
];

const empty = { organization: "", contactPerson: "", email: "", phone: "", partnershipType: "", message: "" };

export default function Partner() {
  useSeo("Partner With Us | Ramaiah Capital", "Explore partnership opportunities with Ramaiah Capital for corporates, employers, channel partners and service providers.");
  const [form, setForm] = useState(empty);
  const [err, setErr] = useState({});
  const [ok, setOk] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const x = {};
    if (!form.organization.trim()) x.organization = "Organization name is required";
    if (!form.contactPerson.trim()) x.contactPerson = "Contact person is required";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) x.email = "Valid email required";
    if (!/^[6-9]\d{9}$/.test(form.phone)) x.phone = "Valid 10-digit phone required";
    if (!form.partnershipType) x.partnershipType = "Select a partnership type";
    setErr(x);
    if (Object.keys(x).length) return;
    setSubmitting(true);
    try {
      await submitPartnerEnquiry(form);
      setForm(empty);
      setOk(true);
    } finally {
      setSubmitting(false);
    }
  };
  const E = ({ k }) => (err[k] ? <p className="mt-1 text-xs text-[#e63847]">{err[k]}</p> : null);

  return (
    <>
      <PageHero title="Partner With Us" subtitle="Collaborate with Ramaiah Capital to extend accessible financial solutions to more customers." crumbs={[{ label: "Partner With Us" }]} />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <SectionHeader eyebrow="Partnership" title="Partnership Categories" />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map(({ Icon, t, d }) => (
            <Card key={t} className="p-6"><Icon className="h-6 w-6 text-[#e63847]" /><h3 className="mt-4 font-semibold">{t}</h3><p className="mt-2 text-sm text-[#666] leading-relaxed">{d}</p></Card>
          ))}
        </div>
      </section>

      <section className="bg-[#f7f7f7] border-t border-[#e5e5e5]">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-14">
          <Card className="p-6 md:p-8" hover={false}>
            {ok ? (
              <SubmissionSuccess
                title="Partnership enquiry submitted!"
                message="Thank you for your interest. Our partnerships team will review your enquiry and get in touch."
                actionLabel="Submit Another Enquiry"
                onReset={() => setOk(false)}
              />
            ) : (
              <>
                <h2 className="text-lg font-semibold">Partnership Enquiry</h2>
                <form onSubmit={submit} noValidate className="mt-5 grid sm:grid-cols-2 gap-5">
                  <div><Field label="Organization Name" name="organization" required value={form.organization} onChange={set} /><E k="organization" /></div>
                  <div><Field label="Contact Person" name="contactPerson" required value={form.contactPerson} onChange={set} /><E k="contactPerson" /></div>
                  <div><Field label="Email" name="email" type="email" required value={form.email} onChange={set} /><E k="email" /></div>
                  <div><Field label="Phone" name="phone" required value={form.phone} onChange={set} inputMode="numeric" /><E k="phone" /></div>
                  <div className="sm:col-span-2"><Field label="Partnership Type" name="partnershipType" as="select" required value={form.partnershipType} onChange={set} options={categories.map((c) => c.t)} /><E k="partnershipType" /></div>
                  <Field className="sm:col-span-2" label="Message" name="message" as="textarea" value={form.message} onChange={set} />
                  <div className="sm:col-span-2 flex gap-3">
                    <Button type="submit" disabled={submitting}>
                      {submitting ? (
                        <><Loader2 className="h-4 w-4 animate-spin" /> Submitting...</>
                      ) : (
                        "Submit Enquiry"
                      )}
                    </Button>
                    <Button type="button" variant="secondary" disabled={submitting} onClick={() => setForm(empty)}>Reset</Button>
                  </div>
                </form>
              </>
            )}
          </Card>
        </div>
      </section>
    </>
  );
}
