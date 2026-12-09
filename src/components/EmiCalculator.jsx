import { useMemo, useState } from "react";
import { Button, inr } from "./ui";

export function calcEmi(principal, annualRate, months) {
  const p = Number(principal) || 0;
  const n = Number(months) || 0;
  const r = (Number(annualRate) || 0) / 12 / 100;
  if (!p || !n) return { emi: 0, interest: 0, total: 0 };
  const emi = r === 0 ? p / n : (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const total = emi * n;
  return { emi, interest: total - p, total };
}

const Slider = ({ label, value, onChange, min, max, step, suffix, format }) => (
  <div>
    <div className="flex items-end justify-between gap-3">
      <span className="text-sm font-medium text-[#171717]">{label}</span>
      <div className="flex items-center gap-1 rounded-lg border border-[#e5e5e5] px-2.5 py-1.5 bg-white">
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-24 text-right text-sm font-semibold text-[#171717] outline-none bg-transparent"
        />
        <span className="text-xs text-[#666]">{suffix}</span>
      </div>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={Math.min(Math.max(value, min), max)}
      onChange={(e) => onChange(Number(e.target.value))}
      className="mt-3 w-full accent-[#e63847] cursor-pointer"
      aria-label={label}
    />
    <div className="mt-1 flex justify-between text-[11px] text-[#999]">
      <span>{format ? format(min) : min}</span>
      <span>{format ? format(max) : max}</span>
    </div>
  </div>
);

export default function EmiCalculator({ compact = false }) {
  const [amount, setAmount] = useState(500000);
  const [rate, setRate] = useState(12);
  const [unit, setUnit] = useState("months");
  const [tenure, setTenure] = useState(36);

  const months = unit === "years" ? tenure * 12 : tenure;
  const { emi, interest, total } = useMemo(() => calcEmi(amount, rate, months), [amount, rate, months]);
  const interestPct = total ? (interest / total) * 100 : 0;

  return (
    <div className={`grid gap-6 ${compact ? "lg:grid-cols-2" : "lg:grid-cols-5"}`}>
      <div className={`rounded-xl border border-[#e5e5e5] bg-white p-5 md:p-7 ${compact ? "" : "lg:col-span-3"}`}>
        <div className="space-y-7">
          <Slider label="Loan Amount" value={amount} onChange={setAmount} min={10000} max={5000000} step={10000} suffix="₹" format={inr} />
          <Slider label="Interest Rate (per annum)" value={rate} onChange={setRate} min={1} max={36} step={0.1} suffix="%" />
          <div>
            <div className="flex items-center justify-between gap-3 mb-2">
              <span className="text-sm font-medium text-[#171717]">Loan Tenure</span>
              <div className="inline-flex rounded-lg border border-[#e5e5e5] p-0.5">
                {["months", "years"].map((u) => (
                  <button
                    key={u}
                    onClick={() => {
                      setTenure(u === "years" ? Math.max(1, Math.round(months / 12)) : Math.min(360, months));
                      setUnit(u);
                    }}
                    className={`px-3 py-1 text-xs font-semibold rounded-md capitalize transition ${
                      unit === u ? "bg-[#e63847] text-white" : "text-[#666]"
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
            <Slider
              label={`Tenure (${unit})`}
              value={tenure}
              onChange={setTenure}
              min={1}
              max={unit === "years" ? 30 : 360}
              step={1}
              suffix={unit}
            />
          </div>
        </div>
      </div>

      <div className={`rounded-xl bg-[#171717] text-white p-5 md:p-7 flex flex-col ${compact ? "" : "lg:col-span-2"}`}>
        <p className="text-xs uppercase tracking-[0.16em] text-white/50">Your Estimate</p>
        <div className="mt-5">
          <p className="text-sm text-white/60">Monthly EMI</p>
          <p className="text-3xl md:text-4xl font-bold text-[#e63847] mt-1">{inr(emi)}</p>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="rounded-lg bg-white/5 p-3.5">
            <p className="text-xs text-white/60">Total Interest</p>
            <p className="text-lg font-semibold mt-1">{inr(interest)}</p>
          </div>
          <div className="rounded-lg bg-white/5 p-3.5">
            <p className="text-xs text-white/60">Total Payable</p>
            <p className="text-lg font-semibold mt-1">{inr(total)}</p>
          </div>
        </div>
        <div className="mt-6">
          <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden flex">
            <div className="h-full bg-white/70" style={{ width: `${100 - interestPct}%` }} />
            <div className="h-full bg-[#e63847]" style={{ width: `${interestPct}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-white/60">
            <span>Principal {inr(amount)}</span>
            <span>Interest {inr(interest)}</span>
          </div>
        </div>
        <p className="mt-6 text-[11px] leading-relaxed text-white/45">
          Results are indicative only and do not constitute an offer. Actual EMI depends on applicable interest rate,
          charges and approval terms.
        </p>
        <Button to="/contact" className="mt-5 w-full">Contact Us</Button>
      </div>
    </div>
  );
}
