const commonDetails = {
  loanAmount: "Maximum Loan Amount: To be updated",
  interestRate: "Interest Rate: To be updated",
  tenure: "Tenure: To be updated",
  processingFee: "Processing Fee: To be updated",
  repayment:
    "Repayment through monthly instalments (EMI). Exact repayment mode and schedule will be shared as per applicable Ramaiah Capital policies.",
  eligibility: [
    "Eligibility: Subject to Ramaiah Capital's applicable criteria",
    "Age criteria: To be updated",
    "Income criteria: To be updated",
    "Credit assessment as per internal policy",
  ],
  documents: [
    "Identity proof (as per applicable KYC policy)",
    "Address proof (as per applicable KYC policy)",
    "Income / employment proof: To be updated",
    "Additional documents may be requested during verification",
  ],
  faqs: [
    { q: "How do I apply for this product?", a: "Please contact our team through the Contact Us page. Our team will guide you through the next steps." },
    { q: "Is approval guaranteed on application?", a: "No. All applications are subject to eligibility, verification and applicable approval processes." },
    { q: "What are the charges?", a: "Applicable charges are to be updated and will be communicated transparently before disbursement." },
  ],
};

export const loanProducts = [
  {
    slug: "employee-personal-loan",
    name: "Ramaiah Employee Personal Loan",
    short: "For eligible employees requiring personal financial assistance.",
    icon: "BadgeIndianRupee",
    who: "Eligible employees of associated organisations requiring personal financial assistance.",
    highlights: ["Flexible loan amount", "Convenient repayment", "Simple application process", "Quick processing"],
    ...commonDetails,
  },
  {
    slug: "employee-salary-advance-loan",
    name: "Ramaiah Employee Salary Advance Loan",
    short: "Designed to help eligible employees manage short-term financial requirements.",
    icon: "CalendarClock",
    who: "Eligible employees needing short-term support between salary cycles.",
    highlights: ["Salary-linked financing", "Simple documentation", "Convenient repayment", "Quick assistance"],
    ...commonDetails,
  },
  {
    slug: "salary-advance-loan",
    name: "Ramaiah Salary Advance Loan",
    short: "A financing solution designed for salaried individuals who need short-term financial support.",
    icon: "Wallet",
    who: "Salaried individuals meeting applicable eligibility criteria.",
    highlights: ["Easy application", "Convenient repayment options", "Simple documentation"],
    ...commonDetails,
  },
  {
    slug: "personal-loan-salaried",
    name: "Ramaiah Personal Loan For Salaried",
    short: "Personal financing designed for eligible salaried individuals.",
    icon: "Briefcase",
    who: "Salaried individuals seeking personal financing.",
    highlights: ["Personal financial support", "Flexible repayment options", "Simple documentation", "Convenient application process"],
    ...commonDetails,
  },
  {
    slug: "personal-loan-non-salaried",
    name: "Ramaiah Personal Loan For Non-Salaried",
    short: "Financial assistance designed for eligible self-employed and non-salaried customers.",
    icon: "Store",
    who: "Self-employed professionals and non-salaried customers.",
    highlights: ["Designed for non-salaried customers", "Simple application process", "Convenient repayment options", "Customer-focused service"],
    ...commonDetails,
  },
  {
    slug: "business-development-loan",
    name: "Ramaiah Business Development Loan",
    short: "Financial support designed for eligible businesses looking to support business development and growth.",
    icon: "TrendingUp",
    who: "Eligible businesses and enterprises planning growth or working capital requirements.",
    highlights: ["Business-focused financing", "Support for development requirements", "Structured repayment", "Simple enquiry process"],
    ...commonDetails,
  },
];

export const getProduct = (slug) => loanProducts.find((p) => p.slug === slug);
