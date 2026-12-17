import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { PageHero, Field, Button, Card, Alert } from "../components/ui";
import { loginUser } from "../services/customerService";
import useSeo from "../hooks/useSeo";

const empty = { email: "", password: "" };

export default function Login() {
  useSeo("Customer Login | Ramaiah Capital", "Login to your Ramaiah Capital customer account to apply for a loan.", { noIndex: true });
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const navigate = useNavigate();

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = "Enter a valid email address";
    if (!form.password) e.password = "Password is required";
    setErrors(e);
    setApiError("");
    if (Object.keys(e).length) return;
    const res = await loginUser(form.email.trim(), form.password);
    if (!res.ok) {
      setApiError(res.error);
      return;
    }
    navigate("/contact");
  };

  const Err = ({ k }) => (errors[k] ? <p className="mt-1 text-xs text-[#e63847]">{errors[k]}</p> : null);

  return (
    <>
      <PageHero title="Customer Login" subtitle="Login with your registered email address and password to apply for a loan." crumbs={[{ label: "Customer Login" }]} />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="mx-auto max-w-md">
          {apiError && (
            <div className="mb-5">
              <Alert tone="info" title="Unable to login" onClose={() => setApiError("")}>
                <p className="mt-1 text-[#171717]">{apiError}</p>
              </Alert>
            </div>
          )}

          <Card className="p-6 md:p-8" hover={false}>
            <form onSubmit={submit} noValidate className="grid gap-5">
              <div>
                <Field label="Email Address" name="email" type="email" required value={form.email} onChange={set} placeholder="you@example.com" />
                <Err k="email" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="sr-only">Password</span>
                  <Link
                    to="/forgot-password"
                    className="ml-auto text-xs font-semibold text-[#e63847] hover:underline"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <Field label="Password" name="password" type="password" required value={form.password} onChange={set} placeholder="Enter your password" />
                <Err k="password" />
              </div>
              <Button type="submit" className="w-full">Login</Button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#e5e5e5] text-center">
              <p className="text-sm text-[#666]">
                Haven&apos;t created an account yet?{" "}
                <Link to="/customer-register" className="inline-flex items-center gap-1 font-semibold text-[#e63847] hover:underline">
                  <UserPlus className="h-4 w-4" /> Register
                </Link>
              </p>
              <p className="mt-3 text-xs text-[#666]">
                Staff member? <Link to="/admin/login" className="font-medium text-[#666] underline hover:text-[#171717]">Staff / Admin login</Link>
              </p>
            </div>
          </Card>
        </div>
      </section>
    </>
  );
}
