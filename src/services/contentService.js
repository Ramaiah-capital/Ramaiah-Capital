// Content Service - Manages ALL dynamic content from admin panel
import { escapeHtml } from '../utils/sanitize';
import { getCached, setCached, removeCached, notifyUpdate } from './dataCache';
import {
  saveContentValue,
  replaceCollection,
  deleteContentValues,
  takeSupabaseResults,
} from './supabaseSync';
import { ROLES, DEFAULT_ROLE_PERMISSIONS } from './permissions';

const dispatch = notifyUpdate;

const load = (key, fallback) => getCached(key, fallback);

const save = (key, data) => {
  // Update the in-memory cache immediately so the admin panel and the public
  // site react right away. Supabase is the database of record; the write is
  // queued and its result can be checked with takeSupabaseResults().
  setCached(key, data);
  dispatch();

  try {
    saveContentValue(key, data);
  } catch (error) {
    console.warn(`Could not queue Supabase save for ${key}:`, error);
    return { ok: false, error };
  }

  return { ok: true };
};

// ─── Company Info ───────────────────────────────────────────────────────────
export const getCompanyInfo = () => {
  const data = load('companyInfo', {
    name: "Ramaiah Capital",
    tagline: "₹@click",
    description: "Ramaiah Capital is an NBFC focused on providing accessible, transparent financial solutions to individuals, salaried employees, non-salaried customers and businesses.",
    address: "No 4/A, \"Reshma\" 80 feet Road, RMV II Stage, Ashwathnagar, Bengaluru - 560094, Karnataka, India",
    phone: "080 2351 9708",
    email: "info@ramaiahcapital.com",
    hours: "9:30 AM – 6:30 PM",
    registration: "[Official Registration Details — to be updated]",
    grievanceOfficer: "[Grievance Officer Name — to be updated]",
    social: [
      { label: "Instagram", href: "https://www.instagram.com/ramaiahcapital/" },
      { label: "Facebook", href: "https://www.facebook.com/msrramcapital/" },
      { label: "LinkedIn", href: "https://www.linkedin.com/company/ramaiah-capital" },
    ],
  });
  const next = { ...data };
  if (!next.hours || next.hours === "[Official Business Hours]") {
    next.hours = "9:30 AM – 6:30 PM";
  }
  if (!next.phone || next.phone === "+91 80-23519708/09") {
    next.phone = "080 2351 9708";
  }
  const socialDefaults = {
    Instagram: "https://www.instagram.com/ramaiahcapital/",
    Facebook: "https://www.facebook.com/msrramcapital/",
    LinkedIn: "https://www.linkedin.com/company/ramaiah-capital",
  };
  const existingSocial = Array.isArray(next.social) ? next.social : [];
  next.social = ["Instagram", "Facebook", "LinkedIn"].map((label) => {
    const match = existingSocial.find(
      (item) => String(item?.label || "").toLowerCase() === label.toLowerCase()
    );
    const href = match?.href && match.href !== "#" ? match.href : socialDefaults[label];
    return { label, href };
  });
  return next;
};
export const saveCompanyInfo = (data) => save('companyInfo', data);

// ─── Grievance Redressal (Complaints Page) ──────────────────────────────────
export const getGrievanceRedressal = () => {
  const company = getCompanyInfo();
  const data = load('grievanceRedressal', {});
  return {
    officer: data?.officer || company.grievanceOfficer || '[Grievance Officer Name — to be updated]',
    email: data?.email || company.email || 'info@ramaiahcapital.com',
    phone: data?.phone || company.phone || '080 2351 9708',
    resolutionTimeline: data?.resolutionTimeline || '[To be updated]',
    escalationProcess: data?.escalationProcess || '[To be updated]',
    note:
      data?.note ||
      'Official grievance officer details, timelines and escalation matrix will be published once provided by the company.',
    pleaseNote:
      data?.pleaseNote ||
      'Do not share Aadhaar, PAN, bank account, card or password information in your complaint description. Only non-sensitive details are recorded in this prototype.',
  };
};
export const saveGrievanceRedressal = (data) => save('grievanceRedressal', data);

// ─── Hero Section ────────────────────────────────────────────────────────────
export const getHero = () => {
  const data = load('hero', {
    badge: "Non-Banking Financial Company",
    heading1: "Financial Solutions",
    heading2: "Designed Around You",
    description: "Ramaiah Capital is an NBFC focused on providing accessible, transparent financial solutions to individuals, salaried employees, non-salaried customers and businesses.",
    primaryCta: "Contact Us",
    primaryCtaLink: "/contact",
    secondaryCta: "Explore Loan Products",
    secondaryCtaLink: "/products",
    trust1: "Responsible lending",
    trust2: "Privacy focused",
    trust3: "Transparent terms",
  });
  // Loan apply CTAs were replaced with Contact Us.
  if (data.primaryCtaLink === '/login' || /apply|customer-login/i.test(data.primaryCtaLink || '')) {
    data.primaryCtaLink = '/contact';
  }
  if (!data.primaryCta || /apply/i.test(data.primaryCta)) data.primaryCta = 'Contact Us';
  return data;
};
export const saveHero = (data) => save('hero', data);

// ─── Quick Actions ───────────────────────────────────────────────────────────
export const getQuickActions = () => load('quickActions', [
  { title: "Personal Loan", text: "Get access to convenient personal financing.", icon: "BadgeIndianRupee", to: "/products/personal-loan-salaried" },
  { title: "Salary Advance", text: "Manage short-term financial requirements.", icon: "CalendarClock", to: "/products/salary-advance-loan" },
  { title: "Business Loan", text: "Support your business development needs.", icon: "TrendingUp", to: "/products/business-development-loan" },
  { title: "EMI Calculator", text: "Plan your repayment before applying.", icon: "Calculator", to: "/emi-calculator" },
  { title: "Contact Us", text: "Talk to our team.", icon: "Headphones", to: "/contact" },
]);
export const saveQuickActions = (data) => save('quickActions', data);

// ─── About Section (Home) ────────────────────────────────────────────────────
export const getAboutSection = () => load('aboutSection', {
  mission: "To make financial services simpler, transparent and accessible.",
  vision: "To become a trusted financial partner by combining customer-centric service with technology and responsible lending.",
  pillars: [
    { title: "Customer First", desc: "Every product and process starts with the customer's requirement." },
    { title: "Transparent Processes", desc: "Clear information about terms, charges and repayment." },
    { title: "Responsible Financing", desc: "Credit decisions guided by suitability and affordability." },
  ],
});
export const saveAboutSection = (data) => save('aboutSection', data);

// ─── About Page ──────────────────────────────────────────────────────────────
export const getAboutPage = () => load('aboutPage', {
  whoWeAre1: "Ramaiah Capital is an NBFC focused on providing accessible financial solutions to individuals, salaried employees, non-salaried customers and businesses. We combine customer-centric service with technology to make borrowing simpler and more transparent.",
  whoWeAre2: "Our approach is guided by responsible lending — helping customers understand the terms of their loan before they commit, and supporting them throughout the repayment journey.",
  mission: "To improve the lives of low and middle income households by providing hassle free, timely and adequate credit delivered in a paperless digital mode with use of modern technology to meet consumption and productive needs.",
  vision: "To be a financial services company meeting financial needs of low and middle income households, support entrepreneurship, encourage creation of assets and employment, wean people away from informal sources of credit, aid in financial inclusion and emerge as a Small Finance Bank of repute.",
  values: [
    { title: "Customer First", desc: "We design our products and processes around real customer requirements." },
    { title: "Transparent Processes", desc: "Clear communication about terms, charges and repayment expectations." },
    { title: "Responsible Financing", desc: "Credit decisions guided by suitability, affordability and fairness." },
  ],
});
export const saveAboutPage = (data) => save('aboutPage', data);

// ─── Why Choose Us ───────────────────────────────────────────────────────────
export const getWhyChoose = () => load('whyChoose', [
  { title: "Customer Focused", text: "Solutions designed around customer requirements and real financial needs.", icon: "Users" },
  { title: "Transparent", text: "Clear information, responsible communication and no hidden surprises.", icon: "Eye" },
  { title: "Convenient", text: "A simple, digital-first experience from enquiry to repayment.", icon: "Smartphone" },
  { title: "Support", text: "Customer assistance throughout the entire loan journey.", icon: "LifeBuoy" },
]);
export const saveWhyChoose = (data) => save('whyChoose', data);

// ─── How It Works ────────────────────────────────────────────────────────────
export const getHowItWorks = () => load('howItWorks', [
  { step: "01", title: "Choose Your Loan", text: "Compare our loan products and select the one that suits your requirement." },
  { step: "02", title: "Submit Your Application", text: "Share your details through our online application form." },
  { step: "03", title: "Application Review", text: "Your application is reviewed subject to eligibility, verification and applicable approval processes." },
  { step: "04", title: "Loan Disbursement", text: "On approval, disbursement is processed as per applicable policies and documentation." },
]);
export const saveHowItWorks = (data) => save('howItWorks', data);

// ─── CTA Banner ──────────────────────────────────────────────────────────────
export const getCtaBanner = () => {
  const data = load('ctaBanner', {
    heading: "Take the first step towards your financial goal",
    subtext: "Have a question about our loan products? Reach out to our team and we will guide you through the next steps.",
    primaryCta: "Contact Us",
    primaryCtaLink: "/contact",
    secondaryCta: "Calculate EMI",
    secondaryCtaLink: "/emi-calculator",
  });
  if (data.primaryCtaLink === '/login' || /apply|customer-login/i.test(data.primaryCtaLink || '')) {
    data.primaryCtaLink = '/contact';
  }
  if (!data.primaryCta || /apply/i.test(data.primaryCta)) data.primaryCta = 'Contact Us';
  return data;
};
export const saveCtaBanner = (data) => save('ctaBanner', data);

// ─── Loan Products ───────────────────────────────────────────────────────────
const commonDetails = {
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
  repayment: "Repayment through monthly instalments (EMI). Exact repayment mode and schedule will be shared as per applicable Ramaiah Capital policies.",
  faqs: [
    { q: "How do I apply for this product?", a: "Please contact our team through the Contact Us page. Our team will guide you through the next steps." },
    { q: "Is approval guaranteed on application?", a: "No. All applications are subject to eligibility, verification and applicable approval processes." },
    { q: "What are the charges?", a: "Applicable charges are to be updated and will be communicated transparently before disbursement." },
  ],
};

const defaultLoanProducts = [
  {
    slug: "employee-personal-loan",
    name: "Ramaiah Employee Personal Loan",
    short: "For eligible employees requiring personal financial assistance.",
    icon: "BadgeIndianRupee",
    who: "Eligible employees of associated organisations requiring personal financial assistance.",
    highlights: ["Flexible loan amount", "Convenient repayment", "Simple application process", "Quick processing"],
    loanAmount: "Maximum Loan Amount: To be updated",
    interestRate: "Interest Rate: To be updated",
    tenure: "Tenure: To be updated",
    processingFee: "Processing Fee: To be updated",
    ...commonDetails,
  },
  {
    slug: "employee-salary-advance-loan",
    name: "Ramaiah Employee Salary Advance Loan",
    short: "Designed to help eligible employees manage short-term financial requirements.",
    icon: "CalendarClock",
    who: "Eligible employees needing short-term support between salary cycles.",
    highlights: ["Salary-linked financing", "Simple documentation", "Convenient repayment", "Quick assistance"],
    loanAmount: "Maximum Loan Amount: To be updated",
    interestRate: "Interest Rate: To be updated",
    tenure: "Tenure: To be updated",
    processingFee: "Processing Fee: To be updated",
    ...commonDetails,
  },
  {
    slug: "salary-advance-loan",
    name: "Ramaiah Salary Advance Loan",
    short: "A financing solution designed for salaried individuals who need short-term financial support.",
    icon: "Wallet",
    who: "Salaried individuals meeting applicable eligibility criteria.",
    highlights: ["Easy application", "Convenient repayment options", "Simple documentation"],
    loanAmount: "Maximum Loan Amount: To be updated",
    interestRate: "Interest Rate: To be updated",
    tenure: "Tenure: To be updated",
    processingFee: "Processing Fee: To be updated",
    ...commonDetails,
  },
  {
    slug: "personal-loan-salaried",
    name: "Ramaiah Personal Loan For Salaried",
    short: "Personal financing designed for eligible salaried individuals.",
    icon: "Briefcase",
    who: "Salaried individuals seeking personal financing.",
    highlights: ["Personal financial support", "Flexible repayment options", "Simple documentation", "Convenient application process"],
    loanAmount: "Maximum Loan Amount: To be updated",
    interestRate: "Interest Rate: To be updated",
    tenure: "Tenure: To be updated",
    processingFee: "Processing Fee: To be updated",
    ...commonDetails,
  },
  {
    slug: "personal-loan-non-salaried",
    name: "Ramaiah Personal Loan For Non-Salaried",
    short: "Financial assistance designed for eligible self-employed and non-salaried customers.",
    icon: "Store",
    who: "Self-employed professionals and non-salaried customers.",
    highlights: ["Designed for non-salaried customers", "Simple application process", "Convenient repayment options", "Customer-focused service"],
    loanAmount: "Maximum Loan Amount: To be updated",
    interestRate: "Interest Rate: To be updated",
    tenure: "Tenure: To be updated",
    processingFee: "Processing Fee: To be updated",
    ...commonDetails,
  },
  {
    slug: "business-development-loan",
    name: "Ramaiah Business Development Loan",
    short: "Financial support designed for eligible businesses looking to support business development and growth.",
    icon: "TrendingUp",
    who: "Eligible businesses and enterprises planning growth or working capital requirements.",
    highlights: ["Business-focused financing", "Support for development requirements", "Structured repayment", "Simple enquiry process"],
    loanAmount: "Maximum Loan Amount: To be updated",
    interestRate: "Interest Rate: To be updated",
    tenure: "Tenure: To be updated",
    processingFee: "Processing Fee: To be updated",
    ...commonDetails,
  },
];
export const getLoanProducts = () => load('loanProducts', defaultLoanProducts);
export const getActiveLoanProducts = () => getLoanProducts().filter((p) => p.active !== false);
export const saveLoanProducts = (data) => save('loanProducts', data);

// ─── FAQ ─────────────────────────────────────────────────────────────────────
const defaultFaq = [
  {
    category: "General",
    items: [
      { q: "What is a Non-Banking Financial Company?", a: "A Non-Banking Financial Company (NBFC) is a company registered under the Companies Act, 2013, having a certificate of Registration from the Reserve Bank of India, engaged in the business of loans and advances, acquisition of shares, stock, bonds, hire-purchase insurance business or chit-fund business." },
      { q: "Is Ramaiah Capital Private Limited Regulated?", a: "Ramaiah Capital Private Limited has a certificate of Registration issued by the Reserve Bank of India (RBI)* as Non-banking Financial Company (Non Deposit taking) and hence comes under the purview of RBI regulations." },
    ],
  },
  {
    category: "Loans",
    items: [
      { q: "What is the Tenure of Loan?", a: "12 Months to 60 months depending on your repaying capacity." },
      { q: "What is the rate of interest?", a: "Rate of interest rate depends on credit score and borrowers financial profile. Interest rates and charges are clearly made known to borrowers in a transparent manner." },
      { q: "What is the minimum and maximum amount of loan I can get?", a: "You can get from Rs. 20 thousand to Rs 5 lakhs." },
      { q: "Is a Guarantor required?", a: "No, however if you provide a guarantor your credit rating will improve and you have chances of getting lower rate of interest." },
      { q: "Can I Pre close the Loan?", a: "Yes, you can pre close the loan however pre closure charges will be applicable." },
    ],
  },
  {
    category: "Application",
    items: [
      { q: "How do I apply for a Loan?", a: "Please use the Contact Us page on ramaiahcapital.com to reach our team, or email info@ramaihcapital.com / call 080 2351 9708. Our team will guide you through the next steps." },
      { q: "Is it safe to apply online?", a: "It is absolutely safe. All your sensitive information, which are personal, financial or related to employment are encrypted." },
      { q: "How much time does it take to sanction a loan?", a: "It typically takes approximately 24 to 48 hours from time of application submission with all required documents for the funds to be transferred into your account." },
    ],
  },
];
export const getFaq = () => {
  const list = load('faqData', defaultFaq);
  if (!Array.isArray(list)) return defaultFaq;
  const fixPhone = (text = '') =>
    String(text)
      .replace(/\+?91[\s-]*80[\s-]*2351\s*9708(?:\/09)?/gi, '080 2351 9708')
      .replace(/080[\s-]*2351\s*9708(?:\/09)?/gi, '080 2351 9708');
  return list.map((cat) => ({
    ...cat,
    items: Array.isArray(cat.items)
      ? cat.items.map((item) => ({
          ...item,
          q: fixPhone(item.q),
          a: fixPhone(item.a),
        }))
      : [],
  }));
};
export const saveFaq = (data) => save('faqData', data);

// ─── Careers ─────────────────────────────────────────────────────────────────
export const JOB_TITLES = [
  'Assistant Manager - Accounts & HR',
  'Branch Manager',
  'Credit Manager',
  'Relationship Manager',
  'Loan Officer',
  'Operations Executive',
  'Risk & Compliance Officer',
  'Data Analyst',
  'Front Office Executive',
  'Other',
];

export const JOB_CATEGORIES = [
  'Accounts & HR',
  'Branch Operations',
  'Credit',
  'Sales',
  'Risk & Compliance',
  'Technology & Analytics',
  'Management',
  'Other',
];

const defaultJobDescription = () => `
  <p>This role is responsible for overseeing the entire accounting function, ensuring accurate financial reporting, statutory compliance, cash flow management and support for strategic financial planning.</p>
  <p>The successful candidate will work closely with the leadership team and will be expected to take ownership of day-to-day accounting and people processes.</p>
  <ul>
    <li>Oversee complete accounting operations including GL, AP, AR and payroll.</li>
    <li>Finalise monthly, quarterly and annual financial statements.</li>
    <li>Manage statutory audits, tax filings and regulatory compliance.</li>
    <li>Monitor cash flow and support budget preparation.</li>
    <li>Handle recruitment, screening and interviews for open positions.</li>
    <li>Manage the end-to-end HR process including onboarding and attendance.</li>
    <li>Maintain accurate employee records and support performance reviews.</li>
    <li>Coordinate with banks, auditors and external partners as required.</li>
  </ul>
  <p>Candidates should have strong attention to detail, good communication skills and the ability to work independently in a fast-paced environment.</p>
`;

const legacyJobDescription = (job) => {
  const parts = [];
  if (job.brief) parts.push(`<p>${escapeHtml(job.brief)}</p>`);
  const highlights = Array.isArray(job.highlights) ? job.highlights.filter(Boolean) : [];
  if (highlights.length) {
    parts.push(`<ul>${highlights.map(h => `<li>${escapeHtml(h)}</li>`).join('')}</ul>`);
  }
  return parts.join('');
};

const DEFAULT_CAREERS_PAGE = {
  pageTitle: 'Build Your Career With Ramaiah Capital',
  pageSubtitle: 'Join a team focused on responsible finance, customer service and technology-led growth.',
  cards: [
    { title: 'Why Work With Us', desc: "Meaningful work with direct impact on customers' financial journeys, supported by a collaborative team." },
    { title: 'Our Culture', desc: 'Accountability, transparency and continuous learning — we grow by helping our customers grow.' },
    { title: 'Career Opportunities', desc: 'Roles across accounts, HR, sales, credit, operations, analytics and technology with structured development paths.' },
  ],
  jobs: [
    {
      id: 'default-account-hr',
      title: JOB_TITLES[0],
      category: JOB_CATEGORIES[0],
      description: defaultJobDescription(),
    },
  ],
};

/** Keep older saved careers data working with the new static job fields. */
export const normalizeCareers = (data) => {
  const source = data && typeof data === 'object' ? data : DEFAULT_CAREERS_PAGE;
  const jobs = Array.isArray(source.jobs) ? source.jobs : [];

  return {
    ...DEFAULT_CAREERS_PAGE,
    ...source,
    cards: Array.isArray(source.cards) ? source.cards : DEFAULT_CAREERS_PAGE.cards,
    jobs: jobs.map((job, index) => ({
      ...job,
      id: job.id || `job_${index}_${Date.now()}`,
      title: job.title || JOB_TITLES[0],
      category: job.category || job.dept || JOB_CATEGORIES[0],
      description: job.description || legacyJobDescription(job) || defaultJobDescription(),
    })),
  };
};

export const getCareersPage = () => normalizeCareers(load('careersPage', DEFAULT_CAREERS_PAGE));
export const saveCareersPage = (data) => save('careersPage', normalizeCareers(data));

// ─── Navbar ──────────────────────────────────────────────────────────────────
export const emptySectionContent = () => ({
  heading: '',
  subheading: '',
  paragraphs: [],
  bullets: [],
  documents: [],
  image: '',
  imageCaption: '',
  // Admin can drag these blocks into the order they want on the public page.
  order: ['heading', 'subheading', 'paragraphs', 'bullets', 'documents', 'image'],
});

const sectionContent = (heading, subheading, paragraphs, bullets) => ({
  ...emptySectionContent(),
  heading,
  subheading,
  paragraphs,
  bullets,
});

const investorNavItems = () => [
  {
    id: 'investor',
    label: 'Investor',
    to: '/section/investor',
    dropdown: 'investor',
    content: sectionContent(
      'Investor',
      'Information for investors and institutions partnering with Ramaiah Capital.',
      [
        'Ramaiah Capital is committed to building long-term relationships with investors who share our focus on responsible lending, transparency and disciplined growth.',
        'This section brings together the key parameters that shape our investment approach, financial discipline, credit profile and partnerships.',
      ],
      [
        'Governance-led decision making',
        'Prudent risk management',
        'Transparent reporting',
        'Customer-first growth',
      ]
    ),
  },
  {
    id: 'invest-growth',
    label: 'Invest in Growth',
    to: '/section/invest-in-growth',
    parent: 'investor',
    content: sectionContent(
      'Invest in Growth',
      'Partner with Ramaiah Capital in supporting responsible lending and inclusive growth.',
      [
        'Ramaiah Capital offers institutions and investors an opportunity to participate in a disciplined, customer-first lending platform. Our focus remains on transparent processes, prudent risk management and long-term relationships.',
        'Investment proposals are reviewed in line with applicable regulatory requirements and internal credit policy.',
      ],
      ['Transparent investment framework', 'Diversified lending portfolio', 'Governance-led decisions', 'Long-term partnership approach']
    ),
  },
  {
    id: 'financial-performance',
    label: 'Financial Performance',
    to: '/section/financial-performance',
    parent: 'investor',
    content: sectionContent(
      'Financial Performance',
      'A snapshot of the parameters that guide our lending and governance discipline.',
      [
        'Our financial approach is built on measured growth, asset quality and disciplined capital management. Detailed financial statements and disclosures are shared with eligible investors and partners through the appropriate channels.',
      ],
      ['Prudent capital management', 'Portfolio quality focus', 'Regulatory compliance', 'Periodic reporting']
    ),
  },
  {
    id: 'credit-ratings',
    label: 'Credit Ratings',
    to: '/section/credit-ratings',
    parent: 'investor',
    content: sectionContent(
      'Credit Ratings',
      'Independent assessments of our credit profile and repayment capability.',
      [
        'Credit ratings provide an independent view of an organisation’s financial strength and ability to meet its obligations. Official rating reports, when available, will be published here for reference.',
      ],
      ['Rating agency assessments', 'Outlook and rationale', 'Review dates and reports', 'Material updates']
    ),
  },
  {
    id: 'our-partners',
    label: 'Our Partners',
    to: '/section/our-partners',
    parent: 'investor',
    content: sectionContent(
      'Our Partners',
      'Working together with institutions that share our commitment to responsible finance.',
      [
        'We work with banks, financial institutions, technology providers and distribution partners to extend accessible financial solutions to customers while maintaining strong governance standards.',
      ],
      ['Banking and financial institutions', 'Technology partners', 'Distribution partners', 'Professional service partners']
    ),
  },
  {
    id: 'investor-partners',
    label: 'Partners',
    to: '/section/partners',
    parent: 'investor',
    content: sectionContent(
      'Partners',
      'Explore how organisations can work with Ramaiah Capital.',
      [
        'Our partnership model is built on clear governance, defined responsibilities and customer-first outcomes. Interested organisations may write to us to discuss potential collaboration.',
      ],
      ['Co-lending opportunities', 'Referral partnerships', 'Digital integration', 'Training and capacity building']
    ),
  },
  {
    id: 'annual-report',
    label: 'Annual Report',
    to: '/section/annual-report',
    parent: 'investor',
    content: sectionContent(
      'Annual Report',
      'Annual reports and disclosures of Ramaiah Capital.',
      [
        'Annual reports will be published here as they become available. Documents uploaded from the admin panel will appear below for viewing and download.',
      ],
      []
    ),
  },
];

const DEFAULT_NAV_ITEMS = [
  { id: 'home',      label: 'Home',          to: '/',               dropdown: null },
  { id: 'about',     label: 'About Us',      to: '/about',          dropdown: 'about' },
  { id: 'products',  label: 'Products',      to: '/products',       dropdown: 'products' },
  { id: 'emi',       label: 'EMI Calculator',to: '/emi-calculator', parent: 'products' },
  { id: 'policies',  label: 'Policies',      to: '/policies',       parent: 'products' },
  ...investorNavItems(),
  { id: 'partner',   label: 'Partner With Us',to: '/partner',       dropdown: null },
  { id: 'faq',       label: 'FAQ',           to: '/faq',            dropdown: null },
  { id: 'downloads', label: 'Download',      to: '/downloads',      dropdown: 'download' },
  { id: 'gallery',   label: 'Gallery',       to: '/gallery',        parent: 'about' },
  { id: 'careers',   label: 'Careers',       to: '/careers',        dropdown: null },
  { id: 'complaints',label: 'Complaints',    to: '/complaints',     dropdown: null },
  { id: 'branches',  label: 'Branches',      to: '/branches',       dropdown: null },
];

const withSectionDefaults = (items) => (Array.isArray(items) ? items : [])
  .filter(item => item && typeof item === 'object')
  .map(item => ({
    ...item,
    visible: item.visible !== false,
    content: { ...emptySectionContent(), ...(item.content || {}) },
  }));

const defaultNavbar = () => ({
  topBarText: "Responsible lending • Transparent information • Customer first",
  applyBtnText: "Contact Us",
  applyBtnLink: "/contact",
  items: withSectionDefaults(DEFAULT_NAV_ITEMS),
});

export const getNavbar = () => {
  const data = load('navbar', defaultNavbar());

  // Loan Apply CTA was replaced with Contact Us; migrate saved navbars too.
  if (data.applyBtnLink === '/login' || /apply|customer-login/i.test(data.applyBtnLink || '')) {
    data.applyBtnLink = '/contact';
  }
  if (!data.applyBtnText || /apply/i.test(data.applyBtnText)) data.applyBtnText = 'Contact Us';

  // Contact Us is now a button on the right; Complaints is a standalone link.
  if (Array.isArray(data.items)) {
    // Drop invalid entries before any migration touches item.id/item.to.
    data.items = data.items.filter(
      (item) => item && typeof item === 'object' && (item.id || item.to)
    );
    data.items = data.items.filter(
      (item) => !(item.id === 'contact' || item.to === '/contact' || item.dropdown === 'contact')
    );
    data.items = data.items.map((item) =>
      item.to === '/complaints'
        ? { ...item, parent: undefined, dropdown: null, visible: item.visible !== false }
        : item
    );
  }

  // Older saved navbar objects had no items list — migrate them in place.
  if (!Array.isArray(data.items) || data.items.length === 0) {
    data.items = withSectionDefaults(DEFAULT_NAV_ITEMS);
  }

  // Existing saved navbars predate the Branches page — insert it just before
  // Contact Us so the new section appears without wiping any custom sections.
  const hasBranches = data.items.some(i => i.id === 'branches' || i.to === '/branches');
  if (!hasBranches) {
    const branchItem = {
      ...DEFAULT_NAV_ITEMS.find(n => n.id === 'branches'),
      visible: true,
      content: emptySectionContent(),
    };
    const contactIndex = data.items.findIndex(i => i.id === 'contact' || i.to === '/contact');
    if (contactIndex >= 0) data.items.splice(contactIndex, 0, branchItem);
    else data.items.push(branchItem);
  }

  // Existing saved navbars predate the Investor section. Insert the whole
  // Investor group after the Products menu without touching custom sections.
  const hasInvestor = data.items.some(i => i.id === 'investor' || i.to === '/section/investor');
  if (!hasInvestor) {
    const investorGroup = withSectionDefaults(investorNavItems());
    const afterProducts = data.items.findIndex(i => i.id === 'policies' || i.to === '/policies');
    const beforePartner = data.items.findIndex(i => i.id === 'partner' || i.to === '/partner');
    const insertAt = afterProducts >= 0
      ? afterProducts + 1
      : beforePartner >= 0
        ? beforePartner
        : data.items.length;
    data.items.splice(insertAt, 0, ...investorGroup);
  }

  // Existing saved navbars predate the Annual Report page — add it to the
  // Investor dropdown without wiping any custom sections or ordering.
  const hasAnnualReport = data.items.some(
    i => i.id === 'annual-report' || i.to === '/section/annual-report'
  );
  if (!hasAnnualReport) {
    const [annualReport] = withSectionDefaults([
      investorNavItems().find(n => n.id === 'annual-report'),
    ]);
    let insertAt = data.items.length;
    for (let index = data.items.length - 1; index >= 0; index -= 1) {
      if (data.items[index].parent === 'investor') {
        insertAt = index + 1;
        break;
      }
    }
    if (insertAt === data.items.length) {
      const investorIndex = data.items.findIndex(
        i => i.id === 'investor' || i.to === '/section/investor'
      );
      insertAt = investorIndex >= 0 ? investorIndex + 1 : data.items.length;
    }
    data.items.splice(insertAt, 0, annualReport);
  }

  // Existing saved navbars kept EMI Calculator, Policies and Gallery as
  // top-level links. Move them into their new dropdowns without losing any
  // custom sections, labels, links, images or ordering. Complaints now stays
  // as a standalone link because the Contact Us dropdown was removed.
  const parentByRoute = {
    '/emi-calculator': 'products',
    '/policies': 'products',
    '/gallery': 'about',
  };
  const parentById = {
    emi: 'products',
    policies: 'products',
    gallery: 'about',
  };
  data.items = data.items.map(item => {
    const next = { ...item };
    const route = String(next.to || '').toLowerCase();
    const parent = parentById[next.id] || parentByRoute[route];
    if (parent) next.parent = parent;
    if (next.id === 'products' || route === '/products') next.dropdown = 'products';
    if (next.id === 'policies' || route === '/policies') next.dropdown = null;
    return next;
  });

  // Make sure every item has the fields the admin editor and pages expect.
  data.items = withSectionDefaults(data.items);

  return data;
};
export const saveNavbar = (data) => save('navbar', data);

/** Create a brand-new section. It is appended to the list (just before Footer). */
export const createNavSection = (label = 'New Section') => {
  const base = String(label).toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'new-section';
  return {
    id: `section-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    label,
    to: `/section/${base}`,
    dropdown: null,
    visible: true,
    content: emptySectionContent(),
  };
};

// ─── Branches ────────────────────────────────────────────────────────────────
export const getBranches = () => {
  const data = load('branches', []);
  if (!Array.isArray(data)) return [];
  return data.filter(b => b && typeof b === 'object').map((b, index) => ({
    id: b.id || `branch-${index + 1}`,
    name: String(b.name || '').trim(),
    address: String(b.address || '').trim(),
    jioTag: String(b.jioTag || '').trim(),
    image: typeof b.image === 'string' ? b.image : '',
    createdAt: b.createdAt || new Date().toISOString(),
  }));
};
export const saveBranches = (data) => save('branches', data);

// ─── Footer ──────────────────────────────────────────────────────────────────
export const getFooter = () => load('footer', {
  ctaHeading: "Ready to take the next step?",
  ctaSubtext: "Submit an application and our team will get in touch with you.",
  disclaimer: "All loan products are subject to eligibility, verification and applicable approval processes. Information marked as \"to be updated\" is placeholder content pending official company data.",
  copyright: "© 2026 Ramaiah Capital. All Rights Reserved.",
});
export const saveFooter = (data) => save('footer', data);

// ─── Images ──────────────────────────────────────────────────────────────────
export const getImages = () => {
  const data = load('images', {
    logo: '/images/logo.png',
    hero: '/images/hero-image-1.jpg',
    ceo: '/assets/ceo.jpeg',
    gallery: ['/assets/gallery_1.jpg', '/assets/gallery_2.jpg', '/assets/gallery_3.jpg'],
  });
  // Saved data from before the new CEO photo was added still points at the old
  // PNG. Move only that default across; custom uploads are left untouched.
  if (data.ceo === '/assets/ceo.png') data.ceo = '/assets/ceo.jpeg';
  // Move the old default hero image to the newly added photo. Custom uploads
  // are left untouched.
  if (!data.hero || data.hero === '/images/hero.jpg') data.hero = '/images/hero-image-1.jpg';
  return data;
};
export const saveImages = (data) => save('images', data);

// ─── Email Notifications ─────────────────────────────────────────────────────
export const DEFAULT_EMAIL_NOTIFICATION_SETTINGS = {
  enabled: true,
  provider: 'google_email_api',
  connectedEmail: '',
  senderName: 'Ramaiah Capital',
  replyToEmail: '',
  // Placeholders for Google Email API (Gmail API / OAuth2 / Backend endpoint)
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '275557162783-58ac5hl8dvihvst38n7vph88s4b12j50.apps.googleusercontent.com',
  googleAccessToken: '',
  apiEndpoint: '',
  // Delivery modes
  sendToApplicant: true,
  notifyConnectedEmail: true,
  // Per-form triggers and templates
  triggers: {
    loanApplication: {
      enabled: true,
      label: 'Loan Applications',
      subject: 'Application Received ({{reference}}) - Ramaiah Capital',
      body: 'Dear {{name}},\n\nThank you for applying for {{product}} at Ramaiah Capital.\nYour reference number is {{reference}}.\n\nOur team will review your application and contact you shortly.\n\nRegards,\n{{senderName}}',
    },
    careerApplication: {
      enabled: true,
      label: 'Career Applications',
      subject: 'Career Application Received - {{jobTitle}}',
      body: 'Dear {{name}},\n\nThank you for applying for the {{jobTitle}} position at Ramaiah Capital.\nWe have received your application on {{date}}.\n\nOur HR team will review your profile and reach out if shortlisted.\n\nRegards,\n{{senderName}}',
    },
    contact: {
      enabled: true,
      label: 'Contact Enquiries',
      subject: 'We Received Your Message - Ramaiah Capital',
      body: 'Dear {{name}},\n\nThank you for contacting Ramaiah Capital. We have received your enquiry and our team will respond to you shortly.\n\nRegards,\n{{senderName}}',
    },
    complaint: {
      enabled: true,
      label: 'Complaints / Grievance',
      subject: 'Complaint Registered ({{reference}}) - Ramaiah Capital',
      body: 'Dear {{name}},\n\nYour complaint has been registered with reference number {{reference}}.\nOur Grievance Redressal team will review and get back to you.\n\nRegards,\n{{senderName}}',
    },
    partnerEnquiry: {
      enabled: true,
      label: 'Partner Enquiries',
      subject: 'Partnership Enquiry Received - Ramaiah Capital',
      body: 'Dear {{name}},\n\nThank you for your partnership enquiry on behalf of {{organization}}. Our partnerships team will review your request and connect with you shortly.\n\nRegards,\n{{senderName}}',
    },
  },
};

export const getEmailNotificationSettings = () => {
  const saved = load('emailNotifications', DEFAULT_EMAIL_NOTIFICATION_SETTINGS);
  return {
    ...DEFAULT_EMAIL_NOTIFICATION_SETTINGS,
    ...(saved && typeof saved === 'object' ? saved : {}),
    googleClientId: saved?.googleClientId || DEFAULT_EMAIL_NOTIFICATION_SETTINGS.googleClientId,
    triggers: {
      ...DEFAULT_EMAIL_NOTIFICATION_SETTINGS.triggers,
      ...(saved?.triggers || {}),
    },
  };
};

export const saveEmailNotificationSettings = (data) => save('emailNotifications', data);

export const getEmailNotificationLogs = () => {
  const logs = load('emailNotificationLogs', []);
  return Array.isArray(logs) ? logs : [];
};

export const appendEmailNotificationLog = (entry) => {
  const current = getEmailNotificationLogs();
  const next = [entry, ...current].slice(0, 50);
  return save('emailNotificationLogs', next);
};

export const clearEmailNotificationLogs = () => save('emailNotificationLogs', []);

// ─── Admin Roles ─────────────────────────────────────────────────────────────
export const DEFAULT_ADMIN_ROLES = [
  {
    id: ROLES.SUPER_ADMIN,
    name: 'Super Admin',
    permissions: DEFAULT_ROLE_PERMISSIONS[ROLES.SUPER_ADMIN] || [],
    isSystem: true,
  },
  {
    id: ROLES.HR,
    name: 'HR Manager',
    permissions: DEFAULT_ROLE_PERMISSIONS[ROLES.HR] || [],
    isSystem: true,
  },
  {
    id: ROLES.CONTENT_MANAGER,
    name: 'Content Manager',
    permissions: DEFAULT_ROLE_PERMISSIONS[ROLES.CONTENT_MANAGER] || [],
    isSystem: true,
  },
  {
    id: ROLES.LOAN_OFFICER,
    name: 'Loan Officer',
    permissions: DEFAULT_ROLE_PERMISSIONS[ROLES.LOAN_OFFICER] || [],
    isSystem: true,
  },
];

export const getAdminRoles = () => {
  const saved = load('adminRoles', null);
  if (!Array.isArray(saved) || saved.length === 0) {
    return DEFAULT_ADMIN_ROLES;
  }
  const byId = new Map(saved.map((r) => [r.id, r]));
  const merged = [...saved];
  for (const def of DEFAULT_ADMIN_ROLES) {
    if (!byId.has(def.id)) {
      merged.unshift(def);
    }
  }
  return merged;
};

export const saveAdminRoles = (roles) => save('adminRoles', roles);

// ─── Reset all ───────────────────────────────────────────────────────────────
export const resetContent = () => {
  const keys = ['companyInfo','hero','quickActions','aboutSection','aboutPage','whyChoose','howItWorks',
   'ctaBanner','loanProducts','faqData','careersPage','navbar','branches','footer','images'];
  keys.forEach(k => removeCached(k));
  // Career applications are a collection, not site content, so they are not
  // reset here and must stay in the cache.
  deleteContentValues(keys);
  dispatch();
};


// Get policies
export const getPolicies = () => {
  const stored = load('policies', []);
  return Array.isArray(stored) ? stored : [];
};

// Save policies
export const savePolicies = (data) => {
  save('policies', data);
};

// ─── Testimonials ────────────────────────────────────────────────────────────
const defaultTestimonials = () => ({
  approved: [
    {
      id: 1736000000000,
      name: "Rajesh Kumar",
      phone: "+91 98765 43210",
      text: "Ramaiah Capital provided me with a personal loan when I needed it the most. The process was transparent and the team was very supportive throughout.",
      status: "approved",
      submittedAt: new Date('2025-01-01').toISOString(),
      approvedAt: new Date('2025-01-01').toISOString(),
    },
    {
      id: 1736000000001,
      name: "Priya Sharma",
      phone: "+91 98765 43211",
      text: "Excellent service! The interest rates were competitive and the documentation process was hassle-free. Highly recommend Ramaiah Capital for business loans.",
      status: "approved",
      submittedAt: new Date('2025-01-02').toISOString(),
      approvedAt: new Date('2025-01-02').toISOString(),
    }
  ],
  pending: []
});

export const getTestimonials = () => {
  const stored = load('testimonials', null);
  if (!stored || typeof stored !== 'object') return defaultTestimonials();
  return {
    approved: Array.isArray(stored.approved) ? stored.approved : [],
    pending: Array.isArray(stored.pending) ? stored.pending : [],
  };
};

export const saveTestimonials = (data) => save('testimonials', data);

// Submit a new testimonial (from public form)
export const submitTestimonial = (testimonial) => {
  const current = getTestimonials();
  const newTestimonial = {
    id: Date.now(),
    name: testimonial.name,
    phone: testimonial.phone,
    text: testimonial.text,
    status: 'pending',
    submittedAt: new Date().toISOString(),
  };
  
  current.pending.push(newTestimonial);
  saveTestimonials(current);
  return newTestimonial;
};

// Approve a testimonial (move from pending to approved)
export const approveTestimonial = (id) => {
  const current = getTestimonials();
  const index = current.pending.findIndex(t => t.id === id);
  
  if (index !== -1) {
    const testimonial = { ...current.pending[index], status: 'approved', approvedAt: new Date().toISOString() };
    current.pending.splice(index, 1);
    current.approved.push(testimonial);
    saveTestimonials(current);
    return true;
  }
  return false;
};

// Reject/Delete a testimonial
export const rejectTestimonial = (id, isPending = true) => {
  const current = getTestimonials();
  
  if (isPending) {
    current.pending = current.pending.filter(t => t.id !== id);
  } else {
    current.approved = current.approved.filter(t => t.id !== id);
  }
  
  saveTestimonials(current);
  return true;
};

// ─── Loan Applications ───────────────────────────────────────────────────────
// Applications may be stored under two collections:
//   - loanApplications: used by the current Apply form and admin manager
//   - legacyLoanApplications: used by the demo dashboard / older form versions
// The admin manager reads both so submissions are never missed.
const LOAN_KEY = 'loanApplications';
const LEGACY_LOAN_KEY = 'legacyLoanApplications';

const readArray = (key) => {
  const value = load(key, []);
  return Array.isArray(value) ? value : [];
};

const writeArray = (key, data, collectionName = '') => {
  const list = Array.isArray(data) ? data : [];
  setCached(key, list);
  if (collectionName) replaceCollection(collectionName, list);
  return true;
};

const matchApplication = (app, id) =>
  app && (String(app.id) === String(id) || app.reference === id || app.referenceNumber === id);

const normalizeLegacyApplication = (app) => {
  const reference = app.referenceNumber || app.reference || '';
  const submittedAt = app.submittedAt || app.createdAt || new Date().toISOString();
  return {
    id: app.id || reference,
    referenceNumber: reference,
    fullName: app.fullName || app.name || '',
    phone: app.phone || app.mobile || '',
    email: app.email || '',
    dob: app.dob || '',
    employmentType: app.employmentType || '',
    monthlyIncome: app.monthlyIncome || '',
    loanAmount: app.loanAmount || '',
    loanProduct: app.loanProduct || '',
    loanPurpose: app.loanPurpose || app.loanProduct || '',
    city: app.city || '',
    state: app.state || '',
    address: app.address || '',
    contactMethod: app.contactMethod || '',
    message: app.message || '',
    status: app.status || 'pending',
    statusNotes: app.statusNotes || '',
    submittedAt,
    lastUpdated: app.lastUpdated || app.createdAt || submittedAt,
  };
};

export const getLoanApplications = () => {
  const current = readArray(LOAN_KEY);
  const legacy = readArray(LEGACY_LOAN_KEY);

  const seenReferences = new Set(
    current.map(app => app.referenceNumber || app.reference).filter(Boolean)
  );
  const seenIds = new Set(current.map(app => String(app.id)).filter(Boolean));

  const extra = legacy
    .filter(app => {
      const reference = app.referenceNumber || app.reference;
      return !(reference && seenReferences.has(reference)) && !seenIds.has(String(app.id));
    })
    .map(normalizeLegacyApplication);

  return [...current, ...extra].sort((a, b) => {
    const timeA = new Date(a.submittedAt || a.createdAt || 0).getTime();
    const timeB = new Date(b.submittedAt || b.createdAt || 0).getTime();
    return timeB - timeA;
  });
};

export const saveLoanApplications = (data) => {
  writeArray(LOAN_KEY, data, 'loanApplications');
  dispatch();
};

// Submit a new loan application (from public form)
export const submitLoanApplication = (application, { skipEmail = false } = {}) => {
  const refNumber = `RC${Date.now().toString().slice(-8)}`;

  const newApplication = {
    id: Date.now(),
    referenceNumber: refNumber,
    ...application,
    status: 'pending',
    submittedAt: new Date().toISOString(),
    lastUpdated: new Date().toISOString(),
  };

  // Primary store used by the admin manager.
  const applications = readArray(LOAN_KEY);
  writeArray(LOAN_KEY, [newApplication, ...applications], 'loanApplications');

  // Mirror into the legacy store so the demo dashboard stays in sync too.
  const legacy = readArray(LEGACY_LOAN_KEY);
  writeArray(LEGACY_LOAN_KEY, [
    { ...newApplication, reference: refNumber, createdAt: newApplication.submittedAt },
    ...legacy,
  ], 'legacyLoanApplications');

  dispatch();

  if (!skipEmail) {
    // Trigger automatic email notification (non-blocking)
    import('./emailService')
      .then(({ triggerSubmissionEmail }) => triggerSubmissionEmail('loanApplication', newApplication))
      .catch(() => {});
  }

  return { success: true, referenceNumber: refNumber, application: newApplication };
};

export const submitLoanApplicationAsync = async (application) => {
  const result = submitLoanApplication(application, { skipEmail: true });
  try {
    const { triggerSubmissionEmail } = await import('./emailService');
    await triggerSubmissionEmail('loanApplication', result.application);
  } catch {
    // Non-blocking: application is already saved
  }
  await takeSupabaseResults();
  return result;
};

// Update application status in both stores
export const updateApplicationStatus = (id, newStatus, notes = '') => {
  let updated = false;
  const timestamp = new Date().toISOString();

  const stores = [
    [LOAN_KEY, 'loanApplications'],
    [LEGACY_LOAN_KEY, 'legacyLoanApplications'],
  ];
  for (const [key, collectionName] of stores) {
    const applications = readArray(key);
    const index = applications.findIndex(app => matchApplication(app, id));
    if (index !== -1) {
      applications[index] = {
        ...applications[index],
        status: newStatus,
        statusNotes: notes,
        lastUpdated: timestamp,
      };
      writeArray(key, applications, collectionName);
      updated = true;
    }
  }

  if (updated) dispatch();
  return updated;
};

// Delete application from both stores
export const deleteApplication = (id) => {
  let deleted = false;

  const stores = [
    [LOAN_KEY, 'loanApplications'],
    [LEGACY_LOAN_KEY, 'legacyLoanApplications'],
  ];
  for (const [key, collectionName] of stores) {
    const applications = readArray(key);
    const filtered = applications.filter(app => !matchApplication(app, id));
    if (filtered.length !== applications.length) {
      writeArray(key, filtered, collectionName);
      deleted = true;
    }
  }

  if (deleted) dispatch();
  return deleted;
};
