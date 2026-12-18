import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Briefcase, GraduationCap, HeartHandshake, Rocket, Check, FileText,
  Paperclip, Loader2, ArrowLeft, Share2, Copy,
} from "lucide-react";
import { PageHero, Card, Button, SectionHeader, Modal, Field } from "../components/ui";
import useSeo from "../hooks/useSeo";
import { useContent } from "../hooks/useContent";
import { sanitizeHtml } from "../utils/sanitize";
import { submitCareerApplication, validateAttachment } from "../services/careerApplicationService";

const cardIcons = [HeartHandshake, Rocket, GraduationCap];

// These three information cards are static site copy. They are intentionally
// not editable from the admin panel.
const STATIC_CAREER_CARDS = [
  {
    title: "Why Work With Us",
    desc: "Meaningful work with direct impact on customers' financial journeys, supported by a collaborative team.",
  },
  {
    title: "Our Culture",
    desc: "Accountability, transparency and continuous learning — we grow by helping our customers grow.",
  },
  {
    title: "Career Opportunities",
    desc: "Roles across accounts, HR, sales, credit, operations, analytics and technology with structured development paths.",
  },
];

const PREVIEW_STYLE = {
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 20,
  overflow: "hidden",
};

const EMPTY_FORM = {
  fullName: "",
  email: "",
  phone: "",
  experience: "",
  location: "",
};

const Bullets = ({ items }) => (
  <ul className="mt-3 space-y-1.5">
    {(items || []).map((b, i) => (
      <li key={i} className="flex items-start gap-2 text-sm text-[#666]">
        <Check className="h-4 w-4 text-[#e63847] mt-0.5 shrink-0" /> {b}
      </li>
    ))}
  </ul>
);

const getJobSlug = (job, index = 0) => {
  if (job?.id) return String(job.id);
  if (job?.code) return String(job.code);
  const slug = String(job?.title || `job-${index + 1}`)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || `job-${index + 1}`;
};

export default function Careers() {
  const { careersPage, companyInfo } = useContent();
  const { jobId } = useParams();
  const navigate = useNavigate();

  const [detailsJob, setDetailsJob] = useState(null);
  const [showApplication, setShowApplication] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [file, setFile] = useState(null);
  const [attachmentError, setAttachmentError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [status, setStatus] = useState("idle"); // idle | submitting | success | error
  const [copiedLink, setCopiedLink] = useState(false);

  const jobs = Array.isArray(careersPage.jobs) ? careersPage.jobs : [];
  const activeJobs = jobs.filter((j) => j.active !== false);

  useSeo(
    detailsJob ? `${detailsJob.title} | Careers | Ramaiah Capital` : "Careers | Ramaiah Capital",
    detailsJob
      ? `Apply for ${detailsJob.title} (${detailsJob.category || detailsJob.dept || "Open Role"}) at Ramaiah Capital.`
      : "Build your career with Ramaiah Capital. Explore open positions.",
    {
      keywords: ["Careers", "Jobs", "Ramaiah Capital", ...activeJobs.map((j) => j.title).filter(Boolean)],
      jsonLd: activeJobs.length
        ? {
            "@context": "https://schema.org",
            "@graph": activeJobs.map((j) => ({
              "@type": "JobPosting",
              title: j.title,
              description: String(j.description || "").replace(/<[^>]*>/g, " ").trim() || j.title,
              employmentType: j.type || "FULL_TIME",
              hiringOrganization: { "@type": "Organization", name: companyInfo?.name || "Ramaiah Capital" },
              jobLocation: {
                "@type": "Place",
                address: j.location || companyInfo?.address || "Bengaluru",
              },
            })),
          }
        : undefined,
    }
  );

  useEffect(() => {
    if (!jobId) {
      setDetailsJob(null);
      return;
    }
    const decoded = decodeURIComponent(jobId);
    const found = jobs.find((j, idx) => getJobSlug(j, idx) === decoded || String(j.id) === decoded);
    if (found) {
      setDetailsJob(found);
    }
  }, [jobId, jobs]);

  const updateForm = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const openJobDetails = (job, index) => {
    setDetailsJob(job);
    setCopiedLink(false);
    navigate(`/careers/${encodeURIComponent(getJobSlug(job, index))}`);
  };

  const getShareUrl = (job) => {
    if (!job) return "";
    const idx = jobs.indexOf(job);
    const slug = getJobSlug(job, idx >= 0 ? idx : 0);
    return `${window.location.origin}/careers/${encodeURIComponent(slug)}`;
  };

  const handleCopyShareLink = async () => {
    const url = getShareUrl(detailsJob);
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const resetFlow = () => {
    setDetailsJob(null);
    setShowApplication(false);
    setForm(EMPTY_FORM);
    setFile(null);
    setAttachmentError("");
    setSubmitError("");
    setStatus("idle");
    setCopiedLink(false);
    if (jobId) navigate("/careers");
  };

  const openApplication = () => {
    setShowApplication(true);
    setStatus("idle");
    setSubmitError("");
  };

  const handleFileChange = (e) => {
    setFile(e.target.files?.[0] || null);
    setAttachmentError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const error = validateAttachment(file);
    if (error) {
      setAttachmentError(error);
      return;
    }

    setStatus("submitting");
    setSubmitError("");
    try {
      await submitCareerApplication(detailsJob, form, file);
      setStatus("success");
    } catch (error) {
      setSubmitError(error?.message || "Could not submit your application. Please try again.");
      setStatus("error");
    }
  };

  return (
    <>
      <PageHero
        title={careersPage.pageTitle}
        subtitle={careersPage.pageSubtitle}
        crumbs={[{ label: "Careers" }]}
      />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 grid md:grid-cols-3 gap-5">
        {STATIC_CAREER_CARDS.map(({ title, desc }, i) => {
          const Icon = cardIcons[i] || Briefcase;
          return (
            <Card key={title} className="p-5">
              <Icon className="h-5 w-5 text-[#e63847]" />
              <h2 className="mt-3 font-semibold">{title}</h2>
              <p className="mt-1.5 text-sm text-[#666] leading-relaxed">{desc}</p>
            </Card>
          );
        })}
      </section>

      <section className="bg-[#f7f7f7] border-y border-[#e5e5e5]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <SectionHeader eyebrow="Openings" title="Open Positions" />

          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job, i) => {
              const plainPreview = sanitizeHtml(job.description || "")
                .replace(/<[^>]+>/g, " ")
                .replace(/\s+/g, " ")
                .trim();
              const category = job.category || job.dept || "General";
              return (
                <Card key={job.id || i} className="p-5 flex flex-col justify-between h-full">
                  <div>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff5f6] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#e63847]">
                        <Briefcase className="h-3 w-3" /> {category}
                      </span>
                      {job.code && <span className="text-xs text-[#888]">#{job.code}</span>}
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-[#171717]">{job.title}</h3>
                    <p className="mt-2 text-sm text-[#666] leading-relaxed line-clamp-2">
                      {plainPreview || "Job description will be updated shortly."}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#f0f0f0] flex items-center justify-between">
                    <Button size="sm" onClick={() => openJobDetails(job, i)}>
                      More Details
                    </Button>
                  </div>
                </Card>
              );
            })}

            {jobs.length === 0 && (
              <Card className="p-8 text-center text-sm text-[#666] md:col-span-2 lg:col-span-3" hover={false}>
                There are no open positions right now. Please check back soon.
              </Card>
            )}
          </div>
        </div>
      </section>

      {/* Full job details */}
      <Modal
        open={Boolean(detailsJob) && !showApplication}
        onClose={resetFlow}
        closeOnBackdrop={false}
        title="Job Details"
      >
        {detailsJob && (
          <div>
            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3 rounded-lg border border-[#eee] bg-[#fafafa] p-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#888]">Job Title</p>
                <p className="mt-1 font-semibold text-[#171717]">{detailsJob.title}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#888]">Job Category</p>
                <p className="mt-1 font-semibold text-[#171717]">{detailsJob.category || detailsJob.dept || "General"}</p>
              </div>
            </div>

            <h3 className="mt-6 font-semibold text-[#171717]">Job Description</h3>
            <div
              className="rc-rich-text mt-2 text-sm leading-7 text-[#666]"
              dangerouslySetInnerHTML={{
                __html: sanitizeHtml(detailsJob.description || "") || "<p>No description added yet.</p>",
              }}
            />

            <div className="mt-5 rounded-lg border border-[#e5e5e5] bg-[#fafafa] p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Share2 className="h-4 w-4 text-[#e63847] shrink-0" />
                <span className="text-xs text-[#666] truncate" title={getShareUrl(detailsJob)}>
                  {getShareUrl(detailsJob)}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#e63847] bg-white px-3 py-1.5 text-xs font-semibold text-[#e63847] hover:bg-[#fff5f6] transition-colors shrink-0"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedLink ? "Link Copied!" : "Copy Share Link"}
              </button>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button onClick={openApplication}>Apply Now</Button>
              <Button variant="secondary" onClick={resetFlow}>
                <ArrowLeft className="h-4 w-4" /> Back to Careers
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Application form / success */}
      <Modal
        open={showApplication}
        onClose={status === "submitting" ? undefined : resetFlow}
        closeOnBackdrop={false}
        showClose={true}
        title={status === "success" ? "Application Submitted" : "Apply for this Job"}
      >
        {status === "success" ? (
          <div className="py-6 text-center">
            <div className="rc-success-icon mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#e63847]/10">
              <svg viewBox="0 0 24 24" className="h-12 w-12 text-[#e63847]" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="mt-5 text-xl font-bold text-[#171717]">Thank you, {form.fullName || "candidate"}!</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#666]">
              Your application for <strong>{detailsJob?.title}</strong> has been submitted successfully.
              Our team will review it and get in touch with you.
            </p>

            <Button className="mt-7" onClick={resetFlow}>
              <ArrowLeft className="h-4 w-4" /> Back to Careers
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-lg border border-[#eee] bg-[#fafafa] px-4 py-3 text-sm">
              <span className="text-[#888]">Applying for:</span>{" "}
              <strong className="text-[#171717]">{detailsJob?.title}</strong>
              <span className="text-[#888]"> · {detailsJob?.category || detailsJob?.dept || "General"}</span>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Full Name" name="fullName" required value={form.fullName} onChange={updateForm} placeholder="Your full name" />
              <Field label="Email Address" name="email" type="email" required value={form.email} onChange={updateForm} placeholder="you@example.com" />
              <Field label="Phone Number" name="phone" type="tel" required value={form.phone} onChange={updateForm} placeholder="+91 98765 43210" />
              <Field label="Experience (years)" name="experience" value={form.experience} onChange={updateForm} placeholder="e.g. 5" />
            </div>

            <Field label="Current Location" name="location" value={form.location} onChange={updateForm} placeholder="City, State" />

            <div>
              <span className="mb-1.5 block text-sm font-medium text-[#171717]">
                Resume / Attachment <span className="text-[#e63847]">*</span>
              </span>
              <label className="flex cursor-pointer flex-wrap items-center gap-3 rounded-lg border border-dashed border-[#d5d5d5] bg-white px-4 py-3 hover:border-[#e63847] transition">
                <Paperclip className="h-4 w-4 text-[#e63847]" />
                <span className="text-sm text-[#666]">
                  {file ? file.name : "Choose a PDF or Word file (max 5 MB)"}
                </span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {file && (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-[#888]">
                  <FileText className="h-3.5 w-3.5" /> {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              )}
              {attachmentError && <p className="mt-1 text-xs text-red-600">{attachmentError}</p>}
            </div>

            {submitError && <p className="text-sm text-red-600">{submitError}</p>}

            <div className="flex flex-wrap gap-3 pt-2">
              <Button type="submit" disabled={status === "submitting"}>
                {status === "submitting" ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Submitting…</>
                ) : "Submit Application"}
              </Button>
              <Button type="button" variant="secondary" onClick={resetFlow}>
                <ArrowLeft className="h-4 w-4" /> Back to Careers
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
