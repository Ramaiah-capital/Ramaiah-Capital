import { useState } from "react";
import { MapPin, Phone, Mail, Send, Loader2 } from "lucide-react";
import { PageHero, Field, Button, Card, SubmissionSuccess } from "../components/ui";
import { submitContact } from "../services/customerService";
import useSeo from "../hooks/useSeo";
import { useContent } from "../hooks/useContent";

const empty = { name: "", email: "", subject: "", message: "" };

export default function Contact() {
  useSeo("Contact Ramaiah Capital", "Get in touch with Ramaiah Capital for loan enquiries, customer support and service requests.");
  
  // Get dynamic content
  const { companyInfo } = useContent();
  
  const [form, setForm] = useState(empty);
  const [err, setErr] = useState({});
  const [ok, setOk] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const x = {};
    if (!form.name.trim()) x.name = "Name is required";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) x.email = "Valid email required";
    if (!form.subject.trim()) x.subject = "Subject is required";
    if (!form.message.trim()) x.message = "Please tell us how we can help";
    setErr(x);
    if (Object.keys(x).length) return;
    setSubmitting(true);
    try {
      await submitContact(form);
      setForm(empty);
      setOk(true);
    } finally {
      setSubmitting(false);
    }
  };
  const E = ({ k }) => (err[k] ? <p className="mt-1 text-xs text-[#e63847]">{err[k]}</p> : null);

  const info = [
    { Icon: MapPin, t: "Address", v: companyInfo.address },
    { Icon: Phone, t: "Phone", v: companyInfo.phone },
    { Icon: Mail, t: "Email", v: companyInfo.email },
  ];

  return (
    <>
      <PageHero title="Contact Us" subtitle="Please feel free to contact us if you have any further questions/enquiry." crumbs={[{ label: "Contact Us" }]} />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 grid lg:grid-cols-2 gap-10 items-start">
        <div>
          <h2 className="text-2xl font-bold text-[#171717] flex items-center gap-3">
            <span className="h-8 w-1.5 bg-[#e63847] rounded-full shrink-0" />
            Get in Touch
          </h2>
          <p className="mt-4 text-[#666] leading-relaxed">
            Please feel free to contact us if you have any further questions/enquiry. Our team is happy to help with
            product information, application queries and service requests.
          </p>
          <div className="mt-8 space-y-4">
            {info.map(({ Icon, t, v }) => (
              <Card key={t} className="p-5 flex gap-4">
                <div className="h-11 w-11 rounded-lg bg-[#e63847]/8 flex items-center justify-center shrink-0"><Icon className="h-5 w-5 text-[#e63847]" /></div>
                <div>
                  <h3 className="font-semibold text-[#171717] text-sm">{t}</h3>
                  <p className="text-sm text-[#666] mt-0.5 leading-relaxed break-words">{v}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>

        <div>
          <Card className="p-6 md:p-8" hover={false}>
            {ok ? (
              <SubmissionSuccess
                title="Thank you for reaching out!"
                message="Your enquiry has been recorded. Our team will respond using the contact details you provided."
                actionLabel="Send Another Message"
                onReset={() => setOk(false)}
              />
            ) : (
              <>
                <h2 className="text-lg font-semibold mb-5">Send us a message</h2>
                <form onSubmit={submit} noValidate className="grid gap-5">
                  <div><Field label="Name" name="name" required value={form.name} onChange={set} placeholder="Enter your name" /><E k="name" /></div>
                  <div><Field label="Email Id" name="email" type="email" required value={form.email} onChange={set} placeholder="you@example.com" /><E k="email" /></div>
                  <div><Field label="Subject" name="subject" required value={form.subject} onChange={set} placeholder="Subject of your enquiry" /><E k="subject" /></div>
                  <div><Field label="How may I help you?" name="message" as="textarea" required value={form.message} onChange={set} placeholder="Write your query or message here" /><E k="message" /></div>
                  <div>
                    <Button type="submit" disabled={submitting} className="w-full">
                      {submitting ? (
                        <><Loader2 className="h-4 w-4 animate-spin" /> Sending...</>
                      ) : (
                        <><Send className="h-4 w-4" /> Send Message</>
                      )}
                    </Button>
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
