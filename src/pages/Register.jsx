import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { PageHero, Field, Button, Card, Alert } from "../components/ui";
import { registerUser } from "../services/customerService";
import useSeo from "../hooks/useSeo";

const empty = {
  firstName: "", middleName: "", lastName: "", age: "",
  mobile: "", email: "", password: "",
};

const fullNameOf = (form) =>
  [form.firstName, form.middleName, form.lastName].filter(Boolean).join(" ");

export default function Register() {
  useSeo("Customer Registration | Ramaiah Capital", "Create your Ramaiah Capital customer account to apply for a loan.", { noIndex: true });
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [created, setCreated] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const navigate = useNavigate();

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    const e = {};
    if (!form.firstName.trim()) e.firstName = "First name is required";
    if (!form.lastName.trim()) e.lastName = "Last name is required";
    const age = Number(form.age);
    if (!form.age || !Number.isInteger(age) || age < 18 || age > 100)
      e.age = "Enter a valid age between 18 and 100";
    if (!/^[6-9]\d{9}$/.test(form.mobile.trim())) e.mobile = "Enter a valid 10-digit mobile number";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = "Enter a valid email address";
    if (!form.password) e.password = "Password is required";
    else if (form.password.length < 6) e.password = "Password must be at least 6 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setApiError("");
    if (!validate()) return;
    const res = await registerUser({ ...form, name: fullNameOf(form) });
    if (!res.ok) {
      setApiError(res.error);
      return;
    }
    setConfirmation(!!res.requiresConfirmation);
    setCreated(true);
    window.scrollTo({ top: 200, behavior: "smooth" });
  };

  const Err = ({ k }) => (errors[k] ? <p className="mt-1 text-xs text-[#e63847]">{errors[k]}</p> : null);

  return (
    <>
      <PageHero title="Customer Registration" subtitle="Create your account to apply for a loan. Your details are stored securely in our database." crumbs={[{ label: "Customer Registration" }]} />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="mx-auto max-w-2xl">
          {created && (
            <div className="mb-6">
              <Alert
                title={confirmation ? "Check your email to confirm your account" : "Account created successfully"}
                onClose={() => setCreated(false)}
              >
                <p className="flex items-center gap-2 text-[#171717] font-semibold mt-1">
                  <CheckCircle2 className="h-4 w-4 text-[#e63847]" /> Welcome, {fullNameOf(form)}!
                </p>
                {confirmation && (
                  <p className="mt-2 text-sm text-[#171717]">
                    We sent a confirmation link to <strong>{form.email}</strong>. Confirm it, then{" "}
                    <Link to="/customer-login" className="font-semibold text-[#e63847] hover:underline">log in</Link>.
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-3">
                  <Button size="sm" onClick={() => navigate("/contact")}>Contact Us</Button>
                  <Button size="sm" variant="secondary" onClick={() => navigate("/")}>Back to Home</Button>
                </div>
              </Alert>
            </div>
          )}

          {apiError && (
            <div className="mb-5">
              <Alert tone="info" title="Unable to register" onClose={() => setApiError("")}>
                <p className="mt-1 text-[#171717]">{apiError}</p>
              </Alert>
            </div>
          )}

          <Card className="p-6 md:p-8" hover={false}>
            <form onSubmit={submit} noValidate className="grid sm:grid-cols-2 gap-5">
              <div>
                <Field label="First Name" name="firstName" required value={form.firstName} onChange={set} placeholder="Enter your first name" />
                <Err k="firstName" />
              </div>
              <div>
                <Field label="Middle Name" name="middleName" value={form.middleName} onChange={set} placeholder="Enter your middle name (optional)" />
              </div>
              <div>
                <Field label="Last Name" name="lastName" required value={form.lastName} onChange={set} placeholder="Enter your last name" />
                <Err k="lastName" />
              </div>
              <div>
                <Field label="Age" name="age" type="number" required value={form.age} onChange={set} placeholder="Your age" />
                <Err k="age" />
              </div>
              <div>
                <Field label="Phone Number" name="mobile" required value={form.mobile} onChange={set} placeholder="10-digit mobile number" inputMode="numeric" />
                <Err k="mobile" />
              </div>
              <div>
                <Field label="Email Address" name="email" type="email" required value={form.email} onChange={set} placeholder="you@example.com" />
                <Err k="email" />
              </div>
              <div className="sm:col-span-2">
                <Field label="Set Password" name="password" type="password" required value={form.password} onChange={set} placeholder="Create a password (minimum 6 characters)" />
                <Err k="password" />
              </div>

              <div className="sm:col-span-2 pt-1">
                <Button type="submit" className="w-full">Register</Button>
                <p className="mt-3 text-xs text-[#666] text-center">* fields are required</p>
              </div>
            </form>
          </Card>

          <p className="mt-5 text-center text-sm text-[#666]">
            Already registered?{" "}
            <Link to="/customer-login" className="font-semibold text-[#e63847] hover:underline">Login here</Link>
          </p>
        </div>
      </section>
    </>
  );
}
