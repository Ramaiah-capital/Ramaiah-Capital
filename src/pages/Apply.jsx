import { useState } from "react";
import { ShieldCheck, Loader2 } from "lucide-react";
import { PageHero, Field, Button, Card, SubmissionSuccess } from "../components/ui";
import { submitLoanApplicationAsync } from "../services/contentService";
import { getCurrentUser } from "../services/customerService";
import { loanProducts } from "../data/loanProducts";
import useSeo from "../hooks/useSeo";

const empty = {
  fullName: "", mobile: "", email: "", dob: "", employmentType: "", monthlyIncome: "",
  loanAmount: "", loanProduct: "", city: "", state: "", contactMethod: "", message: "",
};

const initialForm = () => {
  const user = getCurrentUser();
  return { ...empty, fullName: user?.name || "", mobile: user?.mobile || "", email: user?.email || "" };
};

export default function Apply() {
  useSeo("Loan Application | Ramaiah Capital", "Submit an online loan application enquiry to Ramaiah Capital. Submission does not constitute final loan approval.");
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = "Full name is required";
    if (!/^[6-9]\d{9}$/.test(form.mobile.trim())) e.mobile = "Enter a valid 10-digit mobile number";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = "Enter a valid email address";
    if (!form.dob) e.dob = "Date of birth is required";
    if (!form.employmentType) e.employmentType = "Select employment type";
    if (!form.loanAmount || Number(form.loanAmount) <= 0) e.loanAmount = "Enter required loan amount";
    if (!form.loanProduct) e.loanProduct = "Select a loan product";
    if (!form.city.trim()) e.city = "City is required";
    if (!form.state.trim()) e.state = "State is required";
    if (!form.contactMethod) e.contactMethod = "Select a preferred contact method";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      // Submit to admin panel and send automatic email notification
      const res = await submitLoanApplicationAsync({
        fullName: form.fullName,
        phone: form.mobile,
        email: form.email,
        dob: form.dob,
        employmentType: form.employmentType,
        monthlyIncome: form.monthlyIncome,
        loanAmount: form.loanAmount,
        loanProduct: form.loanProduct,
        loanPurpose: form.loanProduct, // Using product as purpose
        city: form.city,
        state: form.state,
        address: `${form.city}, ${form.state}`,
        contactMethod: form.contactMethod,
        message: form.message,
      });

      setResult(res.referenceNumber);
      setForm(initialForm());
      window.scrollTo({ top: 200, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  };

  const Err = ({ k }) => (errors[k] ? <p className="mt-1 text-xs text-[#e63847]">{errors[k]}</p> : null);

  return (
    <>
      <PageHero title="Online Loan Application" subtitle="Complete the form below to submit your loan enquiry. Our team will contact you for the next steps." crumbs={[{ label: "Loan Application" }]} />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Card className="p-6 md:p-8" hover={false}>
            {result ? (
              <SubmissionSuccess
                title="Application submitted successfully!"
                reference={result}
                message="Please save this reference number. Submitting this form does not constitute final loan approval. All applications are subject to eligibility, verification and applicable approval processes."
                actionLabel="Submit Another Application"
                onReset={() => setResult(null)}
              />
            ) : (
              <form onSubmit={submit} noValidate className="grid sm:grid-cols-2 gap-5">
              <div><Field label="Full Name" name="fullName" required value={form.fullName} onChange={set} placeholder="Enter your full name" /><Err k="fullName" /></div>
              <div><Field label="Mobile Number" name="mobile" required value={form.mobile} onChange={set} placeholder="10-digit mobile number" inputMode="numeric" /><Err k="mobile" /></div>
              <div><Field label="Email" name="email" type="email" required value={form.email} onChange={set} placeholder="you@example.com" /><Err k="email" /></div>
              <div><Field label="Date of Birth" name="dob" type="date" required value={form.dob} onChange={set} /><Err k="dob" /></div>
              <div><Field label="Employment Type" name="employmentType" as="select" required value={form.employmentType} onChange={set} options={["Salaried", "Self-Employed", "Business Owner", "Employee (Associated Organisation)", "Other"]} /><Err k="employmentType" /></div>
              <div><Field label="Monthly Income (₹)" name="monthlyIncome" type="number" value={form.monthlyIncome} onChange={set} placeholder="Approximate monthly income" /></div>
              <div><Field label="Required Loan Amount (₹)" name="loanAmount" type="number" required value={form.loanAmount} onChange={set} placeholder="e.g. 500000" /><Err k="loanAmount" /></div>
              <div><Field label="Loan Product" name="loanProduct" as="select" required value={form.loanProduct} onChange={set} options={loanProducts.map((p) => p.name)} /><Err k="loanProduct" /></div>
              <div><Field label="City" name="city" required value={form.city} onChange={set} /><Err k="city" /></div>
              <div><Field label="State" name="state" required value={form.state} onChange={set} /><Err k="state" /></div>
              <div className="sm:col-span-2"><Field label="Preferred Contact Method" name="contactMethod" as="select" required value={form.contactMethod} onChange={set} options={["Phone Call", "Email", "WhatsApp", "SMS"]} /><Err k="contactMethod" /></div>
              <Field className="sm:col-span-2" label="Message" name="message" as="textarea" value={form.message} onChange={set} placeholder="Tell us anything else about your requirement" />

              <div className="sm:col-span-2 flex flex-wrap gap-3 pt-2">
                <Button type="submit" disabled={submitting}>
                  {submitting ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Submitting...</>
                  ) : (
                    "Submit Application"
                  )}
                </Button>
                <Button type="button" variant="secondary" disabled={submitting} onClick={() => { setForm(initialForm()); setErrors({}); }}>Reset</Button>
              </div>
            </form>
            )}
          </Card>
        </div>

        <aside className="space-y-5 h-fit">
          <Card className="p-6 bg-[#f7f7f7]" hover={false}>
            <ShieldCheck className="h-6 w-6 text-[#e63847]" />
            <h2 className="mt-3 font-semibold">Your privacy matters</h2>
            <p className="mt-2 text-sm text-[#666] leading-relaxed">
              This is a frontend prototype. Please do not enter Aadhaar, PAN, bank account, card or password details.
              Only the non-sensitive information above is stored locally in your browser.
            </p>
          </Card>
          <Card className="p-6" hover={false}>
            <h2 className="font-semibold">Important disclaimer</h2>
            <p className="mt-2 text-sm text-[#666] leading-relaxed">
              Submitting this form does not constitute final loan approval. All applications are subject to eligibility,
              verification, documentation and applicable approval processes of Ramaiah Capital.
            </p>
          </Card>
        </aside>
      </section>
    </>
  );
}
