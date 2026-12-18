import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard, FileText, Image, Users, LogOut, Save, Upload,
  Trash2, Plus, Edit3, Eye, EyeOff, ChevronDown, ChevronRight, ChevronUp, Home,
  Briefcase, HelpCircle, Settings, Layers, MessageSquare, Navigation, GripVertical, Phone, UserCog, MapPin, RefreshCw,
  Loader2, AlertCircle, CheckCircle2, Mail, AlertTriangle, X, Handshake, Tag,
} from 'lucide-react';
import {
  getCompanyInfo, saveCompanyInfo,
  getGrievanceRedressal, saveGrievanceRedressal,
  getHero, saveHero,
  getQuickActions, saveQuickActions,
  getAboutSection, saveAboutSection,
  getAboutPage, saveAboutPage,
  getWhyChoose, saveWhyChoose,
  getHowItWorks, saveHowItWorks,
  getCtaBanner, saveCtaBanner,
  getLoanProducts, saveLoanProducts,
  getPolicies, savePolicies,
  getTestimonials, saveTestimonials, approveTestimonial, rejectTestimonial,
  getFaq, saveFaq,
  getCareersPage, saveCareersPage, JOB_TITLES, JOB_CATEGORIES,
  getNavbar, saveNavbar,
  getFooter, saveFooter,
  getImages, saveImages,
  getTopManagement, saveTopManagement,
  getBoardOfDirectors, saveBoardOfDirectors,
} from '../services/contentService';
import { PERMISSIONS } from '../services/userManagementService';
import { getPolicyDetails } from '../data/policyContent';
import { getContacts, getComplaints, getPartnerEnquiries, deleteContact, deleteComplaint, deletePartnerEnquiry } from '../services/customerService';
import AccountManagement from '../components/AccountManagement';
import NavbarSectionManager from '../components/NavbarSectionManager';
import BranchesManager from '../components/BranchesManager';
import PeopleSectionManager from '../components/PeopleSectionManager';
import useSeo from '../hooks/useSeo';
import RichTextEditor from '../components/RichTextEditor';
import CareerApplicationsManager from '../components/CareerApplicationsManager';
import EmailNotificationManager from '../components/EmailNotificationManager';
import SectionListEditor from '../components/SectionListEditor';
import FaqManager from '../components/FaqManager';
import MetaTagsManager from '../components/MetaTagsManager';
import { useAdminConfirm } from '../components/AdminConfirmModal';
import AdminPagination from '../components/AdminPagination';
import { takeSupabaseResults, fetchPaginatedCollection } from '../services/supabaseSync';
import { uploadImage } from '../services/storageService';

// ─── Reusable components ────────────────────────────────────────────────────
const Input = ({ label, value, onChange, type = 'text', placeholder = '' }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
    <input
      type={type}
      value={value ?? ''}
      onChange={onChange}
      placeholder={placeholder}
      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent"
    />
  </div>
);

const Textarea = ({ label, value, onChange, rows = 3, placeholder = '' }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
    <textarea
      value={value ?? ''}
      onChange={onChange}
      rows={rows}
      placeholder={placeholder}
      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent"
    />
  </div>
);

const Select = ({ label, value, onChange, options = [] }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
    <select
      value={value ?? ''}
      onChange={onChange}
      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent"
    >
      <option value="">Select…</option>
      {options.map(option => <option key={option} value={option}>{option}</option>)}
    </select>
  </div>
);

const SectionTitle = ({ children }) => (
  <h2 className="text-xl font-bold text-gray-900 mb-4">{children}</h2>
);

const plainDescription = (html) => String(html || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();

const validateProduct = (product, products, index) => {
  if (!product?.name?.trim()) return 'Product name is required.';
  if (!product?.slug?.trim()) return 'Product slug is required.';
  const duplicate = products.some((other, i) =>
    i !== index && String(other?.slug || '').trim().toLowerCase() === product.slug.trim().toLowerCase()
  );
  if (duplicate) return 'Another product already uses this slug.';
  return '';
};

const validateCareerJob = (job, jobs, index) => {
  if (!job?.title?.trim()) return 'Job title is required.';
  if (!job?.category?.trim()) return 'Job category is required.';
  if (!plainDescription(job.description)) return 'Job description is required.';
  const duplicate = jobs.some((other, i) =>
    i !== index && String(other?.title || '').trim().toLowerCase() === job.title.trim().toLowerCase()
  );
  if (duplicate) return 'A career with this job title already exists.';
  return '';
};

const validateAdminContent = ({ company, hero, navbar, products, careers }, activeTab) => {
  const errors = [];
  const check = (tab) => !activeTab || activeTab === tab;

  if (check('company')) {
    if (!company?.name?.trim()) errors.push('Company name is required.');
    if (!company?.email?.trim()) errors.push('Company email is required.');
    else if (!/^\S+@\S+\.\S+$/.test(company.email.trim())) errors.push('Company email is invalid.');
    if (!company?.address?.trim()) errors.push('Company address is required.');
  }

  if (check('hero')) {
    if (!hero?.heading1?.trim() || !hero?.heading2?.trim()) errors.push('Hero heading is required.');
    if (!hero?.primaryCtaLink?.trim()) errors.push('Hero button link is required.');
  }

  if (check('navbar')) {
    const seenRoutes = new Set();
    (Array.isArray(navbar?.items) ? navbar.items : []).forEach((item, index) => {
      if (!item || typeof item !== 'object') return;
      if (!item.label?.trim()) errors.push(`Navbar item ${index + 1} needs a label.`);
      if (!item.to?.trim()) errors.push(`Navbar item ${index + 1} needs a link.`);
      if (item.to && seenRoutes.has(item.to)) errors.push(`Duplicate navbar link: ${item.to}`);
      if (item.to) seenRoutes.add(item.to);
    });
  }

  if (check('products')) {
    const seenSlugs = new Set();
    (Array.isArray(products) ? products : []).forEach((product, index) => {
      if (!product?.name?.trim()) errors.push(`Loan product ${index + 1} needs a name.`);
      if (!product?.slug?.trim()) errors.push(`Loan product ${index + 1} needs a slug.`);
      else if (seenSlugs.has(product.slug.trim())) errors.push(`Duplicate product slug: ${product.slug}`);
      else seenSlugs.add(product.slug.trim());
    });
  }

  if (check('careers')) {
    (Array.isArray(careers?.jobs) ? careers.jobs : []).forEach((job, index) => {
      if (!job?.title?.trim()) errors.push(`Career ${index + 1} needs a job title.`);
      if (!job?.category?.trim()) errors.push(`Career ${index + 1} needs a category.`);
      if (!plainDescription(job?.description)) errors.push(`Career ${index + 1} needs a description.`);
    });
  }

  return errors;
};

const SubTitle = ({ children }) => (
  <h3 className="text-base font-semibold text-gray-800 mb-3">{children}</h3>
);

const ItemCard = ({ title, onDelete, children }) => (
  <div className="border border-gray-200 rounded-lg p-4 space-y-3">
    <div className="flex justify-between items-center">
      <span className="font-medium text-sm text-gray-700">{title}</span>
      {onDelete && (
        <button onClick={onDelete} className="text-red-500 hover:text-red-700">
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </div>
    {children}
  </div>
);

const AddBtn = ({ onClick, label }) => (
  <button
    onClick={onClick}
    className="flex items-center gap-2 px-3 py-2 bg-[#fff5f6] text-[#e63847] border border-red-200 rounded-lg text-sm hover:bg-red-100 transition-colors"
  >
    <Plus className="w-4 h-4" /> {label}
  </button>
);

// ─── Drag and Drop Image Uploader ────────────────────────────────────────────
const ImageUploader = ({ onUpload, currentImage = null, label = "Upload Image", aspectRatio = "auto" }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const uploadFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    setIsUploading(true);
    try {
      const url = await uploadImage(file);
      onUpload(url);
    } catch (error) {
      window.alert(error?.message || 'Could not upload that image.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    uploadFile(e.dataTransfer.files?.[0]);
  };

  const handleFileSelect = (e) => {
    uploadFile(e.target.files?.[0]);
    e.target.value = '';
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      
      {currentImage && (
        <div className="relative w-full max-w-xs border-2 border-gray-200 rounded-lg overflow-hidden bg-gray-50">
          <img 
            src={currentImage} 
            alt="Preview" 
            className="w-full h-auto object-contain"
            style={{ aspectRatio: aspectRatio }}
          />
        </div>
      )}
      
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
          isDragging 
            ? 'border-[#e63847] bg-[#fff5f6]' 
            : 'border-gray-300 bg-gray-50 hover:border-[#e63847]'
        }`}
      >
        <Upload className="w-8 h-8 mx-auto text-gray-400 mb-2" />
        <p className="text-sm text-gray-600 mb-2">
          {isUploading ? (
            'Uploading…'
          ) : (
            <>
              <span className="font-semibold text-[#e63847]">Click to upload</span> or drag and drop
            </>
          )}
        </p>
        <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
        <input
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
          id={`file-upload-${label.replace(/\s/g, '-')}`}
        />
        <label
          htmlFor={`file-upload-${label.replace(/\s/g, '-')}`}
          className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer transition-colors"
        >
          <Upload className="w-4 h-4" />
          Select File
        </label>
      </div>
    </div>
  );
};

// ─── Tab definitions ─────────────────────────────────────────────────────────
const tabs = [
  { id: 'company',   label: 'Company Info',  icon: FileText, permission: PERMISSIONS.COMPANY_INFO },
  { id: 'navbar',    label: 'Navbar',        icon: Navigation, permission: PERMISSIONS.NAVBAR },
  { id: 'branches',  label: 'Branches',      icon: MapPin, permission: PERMISSIONS.BRANCHES },
  { id: 'hero',      label: 'Hero Section',  icon: Home, permission: PERMISSIONS.HERO_SECTION },
  { id: 'quick',     label: 'Quick Actions', icon: Layers, permission: PERMISSIONS.QUICK_ACTIONS },
  { id: 'whychoose', label: 'Why Choose Us', icon: LayoutDashboard, permission: PERMISSIONS.WHY_CHOOSE },
  { id: 'howitworks',label: 'How It Works',  icon: Settings, permission: PERMISSIONS.HOW_IT_WORKS },
  { id: 'about',     label: 'About (Home)',  icon: Users, permission: PERMISSIONS.ABOUT_SECTION },
  { id: 'aboutpage', label: 'About Page',    icon: FileText, permission: PERMISSIONS.ABOUT_PAGE },
  { id: 'top-management', label: 'Top Management', icon: Users, permission: PERMISSIONS.ABOUT_PAGE },
  { id: 'board-of-directors', label: 'Board of Directors', icon: Users, permission: PERMISSIONS.ABOUT_PAGE },
  { id: 'cta',       label: 'CTA Banner',    icon: MessageSquare, permission: PERMISSIONS.CTA_BANNER },
  { id: 'products',  label: 'Loan Products', icon: Briefcase, permission: PERMISSIONS.LOAN_PRODUCTS },
  { id: 'product-gallery', label: 'Product Gallery', icon: Image, permission: PERMISSIONS.LOAN_PRODUCTS },
  { id: 'policies',  label: 'Policies',      icon: FileText, permission: PERMISSIONS.POLICIES },
  { id: 'testimonials', label: 'Testimonials', icon: MessageSquare, permission: PERMISSIONS.TESTIMONIALS },
  { id: 'contacts',   label: 'Contacts',      icon: Mail, permission: PERMISSIONS.CONTACTS },
  { id: 'complaints', label: 'Complaints',    icon: MessageSquare, permission: PERMISSIONS.COMPLAINTS },
  { id: 'partners',   label: 'Partner Enquiries', icon: Handshake, permission: PERMISSIONS.CONTACTS },
  { id: 'faq',       label: 'FAQ',           icon: HelpCircle, permission: PERMISSIONS.FAQ },
  { id: 'careers',   label: 'Careers',       icon: Briefcase, permission: PERMISSIONS.CAREERS },
  { id: 'career-applications', label: 'Career Applications', icon: FileText, permission: PERMISSIONS.CAREERS },
  { id: 'footer',    label: 'Footer',        icon: FileText, permission: PERMISSIONS.FOOTER },
  { id: 'images',    label: 'Images',        icon: Image, permission: PERMISSIONS.IMAGES },
  { id: 'meta-tags', label: 'Meta Tags',     icon: Tag, permission: PERMISSIONS.COMPANY_INFO },
  { id: 'email-notifications', label: 'Email Notifications', icon: Mail, permission: PERMISSIONS.EMAIL_NOTIFICATIONS },
  { id: 'accounts',  label: 'Accounts',      icon: UserCog, permission: PERMISSIONS.ACCOUNT_MANAGEMENT },
];

const sidebarGroups = [
  { id: 'company', type: 'item' },
  {
    id: 'site-navigation',
    type: 'group',
    label: 'Site & Navigation',
    icon: Navigation,
    children: ['navbar', 'branches', 'footer', 'images'],
  },
  {
    id: 'home-content',
    type: 'group',
    label: 'Home & About Pages',
    icon: Home,
    children: ['hero', 'quick', 'whychoose', 'howitworks', 'about', 'aboutpage', 'top-management', 'board-of-directors', 'cta'],
  },
  { id: 'products', type: 'item' },
  { id: 'product-gallery', type: 'item' },
  { id: 'policies', type: 'item' },
  {
    id: 'submissions',
    type: 'group',
    label: 'Submissions & Enquiries',
    icon: MessageSquare,
    children: ['contacts', 'complaints', 'partners', 'testimonials'],
  },
  { id: 'faq', type: 'item' },
  {
    id: 'careers-hiring',
    type: 'group',
    label: 'Careers & Hiring',
    icon: Briefcase,
    children: ['careers', 'career-applications'],
  },
  { id: 'email-notifications', type: 'item' },
  { id: 'meta-tags', type: 'item' },
  { id: 'accounts', type: 'item' },
];

// ─── Main component ───────────────────────────────────────────────────────────
export default function AdminDashboard() {
  useSeo('Admin Dashboard | Ramaiah Capital', 'Ramaiah Capital Admin Dashboard', { noIndex: true });
  const { tab: routeTab } = useParams();
  const navigate = useNavigate();
  const { logout, currentUser, checkPermission } = useAuth();

  // Filter tabs based on user permissions
  const availableTabs = tabs.filter(tab => checkPermission(tab.permission));
  const fallbackTab = availableTabs[0]?.id || 'company';
  const activeTab = availableTabs.some((t) => t.id === routeTab) ? routeTab : fallbackTab;

  const [openGroup, setOpenGroup] = useState(() => {
    const parent = sidebarGroups.find((g) => g.type === 'group' && g.children.includes(activeTab));
    return parent ? parent.id : null;
  });
  const [saveStatus, setSaveStatus] = useState('idle'); // idle | saving | success | warning | error
  const [saveMessage, setSaveMessage] = useState('');
  const [saveErrors, setSaveErrors] = useState([]);
  const saveTimerRef = useRef(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [unsavedSwitchPrompt, setUnsavedSwitchPrompt] = useState(null);
  const { confirm, confirmModal } = useAdminConfirm();

  const performTabSwitch = (tabId, closeGroup = false) => {
    if (closeGroup) setOpenGroup(null);
    if (routeTab !== tabId) {
      navigate(`/admin/dashboard/${tabId}`);
    }
    if (mainRef.current) {
      mainRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  // All state
  const [companyData,    setCompanyData]    = useState(getCompanyInfo);
  const [heroData,       setHeroData]       = useState(getHero);
  const [quickData,      setQuickData]      = useState(getQuickActions);
  const [aboutSecData,   setAboutSecData]   = useState(getAboutSection);
  const [aboutPageData,  setAboutPageData]  = useState(getAboutPage);
  const [whyChooseData,  setWhyChooseData]  = useState(getWhyChoose);
  const [howItWorksData, setHowItWorksData] = useState(getHowItWorks);
  const [ctaData,        setCtaData]        = useState(getCtaBanner);
  const [productsData,   setProductsData]   = useState(getLoanProducts);
  const [policiesData,   setPoliciesData]   = useState(() => getPolicyDetails());
  const [expandedPolicyIndex, setExpandedPolicyIndex] = useState(null);
  const [testimonialsData, setTestimonialsData] = useState(getTestimonials);
  const [contactsData,   setContactsData]   = useState(getContacts);
  const [complaintsData, setComplaintsData] = useState(getComplaints);
  const [partnersData,   setPartnersData]   = useState(getPartnerEnquiries);
  const [contactsPage, setContactsPage] = useState(1);
  const [contactsPageSize, setContactsPageSize] = useState(10);
  const [contactsTotal, setContactsTotal] = useState(() => getContacts().length);
  const [expandedContactId, setExpandedContactId] = useState(null);
  const [complaintsPage, setComplaintsPage] = useState(1);
  const [complaintsPageSize, setComplaintsPageSize] = useState(10);
  const [complaintsTotal, setComplaintsTotal] = useState(() => getComplaints().length);
  const [expandedComplaintId, setExpandedComplaintId] = useState(null);
  const [partnersPage, setPartnersPage] = useState(1);
  const [partnersPageSize, setPartnersPageSize] = useState(10);
  const [partnersTotal, setPartnersTotal] = useState(() => getPartnerEnquiries().length);
  const [expandedPartnerId, setExpandedPartnerId] = useState(null);
  const [grievanceData, setGrievanceData] = useState(getGrievanceRedressal);
  const [showGrievanceEditor, setShowGrievanceEditor] = useState(false);
  const [savingGrievance, setSavingGrievance] = useState(false);
  const [testimonialsPage, setTestimonialsPage] = useState(1);
  const [testimonialsPageSize, setTestimonialsPageSize] = useState(10);
  const [expandedTestimonialId, setExpandedTestimonialId] = useState(null);
  const [faqData,        setFaqData]        = useState(getFaq);
  const [careersData,    setCareersData]    = useState(getCareersPage);
  const [navbarData,     setNavbarData]     = useState(getNavbar);
  const [footerData,     setFooterData]     = useState(getFooter);
  const [images,         setImages]         = useState(getImages);

  // Careers uses fixed choices; saved custom values are kept so old data stays visible.
  const careerJobs = Array.isArray(careersData.jobs) ? careersData.jobs : [];
  const jobTitleOptions = [...new Set([
    ...JOB_TITLES,
    ...careerJobs.map(j => j.title).filter(Boolean),
  ])];
  const jobCategoryOptions = [...new Set([
    ...JOB_CATEGORIES,
    ...careerJobs.map(j => j.category || j.dept).filter(Boolean),
  ])];
  
  // Drag and drop state for gallery reordering
  const [draggedIndex, setDraggedIndex] = useState(null);

  // Loan products are collapsed by default in the admin list
  const [expandedProductIndex, setExpandedProductIndex] = useState(null);
  const [selectedGalleryProductIdx, setSelectedGalleryProductIdx] = useState(0);
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [openProductSubSection, setOpenProductSubSection] = useState(null);
  const [expandedProductFaqIndex, setExpandedProductFaqIndex] = useState(null);
  const [draggedProductIndex, setDraggedProductIndex] = useState(null);
  // Careers are edited one at a time instead of expanding every job form.
  const [editingJobId, setEditingJobId] = useState(null);
  const [careerDraftSnapshot, setCareerDraftSnapshot] = useState(null);
  const [productDraftSnapshot, setProductDraftSnapshot] = useState(null);
  const mainRef = useRef(null);

  useEffect(() => {
    setCompanyData(getCompanyInfo());
    setGrievanceData(getGrievanceRedressal());
    setHeroData(getHero());
    setQuickData(getQuickActions());
    setAboutSecData(getAboutSection());
    setAboutPageData(getAboutPage());
    setWhyChooseData(getWhyChoose());
    setHowItWorksData(getHowItWorks());
    setCtaData(getCtaBanner());
    setProductsData(getLoanProducts());
    setPoliciesData(getPolicyDetails());
    setTestimonialsData(getTestimonials());
    setContactsData(getContacts());
    setComplaintsData(getComplaints());
    setPartnersData(getPartnerEnquiries());
    setFaqData(getFaq());
    setCareersData(getCareersPage());
    setNavbarData(getNavbar());
    setFooterData(getFooter());
    setImages(getImages());
  }, []);

  useEffect(() => {
    if (availableTabs.length > 0 && routeTab !== activeTab) {
      navigate(`/admin/dashboard/${activeTab}`, { replace: true });
    }
    const parent = sidebarGroups.find((g) => g.type === 'group' && g.children.includes(activeTab));
    if (parent) {
      setOpenGroup(parent.id);
    }
    const activeMeta = tabs.find((t) => t.id === activeTab);
    document.title = `${activeMeta?.label || 'Dashboard'} | Admin | Ramaiah Capital`;
  }, [activeTab, routeTab, availableTabs.length, navigate]);

  const loadContactsPage = async (page = contactsPage, pageSize = contactsPageSize) => {
    const res = await fetchPaginatedCollection('contacts', { page, pageSize });
    setContactsData(res.items);
    setContactsTotal(res.total);
  };

  const loadComplaintsPage = async (page = complaintsPage, pageSize = complaintsPageSize) => {
    const res = await fetchPaginatedCollection('complaints', { page, pageSize });
    setComplaintsData(res.items);
    setComplaintsTotal(res.total);
  };

  const loadPartnersPage = async (page = partnersPage, pageSize = partnersPageSize) => {
    const res = await fetchPaginatedCollection('partnerEnquiries', { page, pageSize });
    setPartnersData(res.items);
    setPartnersTotal(res.total);
  };

  useEffect(() => {
    if (activeTab === 'contacts') {
      loadContactsPage(contactsPage, contactsPageSize).catch(() => {});
    }
  }, [activeTab, contactsPage, contactsPageSize]);

  useEffect(() => {
    if (activeTab === 'complaints') {
      loadComplaintsPage(complaintsPage, complaintsPageSize).catch(() => {});
    }
  }, [activeTab, complaintsPage, complaintsPageSize]);

  useEffect(() => {
    if (activeTab === 'partners') {
      loadPartnersPage(partnersPage, partnersPageSize).catch(() => {});
    }
  }, [activeTab, partnersPage, partnersPageSize]);

  // Keep submission lists in sync when a submission happens in another open tab.
  useEffect(() => {
    const refreshSubmissions = () => {
      setContactsData(getContacts());
      setComplaintsData(getComplaints());
      setPartnersData(getPartnerEnquiries());
    };

    window.addEventListener('contentUpdated', refreshSubmissions);
    return () => {
      window.removeEventListener('contentUpdated', refreshSubmissions);
    };
  }, []);

  const flashSave = (status, message, errors = []) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setSaveStatus(status);
    setSaveMessage(message);
    setSaveErrors(errors);
    saveTimerRef.current = setTimeout(() => {
      setSaveStatus('idle');
      setSaveErrors([]);
    }, status === 'error' || status === 'warning' ? 7000 : 5000);
  };

  const persistCareers = async (nextCareers, successText) => {
    setCareersData(nextCareers);
    flashSave('saving', 'Saving careers…');
    saveCareersPage(nextCareers);
    const results = await takeSupabaseResults();
    const failed = results.filter(result => !result.ok);
    if (failed.length) {
      flashSave(
        'warning',
        'Careers saved locally, but the Supabase write failed.',
        failed.slice(0, 2).map(result => String(result.error?.message || result.error || 'Supabase write failed'))
      );
    } else {
      flashSave('success', successText);
    }
  };

  const persistProducts = async (nextProducts, successText) => {
    setProductsData(nextProducts);
    flashSave('saving', 'Saving products…');
    saveLoanProducts(nextProducts);
    const results = await takeSupabaseResults();
    const failed = results.filter(result => !result.ok);
    if (failed.length) {
      flashSave(
        'warning',
        'Products saved locally, but the Supabase write failed.',
        failed.slice(0, 2).map(result => String(result.error?.message || result.error || 'Supabase write failed'))
      );
    } else {
      flashSave('success', successText);
    }
  };

  const SECTION_SAVE_TABS = new Set([
    'company', 'hero', 'about',
    'aboutpage', 'cta', 'products', 'policies', 'testimonials',
    'careers', 'footer', 'images',
  ]);

  const getSectionPair = (tabId) => {
    switch (tabId) {
      case 'company': return [companyData, getCompanyInfo(), () => setCompanyData(getCompanyInfo())];
      case 'hero': return [heroData, getHero(), () => setHeroData(getHero())];
      case 'about': return [aboutSecData, getAboutSection(), () => setAboutSecData(getAboutSection())];
      case 'aboutpage': return [aboutPageData, getAboutPage(), () => setAboutPageData(getAboutPage())];
      case 'cta': return [ctaData, getCtaBanner(), () => setCtaData(getCtaBanner())];
      case 'products': return [productsData, getLoanProducts(), () => setProductsData(getLoanProducts())];
      case 'policies': return [policiesData, getPolicies(), () => setPoliciesData(getPolicies())];
      case 'testimonials': return [testimonialsData, getTestimonials(), () => setTestimonialsData(getTestimonials())];
      case 'faq': return [faqData, getFaq(), () => setFaqData(getFaq())];
      case 'careers': return [careersData, getCareersPage(), () => setCareersData(getCareersPage())];
      case 'navbar': return [navbarData, getNavbar(), () => setNavbarData(getNavbar())];
      case 'footer': return [footerData, getFooter(), () => setFooterData(getFooter())];
      case 'images': return [images, getImages(), () => setImages(getImages())];
      default: return null;
    }
  };

  const isSectionDirty = (tabId = activeTab) => {
    const pair = getSectionPair(tabId);
    if (!pair) return false;
    try {
      return JSON.stringify(pair[0]) !== JSON.stringify(pair[1]);
    } catch {
      return false;
    }
  };

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isSectionDirty(activeTab)) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  });

  const selectTab = (tabId, { closeGroup = false } = {}) => {
    if (tabId === activeTab) {
      if (closeGroup) setOpenGroup(null);
      return;
    }
    if (!isSectionDirty(activeTab)) {
      performTabSwitch(tabId, closeGroup);
      return;
    }
    const currentLabel = tabs.find(t => t.id === activeTab)?.label || 'Current Page';
    const nextLabel = tabs.find(t => t.id === tabId)?.label || 'Next Page';
    setUnsavedSwitchPrompt({
      currentLabel,
      nextLabel,
      onDiscard: () => {
        const pair = getSectionPair(activeTab);
        if (pair?.[2]) pair[2]();
        setUnsavedSwitchPrompt(null);
        performTabSwitch(tabId, closeGroup);
      },
      onSaveAndSwitch: async () => {
        const ok = await handleSave(activeTab, { skipConfirm: true });
        if (ok) {
          setUnsavedSwitchPrompt(null);
          performTabSwitch(tabId, closeGroup);
        }
      },
    });
  };

  const handleSave = async (tabId = activeTab, { skipConfirm = false } = {}) => {
    const errors = validateAdminContent({
      company: companyData,
      hero: heroData,
      navbar: navbarData,
      products: productsData,
      careers: careersData,
    }, tabId);

    if (errors.length) {
      flashSave('error', `Please fix ${errors.length} issue${errors.length === 1 ? '' : 's'} before saving.`, errors);
      return false;
    }

    const label = tabs.find(t => t.id === tabId)?.label || 'Section';
    if (!skipConfirm) {
      const confirmed = await confirm({
        title: `Save ${label}?`,
        message: `Save changes to "${label}" and publish to the website?`,
        confirmLabel: 'Save Changes',
        tone: 'primary',
      });
      if (!confirmed) return false;
    }

    flashSave('saving', 'Saving changes…');

    const savers = {
      company: () => saveCompanyInfo(companyData),
      hero: () => saveHero(heroData),
      quick: () => saveQuickActions(quickData),
      about: () => saveAboutSection(aboutSecData),
      aboutpage: () => saveAboutPage(aboutPageData),
      whychoose: () => saveWhyChoose(whyChooseData),
      howitworks: () => saveHowItWorks(howItWorksData),
      cta: () => saveCtaBanner(ctaData),
      products: () => saveLoanProducts(productsData),
      policies: () => savePolicies(policiesData),
      testimonials: () => saveTestimonials(testimonialsData),
      faq: () => saveFaq(faqData),
      careers: () => saveCareersPage(careersData),
      navbar: () => saveNavbar(navbarData),
      footer: () => saveFooter(footerData),
      images: () => saveImages(images),
    };

    const runSave = savers[tabId];
    if (runSave) runSave();

    const results = await takeSupabaseResults();
    const failed = results.filter(result => !result.ok);

    if (failed.length) {
      flashSave(
        'warning',
        'Saved locally, but the Supabase write failed. Check your Supabase configuration and policies.',
        failed.slice(0, 3).map((result) => String(result.error?.message || result.error || 'Supabase write failed'))
      );
      return false;
    } else {
      const label = tabs.find(t => t.id === tabId)?.label || 'Section';
      flashSave('success', `${label} saved and synced.`);
      return true;
    }
  };

  const handleLogout = async () => {
    const ok = await confirm({
      title: 'Log Out?',
      message: 'Are you sure you want to log out of the Admin Dashboard?',
      confirmLabel: 'Log Out',
      tone: 'danger',
    });
    if (!ok) return;
    await logout();
    navigate('/admin/login');
  };

  const handleImageUpload = (category, index = null) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const url = await uploadImage(file);
        if (category === 'gallery') {
          const g = [...images.gallery];
          if (index !== null) g[index] = url;
          else g.push(url);
          setImages({ ...images, gallery: g });
        } else {
          setImages({ ...images, [category]: url });
        }
      } catch (error) {
        flashSave('error', 'Could not upload that image.', [error?.message || 'Upload failed.']);
      }
    };
    input.click();
  };

  // Gallery drag and drop reordering handlers
  const handleGalleryDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleGalleryDragOver = (e, index) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    
    const newGallery = [...images.gallery];
    const draggedItem = newGallery[draggedIndex];
    newGallery.splice(draggedIndex, 1);
    newGallery.splice(index, 0, draggedItem);
    
    setImages({ ...images, gallery: newGallery });
    setDraggedIndex(index);
  };

  const handleGalleryDragEnd = () => {
    setDraggedIndex(null);
  };

  // ─── helpers for array fields ─────────────────────────────────────────────
  const updArr = (arr, i, field, val) => arr.map((item, idx) => idx === i ? { ...item, [field]: val } : item);
  const delArr = (arr, i) => arr.filter((_, idx) => idx !== i);

  // ─── loan product list actions ──────────────────────────────────────────────
  const createProduct = (isMaster = false) => ({
    slug: `product-${Date.now()}`,
    name: '', short: '', description: '', icon: isMaster ? 'Layers' : 'BadgeIndianRupee', who: '',
    highlights: [], loanAmount: '', interestRate: '', tenure: '', processingFee: '',
    eligibility: [], documents: [], repayment: '', faqs: [], active: true,
    isMaster, childSlugs: [],
  });

  const addProduct = (isMaster = false) => {
    const existingBlankIndex = productsData.findIndex(
      (p) => !String(p.name || '').trim() && !String(p.short || '').trim()
    );
    if (existingBlankIndex !== -1) {
      setExpandedProductIndex(existingBlankIndex);
      flashSave('warning', 'Please fill and save the current new product before adding another.');
      mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setProductsData([createProduct(isMaster), ...productsData]);
    setProductDraftSnapshot(null);
    setExpandedProductIndex(0);
    mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addMaster = () => addProduct(true);

  const deleteProduct = async (index) => {
    const target = productsData[index];
    const ok = await confirm({
      title: 'Delete Loan Product?',
      message: `Are you sure you want to delete "${target?.name || `Product ${index + 1}`}"?`,
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;

    const next = delArr(productsData, index);
    setProductsData(next);
    setExpandedProductIndex(null);
    saveLoanProducts(next);
    flashSave('success', 'Product deleted.');
  };

  const toggleProductActive = (index) => {
    const next = productsData.map((p, idx) =>
      idx === index ? { ...p, active: p.active === false } : p
    );
    setProductsData(next);
    saveLoanProducts(next);
  };

  const updateProducts = (next) => {
    setProductsData(next);
    saveLoanProducts(next);
  };

  const setProductFields = (index, fields) =>
    updateProducts(productsData.map((p, idx) => idx === index ? { ...p, ...fields } : p));

  const toggleMasterProduct = (index, checked) =>
    setProductFields(index, {
      isMaster: checked,
      childSlugs: checked ? (productsData[index].childSlugs || []) : [],
    });

  const toggleMasterChild = (index, childSlug, checked) => {
    const current = productsData[index].childSlugs || [];
    setProductFields(index, {
      childSlugs: checked ? [...current, childSlug] : current.filter((s) => s !== childSlug),
    });
  };

  const moveProduct = (from, to) => {
    if (from === null || from === to || to < 0 || to >= productsData.length) return;
    const next = [...productsData];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setProductsData(next);
    setExpandedProductIndex((current) => {
      if (current === from) return to;
      if (from < current && current <= to) return current - 1;
      if (to <= current && current < from) return current + 1;
      return current;
    });
    saveLoanProducts(next);
  };

  const handleProductDragStart = (event, index) => {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(index));
    setDraggedProductIndex(index);
  };

  const handleProductDrop = (event, index) => {
    event.preventDefault();
    const raw = event.dataTransfer.getData('text/plain');
    const from = draggedProductIndex !== null ? draggedProductIndex : (raw !== '' ? Number(raw) : null);
    if (from !== null && !Number.isNaN(from)) moveProduct(from, index);
    setDraggedProductIndex(null);
  };

  return (
    <div className="h-dvh bg-gray-50 flex flex-col overflow-hidden">
      {confirmModal}
      {unsavedSwitchPrompt && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full shadow-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between bg-[#fff5f6]">
              <div className="flex items-center gap-2 text-[#c4303c]">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h4 className="font-semibold text-sm">Unsaved Changes</h4>
              </div>
              <button
                type="button"
                onClick={() => setUnsavedSwitchPrompt(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-gray-700 leading-relaxed">
                You have unsaved changes in <strong>{unsavedSwitchPrompt.currentLabel}</strong>. If you switch to <strong>{unsavedSwitchPrompt.nextLabel}</strong> now, unsaved changes will be lost.
              </p>
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUnsavedSwitchPrompt(null)}
                  className="px-3.5 py-2 border border-gray-300 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-50"
                >
                  Keep Editing
                </button>
                <button
                  type="button"
                  onClick={unsavedSwitchPrompt.onDiscard}
                  className="px-3.5 py-2 border border-red-200 bg-red-50 text-red-700 rounded-lg text-xs font-medium hover:bg-red-100"
                >
                  Discard &amp; Switch
                </button>
                <button
                  type="button"
                  disabled={saveStatus === 'saving'}
                  onClick={unsavedSwitchPrompt.onSaveAndSwitch}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#e63847] text-white rounded-lg text-xs font-medium hover:bg-[#c4303c] disabled:opacity-60"
                >
                  {saveStatus === 'saving' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  {saveStatus === 'saving' ? 'Saving...' : 'Save & Switch'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Save notification */}
      {saveStatus !== 'idle' && (
        <div className={`animate-slide-in fixed top-4 right-4 z-50 w-[min(92vw,380px)] rounded-xl border bg-white p-4 shadow-xl ${
          saveStatus === 'error' ? 'border-red-200' :
          saveStatus === 'warning' ? 'border-amber-200' :
          saveStatus === 'success' ? 'border-green-200' : 'border-gray-200'
        }`}>
          <div className="flex items-start gap-3">
            {saveStatus === 'saving' && <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-[#e63847]" />}
            {saveStatus === 'success' && <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />}
            {(saveStatus === 'error' || saveStatus === 'warning') && <AlertCircle className={`mt-0.5 h-5 w-5 shrink-0 ${saveStatus === 'error' ? 'text-red-600' : 'text-amber-600'}`} />}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900">{saveMessage}</p>
              {saveErrors.length > 0 && (
                <ul className="mt-2 max-h-28 space-y-1 overflow-y-auto text-xs text-gray-600">
                  {saveErrors.map((error, index) => <li key={index}>• {error}</li>)}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-full px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-14">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(v => !v)} className="p-1.5 rounded-md hover:bg-gray-100 lg:hidden">
                {sidebarOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              </button>
              <div>
                <h1 className="text-lg font-bold text-gray-900">Admin Dashboard</h1>
                <p className="text-xs text-gray-500 hidden sm:block">
                  {currentUser?.name} • {currentUser?.role?.replace('_', ' ').toUpperCase()}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => window.open('/', '_blank')} className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-700 hover:text-[#e63847] transition-colors">
                <Eye className="w-4 h-4" /> <span className="hidden sm:inline">Preview</span>
              </button>
              <button onClick={handleLogout} className="flex items-center gap-1.5 px-3 py-1.5 text-red-600 hover:bg-red-50 rounded-lg text-sm transition-colors">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0 max-w-full overflow-hidden">
        {/* Sidebar */}
        <aside className={`${sidebarOpen ? 'w-64 overflow-y-auto' : 'w-0 overflow-hidden'} min-h-0 flex-shrink-0 transition-all bg-white border-r border-gray-200`}>
          <nav className="p-2.5 space-y-1">
            {sidebarGroups.map((entry) => {
              if (entry.type === 'item') {
                const tab = availableTabs.find((t) => t.id === entry.id);
                if (!tab) return null;
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => selectTab(tab.id, { closeGroup: true })}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-left transition-colors ${
                      isActive
                        ? 'bg-[#e63847]/10 text-[#e63847] font-semibold'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              }

              const childTabs = entry.children
                .map((id) => availableTabs.find((t) => t.id === id))
                .filter(Boolean);
              if (childTabs.length === 0) return null;

              const GroupIcon = entry.icon;
              const isOpen = openGroup === entry.id;
              const hasActiveChild = childTabs.some((t) => t.id === activeTab);

              return (
                <div key={entry.id} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => setOpenGroup((prev) => (prev === entry.id ? null : entry.id))}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm text-left transition-colors ${
                      hasActiveChild
                        ? 'bg-[#e63847]/8 text-[#e63847] font-semibold'
                        : 'text-gray-800 hover:bg-gray-50 font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <GroupIcon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{entry.label}</span>
                    </span>
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 shrink-0 opacity-70" />
                    ) : (
                      <ChevronRight className="w-4 h-4 shrink-0 opacity-70" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="ml-3.5 pl-2.5 border-l border-gray-200 space-y-0.5 py-0.5">
                      {childTabs.map((tab) => {
                        const ChildIcon = tab.icon;
                        const isChildActive = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => selectTab(tab.id)}
                            className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] text-left transition-colors ${
                              isChildActive
                                ? 'bg-[#e63847]/10 text-[#e63847] font-semibold'
                                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                            }`}
                          >
                            <ChildIcon className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </aside>

        {/* Main content */}
        <main ref={mainRef} className="min-w-0 min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-sm p-6 space-y-6">

            {/* ── Company Info ── */}
            {activeTab === 'company' && (
              <>
                <SectionTitle>Company Information</SectionTitle>
                <div className="grid gap-4">
                  <Input label="Company Name" value={companyData.name} onChange={e => setCompanyData({...companyData, name: e.target.value})} />
                  <Input label="Tagline" value={companyData.tagline} onChange={e => setCompanyData({...companyData, tagline: e.target.value})} />
                  <Textarea label="Description" value={companyData.description} onChange={e => setCompanyData({...companyData, description: e.target.value})} rows={4} />
                  <Textarea label="Address" value={companyData.address} onChange={e => setCompanyData({...companyData, address: e.target.value})} rows={3} />
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Input label="Phone" value={companyData.phone} onChange={e => setCompanyData({...companyData, phone: e.target.value})} />
                    <Input label="Email" type="email" value={companyData.email} onChange={e => setCompanyData({...companyData, email: e.target.value})} />
                  </div>
                  <Input label="Business Hours" value={companyData.hours} onChange={e => setCompanyData({...companyData, hours: e.target.value})} />
                  <Input label="Registration Details" value={companyData.registration} onChange={e => setCompanyData({...companyData, registration: e.target.value})} />
                  <Input label="Grievance Officer" value={companyData.grievanceOfficer} onChange={e => setCompanyData({...companyData, grievanceOfficer: e.target.value})} />
                </div>
              </>
            )}

            {/* ── Navbar ── */}
            {activeTab === 'navbar' && (
              <NavbarSectionManager
                navbarData={navbarData}
                onChange={setNavbarData}
                onSave={async () => {
                  flashSave('saving', 'Saving navbar…');
                  saveNavbar(navbarData);
                  const results = await takeSupabaseResults();
                  const failed = results.filter(result => !result.ok);
                  if (failed.length) {
                    flashSave('warning', 'Navbar saved locally, but the Supabase write failed.', failed.slice(0, 2).map(r => String(r.error?.message || r.error)));
                  } else {
                    flashSave('success', 'Navbar saved and synced.');
                  }
                }}
              />
            )}

            {/* ── Branches ── */}
            {activeTab === 'branches' && <BranchesManager />}

            {/* ── Hero Section ── */}
            {activeTab === 'hero' && (
              <>
                <SectionTitle>Hero Section</SectionTitle>
                <div className="grid gap-4">
                  <Input label="Badge Text" value={heroData.badge} onChange={e => setHeroData({...heroData, badge: e.target.value})} />
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Input label="Heading Line 1 (white)" value={heroData.heading1} onChange={e => setHeroData({...heroData, heading1: e.target.value})} />
                    <Input label="Heading Line 2 (red)" value={heroData.heading2} onChange={e => setHeroData({...heroData, heading2: e.target.value})} />
                  </div>
                  <Textarea label="Description" value={heroData.description} onChange={e => setHeroData({...heroData, description: e.target.value})} rows={3} />
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Input label="Primary CTA Text" value={heroData.primaryCta} onChange={e => setHeroData({...heroData, primaryCta: e.target.value})} />
                    <Input label="Primary CTA Link" value={heroData.primaryCtaLink} onChange={e => setHeroData({...heroData, primaryCtaLink: e.target.value})} />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Input label="Secondary CTA Text" value={heroData.secondaryCta} onChange={e => setHeroData({...heroData, secondaryCta: e.target.value})} />
                    <Input label="Secondary CTA Link" value={heroData.secondaryCtaLink} onChange={e => setHeroData({...heroData, secondaryCtaLink: e.target.value})} />
                  </div>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <Input label="Trust Badge 1" value={heroData.trust1} onChange={e => setHeroData({...heroData, trust1: e.target.value})} />
                    <Input label="Trust Badge 2" value={heroData.trust2} onChange={e => setHeroData({...heroData, trust2: e.target.value})} />
                    <Input label="Trust Badge 3" value={heroData.trust3} onChange={e => setHeroData({...heroData, trust3: e.target.value})} />
                  </div>
                </div>
              </>
            )}

            {/* ── Quick Actions ── */}
            {activeTab === 'quick' && (
              <SectionListEditor
                title="Quick Actions"
                subtitle="Use the main editor below to add a new quick action or click Edit on any card to update it."
                itemLabel="Action"
                getItems={getQuickActions}
                saveItems={saveQuickActions}
                createEmpty={() => ({ title: '', icon: 'Star', to: '/', text: '' })}
                fields={[
                  { key: 'title', label: 'Title', required: true, placeholder: 'e.g. Apply for Loan' },
                  { key: 'icon', label: 'Icon (Lucide name)', type: 'icon', defaultValue: 'Star', placeholder: 'e.g. Star, Briefcase' },
                  { key: 'to', label: 'Link', required: true, defaultValue: '/', placeholder: '/apply' },
                  { key: 'text', label: 'Description', type: 'textarea', rows: 2, required: true, placeholder: 'Short description...' },
                ]}
                getCardBadge={(item) => [item.icon, item.to].filter(Boolean).join(' · ')}
              />
            )}

            {/* ── Why Choose Us ── */}
            {activeTab === 'whychoose' && (
              <SectionListEditor
                title="Why Choose Us"
                subtitle="Use the main editor below to add a new feature or click Edit on any card to update it."
                itemLabel="Feature"
                getItems={getWhyChoose}
                saveItems={saveWhyChoose}
                createEmpty={() => ({ title: '', text: '', icon: 'Star' })}
                fields={[
                  { key: 'title', label: 'Title', required: true, placeholder: 'e.g. Fast & Transparent Process' },
                  { key: 'icon', label: 'Icon (Lucide name)', type: 'icon', defaultValue: 'Star', placeholder: 'e.g. Users, Eye, ShieldCheck' },
                  { key: 'text', label: 'Description', type: 'textarea', rows: 3, required: true, placeholder: 'Describe this highlight...' },
                ]}
              />
            )}

            {/* ── How It Works ── */}
            {activeTab === 'howitworks' && (
              <SectionListEditor
                title="How It Works"
                subtitle="Use the main editor below to add a new step or click Edit on any card to update it."
                itemLabel="Step"
                getItems={getHowItWorks}
                saveItems={saveHowItWorks}
                createEmpty={(list = []) => ({
                  step: String(list.length + 1).padStart(2, '0'),
                  title: '',
                  text: '',
                })}
                fields={[
                  { key: 'step', label: 'Step Number', required: true, placeholder: '01' },
                  { key: 'title', label: 'Title', required: true, placeholder: 'e.g. Submit Enquiry' },
                  { key: 'text', label: 'Description', type: 'textarea', rows: 3, required: true, placeholder: 'Describe this step...' },
                ]}
                getCardTitle={(item, idx) => item?.title || `Step ${item?.step || idx + 1}`}
                getCardBadge={(item) => (item?.step ? `Step ${item.step}` : '')}
              />
            )}

            {/* ── About (Home) ── */}
            {activeTab === 'about' && (
              <>
                <SectionTitle>About Section (Home Page)</SectionTitle>
                <div className="grid gap-4">
                  <Textarea label="Mission" value={aboutSecData.mission} onChange={e => setAboutSecData({...aboutSecData, mission: e.target.value})} rows={3} />
                  <Textarea label="Vision" value={aboutSecData.vision} onChange={e => setAboutSecData({...aboutSecData, vision: e.target.value})} rows={3} />
                  <SubTitle>Pillars (3 items)</SubTitle>
                  <div className="space-y-4">
                    {(aboutSecData.pillars || []).map((p, i) => (
                      <ItemCard key={i} title={`Pillar ${i + 1}`}>
                        <Input label="Title" value={p.title} onChange={e => setAboutSecData({...aboutSecData, pillars: updArr(aboutSecData.pillars, i, 'title', e.target.value)})} />
                        <Textarea label="Description" value={p.desc} onChange={e => setAboutSecData({...aboutSecData, pillars: updArr(aboutSecData.pillars, i, 'desc', e.target.value)})} rows={2} />
                      </ItemCard>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* ── Top Management ── */}
            {activeTab === 'top-management' && (
              <PeopleSectionManager
                title="Top Management"
                subtitle="Manage Chief Executive Officer and Top Management profiles shown on /top-management."
                addLabel="Add Top Management"
                emptyLabel="No Top Management profiles yet. Click Add Top Management to create one."
                defaultRole="Chief Executive Officer"
                getInitialItems={getTopManagement}
                saveItems={saveTopManagement}
              />
            )}

            {/* ── Board of Directors ── */}
            {activeTab === 'board-of-directors' && (
              <PeopleSectionManager
                title="Board of Directors"
                subtitle="Manage Board of Directors profiles shown on /board-of-directors."
                addLabel="Add Director"
                emptyLabel="No directors added yet. Click Add Director to create one."
                defaultRole="Director"
                getInitialItems={getBoardOfDirectors}
                saveItems={saveBoardOfDirectors}
              />
            )}

            {/* ── About Page ── */}
            {activeTab === 'aboutpage' && (
              <>
                <SectionTitle>About Page</SectionTitle>
                <div className="grid gap-4">
                  <Textarea label="Who We Are — Paragraph 1" value={aboutPageData.whoWeAre1} onChange={e => setAboutPageData({...aboutPageData, whoWeAre1: e.target.value})} rows={4} />
                  <Textarea label="Who We Are — Paragraph 2" value={aboutPageData.whoWeAre2} onChange={e => setAboutPageData({...aboutPageData, whoWeAre2: e.target.value})} rows={3} />
                  <Textarea label="Mission" value={aboutPageData.mission} onChange={e => setAboutPageData({...aboutPageData, mission: e.target.value})} rows={4} />
                  <Textarea label="Vision" value={aboutPageData.vision} onChange={e => setAboutPageData({...aboutPageData, vision: e.target.value})} rows={4} />
                  <SubTitle>Values (3 items)</SubTitle>
                  <div className="space-y-4">
                    {(aboutPageData.values || []).map((v, i) => (
                      <ItemCard key={i} title={`Value ${i + 1}`}>
                        <Input label="Title" value={v.title} onChange={e => setAboutPageData({...aboutPageData, values: updArr(aboutPageData.values, i, 'title', e.target.value)})} />
                        <Textarea label="Description" value={v.desc} onChange={e => setAboutPageData({...aboutPageData, values: updArr(aboutPageData.values, i, 'desc', e.target.value)})} rows={2} />
                      </ItemCard>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* ── CTA Banner ── */}
            {activeTab === 'cta' && (
              <>
                <SectionTitle>CTA Banner (Bottom of Home Page)</SectionTitle>
                <div className="grid gap-4">
                  <Input label="Heading" value={ctaData.heading} onChange={e => setCtaData({...ctaData, heading: e.target.value})} />
                  <Textarea label="Subtext" value={ctaData.subtext} onChange={e => setCtaData({...ctaData, subtext: e.target.value})} rows={2} />
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Input label="Primary CTA Text" value={ctaData.primaryCta} onChange={e => setCtaData({...ctaData, primaryCta: e.target.value})} />
                    <Input label="Primary CTA Link" value={ctaData.primaryCtaLink} onChange={e => setCtaData({...ctaData, primaryCtaLink: e.target.value})} />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Input label="Secondary CTA Text" value={ctaData.secondaryCta} onChange={e => setCtaData({...ctaData, secondaryCta: e.target.value})} />
                    <Input label="Secondary CTA Link" value={ctaData.secondaryCtaLink} onChange={e => setCtaData({...ctaData, secondaryCtaLink: e.target.value})} />
                  </div>
                </div>
              </>
            )}

            {/* ── Loan Products ── */}
            {activeTab === 'products' && (
              <>
                <div className="flex justify-between items-center">
                  <SectionTitle>Loan Products</SectionTitle>
                  <div className="flex flex-wrap gap-2">
                    <AddBtn label="Add Product" onClick={() => addProduct(false)} />
                    <AddBtn label="Add Master" onClick={addMaster} />
                  </div>
                </div>
                <p className="-mt-3 mb-4 text-xs text-gray-500">
                  Drag the handle or use the arrows to set the display order. Click Edit to change details; deactivated products are hidden from the website.
                </p>
                <div className="space-y-3">
                  {productsData.map((p, i) => {
                    const isActive = p.active !== false;
                    const isExpanded = expandedProductIndex === i;
                    const groupedElsewhere = new Set(
                      productsData
                        .filter((other, idx) => idx !== i && other.isMaster)
                        .flatMap((other) => other.childSlugs || [])
                    );
                    const childCandidates = productsData.filter((other, idx) =>
                      idx !== i && !other.isMaster && !groupedElsewhere.has(other.slug)
                    );
                    return (
                      <div
                        key={i}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => handleProductDrop(e, i)}
                        className={`border border-gray-200 rounded-lg bg-white overflow-hidden ${
                          draggedProductIndex === i ? 'opacity-60' : ''
                        }`}
                      >
                        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              draggable
                              onDragStart={(e) => handleProductDragStart(e, i)}
                              onDragEnd={() => setDraggedProductIndex(null)}
                              title="Drag to reorder"
                              className="shrink-0 cursor-grab text-gray-400 hover:text-gray-600 active:cursor-grabbing"
                            >
                              <GripVertical className="w-4 h-4" />
                            </span>
                            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${isActive ? 'bg-green-500' : 'bg-gray-400'}`} />
                            <div className="min-w-0">
                              <p className="flex min-w-0 items-center gap-2 text-sm font-semibold text-gray-900">
                                <span className="truncate">{p.name || `Product ${i + 1}`}</span>
                                {p.isMaster && (
                                  <span className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-[#c4303c]">
                                    MASTER
                                  </span>
                                )}
                              </p>
                              <p className="truncate text-xs text-gray-500">
                                {p.slug || 'No slug'}
                                {p.isMaster
                                  ? ` • ${(p.childSlugs || []).length} loan${(p.childSlugs || []).length === 1 ? '' : 's'} grouped`
                                  : (p.short ? ` • ${p.short}` : '')}
                              </p>
                            </div>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
                            }`}>
                              {isActive ? 'Active' : 'Deactive'}
                            </span>
                          </div>
                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            <button
                              onClick={() => moveProduct(i, i - 1)}
                              disabled={i === 0}
                              title="Move up"
                              className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-50 disabled:opacity-30 transition-colors"
                            >
                              <ChevronUp className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => moveProduct(i, i + 1)}
                              disabled={i === productsData.length - 1}
                              title="Move down"
                              className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-50 disabled:opacity-30 transition-colors"
                            >
                              <ChevronDown className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => toggleProductActive(i)}
                              className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                              title={isActive ? 'Deactivate product' : 'Activate product'}
                            >
                              {isActive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              {isActive ? 'Deactive' : 'Active'}
                            </button>
                            <button
                              onClick={() => {
                                if (!isExpanded) setProductDraftSnapshot(JSON.parse(JSON.stringify(p)));
                                setExpandedProductIndex(isExpanded ? null : i);
                                setOpenProductSubSection(null);
                                setExpandedProductFaqIndex(null);
                              }}
                              className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-[#fff5f6] px-2.5 py-1.5 text-xs font-medium text-[#e63847] hover:bg-red-100 transition-colors"
                            >
                              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
                              {isExpanded ? 'Close' : 'Edit'}
                            </button>
                            <button
                              onClick={() => deleteProduct(i)}
                              className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 transition-colors"
                              title="Delete product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        {isExpanded && (
                          <div className="space-y-3 border-t border-gray-200 bg-gray-50/60 p-4">
                            <div className="flex flex-wrap justify-end gap-2">
                              <button
                                onClick={() => {
                                  const next = [...productsData];
                                  if (productDraftSnapshot) next[i] = productDraftSnapshot;
                                  else next.splice(i, 1);
                                  setProductsData(next);
                                  setProductDraftSnapshot(null);
                                  setExpandedProductIndex(null);
                                  flashSave('success', 'Product changes discarded.');
                                }}
                                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                              >
                                Cancel
                              </button>
                              <button
                                disabled={saveStatus === 'saving'}
                                onClick={async () => {
                                  const error = validateProduct(p, productsData, i);
                                  if (error) {
                                    flashSave('error', error);
                                    return;
                                  }
                                  await persistProducts(productsData, 'Product saved and synced.');
                                  setProductDraftSnapshot(null);
                                  setExpandedProductIndex(null);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-md bg-[#e63847] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#c62d3c] disabled:opacity-60"
                              >
                                {saveStatus === 'saving' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                {saveStatus === 'saving' ? 'Saving...' : 'Save Product'}
                              </button>
                            </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <Input label="Name" value={p.name} onChange={e => setProductsData(updArr(productsData, i, 'name', e.target.value))} />
                        <Input label="Slug (URL key)" value={p.slug} onChange={e => setProductsData(updArr(productsData, i, 'slug', e.target.value))} />
                        <Input label="Icon (Lucide name)" value={p.icon} onChange={e => setProductsData(updArr(productsData, i, 'icon', e.target.value))} placeholder="e.g. Briefcase" />
                      </div>

                      {/* Master / grouped loan products */}
                      <div className="space-y-3 rounded-lg border border-red-200 bg-[#fff5f6]/60 p-4">
                        <div>
                          <h4 className="text-sm font-bold text-gray-900">Master Product Settings</h4>
                          <p className="mt-0.5 text-xs text-gray-600">
                            Edit the master content above, then choose which loan products appear inside it.
                          </p>
                        </div>
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-800">
                          <input
                            type="checkbox"
                            checked={!!p.isMaster}
                            onChange={(e) => toggleMasterProduct(i, e.target.checked)}
                            className="h-4 w-4 accent-[#e63847]"
                          />
                          This product is a MASTER (other loans are grouped inside it)
                        </label>
                        {p.isMaster && (
                          <div className="space-y-3">
                            <Textarea
                              label="Master Description"
                              value={p.description || ''}
                              onChange={e => setProductsData(updArr(productsData, i, 'description', e.target.value))}
                              rows={3}
                              placeholder="Describe this loan group. This appears on the master page."
                            />
                            <div>
                              <p className="mb-1 text-sm font-medium text-gray-700">Loans included in this master</p>
                              <p className="mb-2 text-xs text-gray-600">
                                Tick the loans to show inside this master. Unticked loans remain separate on the Products page.
                              </p>
                              {childCandidates.length === 0 ? (
                                <p className="text-xs text-gray-500">No other loan products are available to group.</p>
                              ) : (
                                <div className="grid gap-1.5 sm:grid-cols-2">
                                  {childCandidates.map((candidate, ci) => (
                                    <label key={candidate.slug || ci} className="flex items-center gap-2 rounded-md bg-white px-2.5 py-2 text-xs text-gray-700">
                                      <input
                                        type="checkbox"
                                        checked={(p.childSlugs || []).includes(candidate.slug)}
                                        onChange={(e) => toggleMasterChild(i, candidate.slug, e.target.checked)}
                                        className="h-4 w-4 accent-[#e63847]"
                                      />
                                      <span className="truncate">{candidate.name || candidate.slug}</span>
                                    </label>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Product Image */}
                      <ImageUploader
                        currentImage={p.image}
                        onUpload={(imageData) => setProductsData(updArr(productsData, i, 'image', imageData))}
                        label="Product Image (Recommended: 400×300px)"
                        aspectRatio="4/3"
                      />
                      {p.image && (
                        <button
                          type="button"
                          onClick={() => setProductsData(updArr(productsData, i, 'image', ''))}
                          className="mt-2 px-3 py-2 text-red-500 hover:bg-red-50 rounded-lg text-sm transition-colors"
                        >
                          Remove Image
                        </button>
                      )}
                      
                      <Textarea label="Short Description" value={p.short} onChange={e => setProductsData(updArr(productsData, i, 'short', e.target.value))} rows={2} placeholder="Brief summary shown on product cards and page header..." />
                      <Textarea label="Overview" value={p.overview || ''} onChange={e => setProductsData(updArr(productsData, i, 'overview', e.target.value))} rows={3} placeholder="Detailed overview shown in the Overview section on the product details page..." />
                      <Textarea label="Who Is It For" value={p.who} onChange={e => setProductsData(updArr(productsData, i, 'who', e.target.value))} rows={2} />

                      {/* Highlights */}
                      <div className="rounded-lg border border-gray-200 bg-gray-50/60">
                        <div className="flex items-center justify-between px-3.5 py-2.5">
                          <span className="text-sm font-medium text-gray-800">
                            Key Benefits / Highlights <span className="text-xs text-gray-500">({(p.highlights || []).length})</span>
                          </span>
                          <div className="flex items-center gap-2">
                            {openProductSubSection === 'highlights' && (
                              <button
                                type="button"
                                className="text-xs font-medium text-[#e63847] hover:text-[#c4303c]"
                                onClick={() => {
                                  const updated = [...productsData];
                                  updated[i] = { ...updated[i], highlights: [...(updated[i].highlights || []), ''] };
                                  setProductsData(updated);
                                }}
                              >
                                + Add
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setOpenProductSubSection(openProductSubSection === 'highlights' ? null : 'highlights')}
                              className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                            >
                              <Edit3 className="w-3 h-3" />
                              {openProductSubSection === 'highlights' ? 'Close' : 'Edit'}
                            </button>
                          </div>
                        </div>
                        {openProductSubSection === 'highlights' && (
                          <div className="border-t border-gray-200 bg-white p-3 rounded-b-lg">
                            {(p.highlights || []).length === 0 ? (
                              <p className="text-xs text-gray-400">No highlights added yet.</p>
                            ) : (
                              (p.highlights || []).map((h, hi) => (
                                <div key={hi} className="flex gap-2 mb-1.5 last:mb-0">
                                  <input value={h} onChange={e => {
                                    const updated = [...productsData]; const hl = [...updated[i].highlights];
                                    hl[hi] = e.target.value; updated[i] = { ...updated[i], highlights: hl }; setProductsData(updated);
                                  }} className="flex-1 px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent" />
                                  <button type="button" onClick={() => { const updated = [...productsData]; updated[i] = { ...updated[i], highlights: updated[i].highlights.filter((_, hi2) => hi2 !== hi) }; setProductsData(updated); }} className="text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>

                      {/* Eligibility */}
                      <div className="rounded-lg border border-gray-200 bg-gray-50/60">
                        <div className="flex items-center justify-between px-3.5 py-2.5">
                          <span className="text-sm font-medium text-gray-800">
                            Eligibility Criteria <span className="text-xs text-gray-500">({(p.eligibility || []).length})</span>
                          </span>
                          <div className="flex items-center gap-2">
                            {openProductSubSection === 'eligibility' && (
                              <button
                                type="button"
                                className="text-xs font-medium text-[#e63847] hover:text-[#c4303c]"
                                onClick={() => {
                                  const updated = [...productsData];
                                  updated[i] = { ...updated[i], eligibility: [...(updated[i].eligibility || []), ''] };
                                  setProductsData(updated);
                                }}
                              >
                                + Add
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setOpenProductSubSection(openProductSubSection === 'eligibility' ? null : 'eligibility')}
                              className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                            >
                              <Edit3 className="w-3 h-3" />
                              {openProductSubSection === 'eligibility' ? 'Close' : 'Edit'}
                            </button>
                          </div>
                        </div>
                        {openProductSubSection === 'eligibility' && (
                          <div className="border-t border-gray-200 bg-white p-3 rounded-b-lg">
                            {(p.eligibility || []).length === 0 ? (
                              <p className="text-xs text-gray-400">No eligibility criteria added yet.</p>
                            ) : (
                              (p.eligibility || []).map((el, eli) => (
                                <div key={eli} className="flex gap-2 mb-1.5 last:mb-0">
                                  <input value={el} onChange={e => {
                                    const updated = [...productsData]; const arr = [...(updated[i].eligibility || [])];
                                    arr[eli] = e.target.value; updated[i] = { ...updated[i], eligibility: arr }; setProductsData(updated);
                                  }} className="flex-1 px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent" />
                                  <button type="button" onClick={() => { const updated = [...productsData]; updated[i] = { ...updated[i], eligibility: (updated[i].eligibility || []).filter((_, eli2) => eli2 !== eli) }; setProductsData(updated); }} className="text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>

                      {/* Documents */}
                      <div className="rounded-lg border border-gray-200 bg-gray-50/60">
                        <div className="flex items-center justify-between px-3.5 py-2.5">
                          <span className="text-sm font-medium text-gray-800">
                            Required Documents <span className="text-xs text-gray-500">({(p.documents || []).length})</span>
                          </span>
                          <div className="flex items-center gap-2">
                            {openProductSubSection === 'documents' && (
                              <button
                                type="button"
                                className="text-xs font-medium text-[#e63847] hover:text-[#c4303c]"
                                onClick={() => {
                                  const updated = [...productsData];
                                  updated[i] = { ...updated[i], documents: [...(updated[i].documents || []), ''] };
                                  setProductsData(updated);
                                }}
                              >
                                + Add
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setOpenProductSubSection(openProductSubSection === 'documents' ? null : 'documents')}
                              className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                            >
                              <Edit3 className="w-3 h-3" />
                              {openProductSubSection === 'documents' ? 'Close' : 'Edit'}
                            </button>
                          </div>
                        </div>
                        {openProductSubSection === 'documents' && (
                          <div className="border-t border-gray-200 bg-white p-3 rounded-b-lg">
                            {(p.documents || []).length === 0 ? (
                              <p className="text-xs text-gray-400">No documents added yet.</p>
                            ) : (
                              (p.documents || []).map((doc, di) => (
                                <div key={di} className="flex gap-2 mb-1.5 last:mb-0">
                                  <input value={doc} onChange={e => {
                                    const updated = [...productsData]; const arr = [...(updated[i].documents || [])];
                                    arr[di] = e.target.value; updated[i] = { ...updated[i], documents: arr }; setProductsData(updated);
                                  }} className="flex-1 px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent" />
                                  <button type="button" onClick={() => { const updated = [...productsData]; updated[i] = { ...updated[i], documents: (updated[i].documents || []).filter((_, di2) => di2 !== di) }; setProductsData(updated); }} className="text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>

                      {/* Repayment */}
                      <Textarea label="Repayment Information" value={p.repayment || ''} onChange={e => setProductsData(updArr(productsData, i, 'repayment', e.target.value))} rows={3} placeholder="Describe the repayment terms..." />

                      {/* Product FAQs */}
                      <div className="rounded-lg border border-gray-200 bg-gray-50/60">
                        <div className="flex items-center justify-between px-3.5 py-2.5">
                          <span className="text-sm font-medium text-gray-800">
                            Product FAQs <span className="text-xs text-gray-500">({(p.faqs || []).length})</span>
                          </span>
                          <div className="flex items-center gap-2">
                            {openProductSubSection === 'faqs' && (
                              <button
                                type="button"
                                className="text-xs font-medium text-[#e63847] hover:text-[#c4303c]"
                                onClick={() => {
                                  const updated = [...productsData];
                                  const nextFaqs = [...(updated[i].faqs || []), { q: '', a: '' }];
                                  updated[i] = { ...updated[i], faqs: nextFaqs };
                                  setProductsData(updated);
                                  setExpandedProductFaqIndex(nextFaqs.length - 1);
                                }}
                              >
                                + Add Q&amp;A
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setOpenProductSubSection(openProductSubSection === 'faqs' ? null : 'faqs');
                                setExpandedProductFaqIndex(null);
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                            >
                              <Edit3 className="w-3 h-3" />
                              {openProductSubSection === 'faqs' ? 'Close' : 'Edit'}
                            </button>
                          </div>
                        </div>
                        {openProductSubSection === 'faqs' && (
                          <div className="border-t border-gray-200 bg-white p-3 rounded-b-lg space-y-2">
                            {(p.faqs || []).length === 0 ? (
                              <p className="text-xs text-gray-400">No FAQs added yet.</p>
                            ) : (
                              (p.faqs || []).map((faq, fi) => {
                                const isFaqOpen = expandedProductFaqIndex === fi;
                                return (
                                  <div key={fi} className="rounded-lg border border-gray-200 bg-gray-50/60">
                                    <div className="flex items-center justify-between gap-2 px-3 py-2">
                                      <div className="min-w-0 flex-1">
                                        <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">FAQ {fi + 1}</span>
                                        <p className="text-xs font-medium text-gray-800 truncate">
                                          {faq.q || '(Untitled question)'}
                                        </p>
                                      </div>
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => setExpandedProductFaqIndex(isFaqOpen ? null : fi)}
                                          className="inline-flex items-center gap-1 rounded border border-gray-300 bg-white px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                        >
                                          <Edit3 className="w-3 h-3" />
                                          {isFaqOpen ? 'Done' : 'Edit'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const updated = [...productsData];
                                            updated[i] = { ...updated[i], faqs: (updated[i].faqs || []).filter((_, fi2) => fi2 !== fi) };
                                            setProductsData(updated);
                                            if (expandedProductFaqIndex === fi) setExpandedProductFaqIndex(null);
                                          }}
                                          className="p-1 text-red-400 hover:text-red-600"
                                          title="Delete FAQ"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                    {isFaqOpen && (
                                      <div className="border-t border-gray-200 bg-white p-3 rounded-b-lg space-y-2">
                                        <Textarea label="Question" value={faq.q} rows={2} onChange={e => {
                                          const updated = [...productsData]; const faqs = [...(updated[i].faqs || [])];
                                          faqs[fi] = { ...faqs[fi], q: e.target.value }; updated[i] = { ...updated[i], faqs }; setProductsData(updated);
                                        }} />
                                        <Textarea label="Answer" value={faq.a} rows={3} onChange={e => {
                                          const updated = [...productsData]; const faqs = [...(updated[i].faqs || [])];
                                          faqs[fi] = { ...faqs[fi], a: e.target.value }; updated[i] = { ...updated[i], faqs }; setProductsData(updated);
                                        }} />
                                      </div>
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* ── PRODUCT GALLERY ── */}
            {activeTab === 'product-gallery' && (() => {
              const safeIdx = selectedGalleryProductIdx < productsData.length ? selectedGalleryProductIdx : 0;
              const selectedProduct = productsData[safeIdx] || null;
              const galleryList = Array.isArray(selectedProduct?.gallery) ? selectedProduct.gallery : [];

              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div>
                      <SectionTitle>Product Gallery</SectionTitle>
                      <p className="-mt-2 text-xs text-gray-500">
                        Choose a loan product and upload gallery images. They slide right-to-left on the product details page; if none are added, the product&apos;s default image is shown.
                      </p>
                    </div>
                    {selectedProduct && (
                      <button
                        type="button"
                        disabled={saveStatus === 'saving'}
                        onClick={async () => {
                          const ok = await confirm({
                            title: 'Save Product Gallery?',
                            message: `Save gallery images for "${selectedProduct.name || 'this product'}"?`,
                            confirmLabel: 'Save Gallery',
                            tone: 'primary',
                          });
                          if (!ok) return;
                          await persistProducts(productsData, 'Product gallery saved and synced.');
                        }}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#e63847] px-4 py-2 text-xs font-semibold text-white hover:bg-[#c62d3c] disabled:opacity-60"
                      >
                        {saveStatus === 'saving' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        {saveStatus === 'saving' ? 'Saving...' : 'Save Gallery'}
                      </button>
                    )}
                  </div>

                  {productsData.length === 0 ? (
                    <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                      <Image className="w-10 h-10 mx-auto text-gray-400 mb-2" />
                      <p className="text-sm text-gray-600 font-medium">No loan products available yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                          Select Loan Product
                        </label>
                        <select
                          value={safeIdx}
                          onChange={(e) => setSelectedGalleryProductIdx(Number(e.target.value))}
                          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-[#e63847] focus:border-transparent"
                        >
                          {productsData.map((prod, idx) => (
                            <option key={prod.slug || idx} value={idx}>
                              {prod.name || prod.slug || `Product ${idx + 1}`} ({(prod.gallery || []).length} gallery image{(prod.gallery || []).length === 1 ? '' : 's'})
                            </option>
                          ))}
                        </select>
                      </div>

                      {selectedProduct && (
                        <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-5 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <h3 className="text-sm font-bold text-gray-900">{selectedProduct.name}</h3>
                              <p className="text-xs text-gray-500">
                                {galleryList.length > 0
                                  ? `${galleryList.length} gallery image${galleryList.length === 1 ? '' : 's'} will slide right-to-left on the product page.`
                                  : selectedProduct.image
                                  ? 'No gallery images added — the product default image will be shown.'
                                  : 'No gallery or default image added yet.'}
                              </p>
                            </div>
                            <label className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-colors ${
                              galleryUploading ? 'bg-gray-400 cursor-wait' : 'bg-[#e63847] hover:bg-[#c62d3c] cursor-pointer'
                            }`}>
                              {galleryUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                              {galleryUploading ? 'Uploading...' : 'Upload Gallery Images'}
                              <input
                                type="file"
                                accept="image/*"
                                multiple
                                disabled={galleryUploading}
                                className="hidden"
                                onChange={async (e) => {
                                  const files = Array.from(e.target.files || []);
                                  e.target.value = '';
                                  if (!files.length) return;
                                  setGalleryUploading(true);
                                  try {
                                    const uploadedUrls = [];
                                    for (const file of files) {
                                      const url = await uploadImage(file);
                                      if (url) uploadedUrls.push(url);
                                    }
                                    if (uploadedUrls.length) {
                                      const next = [...productsData];
                                      next[safeIdx] = {
                                        ...next[safeIdx],
                                        gallery: [...galleryList, ...uploadedUrls],
                                      };
                                      setProductsData(next);
                                      flashSave('success', `${uploadedUrls.length} image${uploadedUrls.length === 1 ? '' : 's'} added. Click "Save Gallery" to publish.`);
                                    }
                                  } catch (err) {
                                    flashSave('error', err?.message || 'Could not upload gallery image.');
                                  } finally {
                                    setGalleryUploading(false);
                                  }
                                }}
                              />
                            </label>
                          </div>

                          {galleryList.length === 0 ? (
                            <div className="rounded-lg border-2 border-dashed border-gray-300 bg-white p-8 text-center">
                              {selectedProduct.image ? (
                                <div className="mx-auto max-w-xs space-y-2">
                                  <img
                                    src={selectedProduct.image}
                                    alt={selectedProduct.name}
                                    className="w-full aspect-[4/3] object-cover rounded-lg border border-gray-200"
                                  />
                                  <p className="text-xs text-gray-500">Current default product image (used until gallery images are added).</p>
                                </div>
                              ) : (
                                <p className="text-sm text-gray-500">No gallery images uploaded for this product yet.</p>
                              )}
                            </div>
                          ) : (
                            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                              {galleryList.map((imgUrl, gIdx) => (
                                <div key={`${imgUrl}-${gIdx}`} className="rounded-lg border border-gray-200 bg-white p-2.5 space-y-2">
                                  <div className="relative overflow-hidden rounded-md bg-gray-100 aspect-[4/3]">
                                    <img
                                      src={imgUrl}
                                      alt={`${selectedProduct.name} gallery ${gIdx + 1}`}
                                      className="w-full h-full object-cover"
                                    />
                                    <span className="absolute top-1.5 left-1.5 rounded bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">
                                      #{gIdx + 1}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={gIdx === 0}
                                        onClick={() => {
                                          const nextGallery = [...galleryList];
                                          [nextGallery[gIdx - 1], nextGallery[gIdx]] = [nextGallery[gIdx], nextGallery[gIdx - 1]];
                                          const next = [...productsData];
                                          next[safeIdx] = { ...next[safeIdx], gallery: nextGallery };
                                          setProductsData(next);
                                        }}
                                        className="rounded border border-gray-200 px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 disabled:opacity-40"
                                        title="Move earlier"
                                      >
                                        <ChevronUp className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={gIdx === galleryList.length - 1}
                                        onClick={() => {
                                          const nextGallery = [...galleryList];
                                          [nextGallery[gIdx], nextGallery[gIdx + 1]] = [nextGallery[gIdx + 1], nextGallery[gIdx]];
                                          const next = [...productsData];
                                          next[safeIdx] = { ...next[safeIdx], gallery: nextGallery };
                                          setProductsData(next);
                                        }}
                                        className="rounded border border-gray-200 px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 disabled:opacity-40"
                                        title="Move later"
                                      >
                                        <ChevronDown className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const ok = await confirm({
                                          title: 'Remove Gallery Image?',
                                          message: `Remove image #${gIdx + 1} from "${selectedProduct.name}" gallery?`,
                                          confirmLabel: 'Remove',
                                          tone: 'danger',
                                        });
                                        if (!ok) return;
                                        const next = [...productsData];
                                        next[safeIdx] = {
                                          ...next[safeIdx],
                                          gallery: galleryList.filter((_, idx) => idx !== gIdx),
                                        };
                                        setProductsData(next);
                                      }}
                                      className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" /> Remove
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </>
              );
            })()}

            {/* ── POLICIES (Advanced) ── */}
            {activeTab === 'policies' && (
              <>
                <div className="flex justify-between items-center">
                  <SectionTitle>Policy Management</SectionTitle>
                  <AddBtn label="Add New Policy" onClick={() => {
                    const next = [...policiesData, {
                      slug: `policy-${Date.now()}`,
                      label: '',
                      title: '',
                      summary: '',
                      content: '',
                      sections: []
                    }];
                    setPoliciesData(next);
                    setExpandedPolicyIndex(next.length - 1);
                  }} />
                </div>
                <div className="space-y-3">
                  {policiesData.map((policy, pIdx) => {
                    const isPolicyOpen = expandedPolicyIndex === pIdx;
                    return (
                    <div key={policy.slug || pIdx} className="border border-gray-200 rounded-lg bg-white overflow-hidden">
                      {/* Policy Header */}
                      <div className="flex justify-between items-center gap-3 px-4 py-3 bg-gray-50">
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-gray-900 truncate">
                            {policy.title || `New Policy ${pIdx + 1}`}
                          </h3>
                          <p className="text-xs text-gray-500 truncate">/policies/{policy.slug || 'slug'}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setExpandedPolicyIndex(isPolicyOpen ? null : pIdx)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-[#fff5f6] px-2.5 py-1.5 text-xs font-medium text-[#e63847] hover:bg-red-100 transition-colors"
                          >
                            {isPolicyOpen ? <ChevronUp className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
                            {isPolicyOpen ? 'Close' : 'Edit'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await confirm({
                                title: 'Delete Policy?',
                                message: `Delete "${policy.title || `Policy ${pIdx + 1}`}"?`,
                                confirmLabel: 'Delete',
                                tone: 'danger',
                              });
                              if (!ok) return;
                              setPoliciesData(policiesData.filter((_, idx) => idx !== pIdx));
                              if (expandedPolicyIndex === pIdx) setExpandedPolicyIndex(null);
                            }}
                            className="text-red-500 hover:text-red-700 p-1.5"
                            title="Delete Policy"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {isPolicyOpen && (
                      <div className="p-4 space-y-4 border-t border-gray-200 bg-gray-50/40">
                      {/* Basic Info */}
                      <div className="grid gap-3 bg-white p-4 rounded-lg border border-gray-200">
                        <Input 
                          label="Policy Name (Required)" 
                          value={policy.title} 
                          onChange={e => {
                            const name = e.target.value;
                            const slug = name.toLowerCase()
                              .replace(/[^a-z0-9]+/g, '-')
                              .replace(/^-|-$/g, '');
                            const updated = [...policiesData];
                            updated[pIdx] = { 
                              ...updated[pIdx], 
                              title: name, 
                              label: name,
                              slug: slug 
                            };
                            setPoliciesData(updated);
                          }} 
                          placeholder="e.g., Privacy Policy"
                        />
                        
                        <div className="grid sm:grid-cols-2 gap-3">
                          <Input 
                            label="URL Slug (auto-generated)" 
                            value={policy.slug} 
                            onChange={e => {
                              const updated = [...policiesData];
                              updated[pIdx] = { ...updated[pIdx], slug: e.target.value };
                              setPoliciesData(updated);
                            }}
                            placeholder="privacy-policy"
                          />
                          <div className="text-xs text-gray-500 flex items-end pb-2">
                            Will appear as: /policies/{policy.slug || 'slug'}
                          </div>
                        </div>
                        
                        <Textarea 
                          label="Summary (Optional)" 
                          value={policy.summary || ''} 
                          onChange={e => {
                            const updated = [...policiesData];
                            updated[pIdx] = { ...updated[pIdx], summary: e.target.value };
                            setPoliciesData(updated);
                          }}
                          rows={2}
                          placeholder="Brief description shown in policy list..."
                        />

                        <Textarea
                          label="Policy Full Content (Text)"
                          value={policy.content || ''}
                          onChange={e => {
                            const updated = [...policiesData];
                            updated[pIdx] = { ...updated[pIdx], content: e.target.value };
                            setPoliciesData(updated);
                          }}
                          rows={10}
                          placeholder="Full policy text (paragraphs separated by blank lines)..."
                        />
                      </div>

                      {/* Content Sections */}
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <label className="text-sm font-semibold text-gray-800">Content Sections</label>
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                const updated = [...policiesData];
                                updated[pIdx].sections = [...(updated[pIdx].sections || []), { 
                                  type: 'heading', 
                                  content: '' 
                                }];
                                setPoliciesData(updated);
                              }}
                              className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-md text-xs hover:bg-blue-100 transition-colors"
                            >
                              + Heading
                            </button>
                            <button
                              onClick={() => {
                                const updated = [...policiesData];
                                updated[pIdx].sections = [...(updated[pIdx].sections || []), { 
                                  type: 'paragraph', 
                                  content: '' 
                                }];
                                setPoliciesData(updated);
                              }}
                              className="px-3 py-1.5 bg-green-50 text-green-600 rounded-md text-xs hover:bg-green-100 transition-colors"
                            >
                              + Paragraph
                            </button>
                            <button
                              onClick={() => {
                                const updated = [...policiesData];
                                updated[pIdx].sections = [...(updated[pIdx].sections || []), { 
                                  type: 'bulletList', 
                                  items: [''] 
                                }];
                                setPoliciesData(updated);
                              }}
                              className="px-3 py-1.5 bg-purple-50 text-purple-600 rounded-md text-xs hover:bg-purple-100 transition-colors"
                            >
                              + Bullet List
                            </button>
                            <button
                              onClick={() => {
                                const updated = [...policiesData];
                                updated[pIdx].sections = [...(updated[pIdx].sections || []), { 
                                  type: 'numberedList', 
                                  items: [''] 
                                }];
                                setPoliciesData(updated);
                              }}
                              className="px-3 py-1.5 bg-[#fff5f6] text-[#e63847] rounded-md text-xs hover:bg-red-100 transition-colors"
                            >
                              + Numbered List
                            </button>
                          </div>
                        </div>

                        {/* Render Sections */}
                        <div className="space-y-3">
                          {(policy.sections || []).map((section, sIdx) => (
                            <div key={sIdx} className="bg-white border border-gray-300 rounded-lg p-4">
                              <div className="flex justify-between items-start mb-3">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-medium px-2 py-1 rounded bg-gray-100 text-gray-700">
                                    Section {sIdx + 1}
                                  </span>
                                  <span className={`text-xs font-medium px-2 py-1 rounded ${
                                    section.type === 'heading' ? 'bg-blue-100 text-blue-700' :
                                    section.type === 'paragraph' ? 'bg-green-100 text-green-700' :
                                    section.type === 'bulletList' ? 'bg-purple-100 text-purple-700' :
                                    'bg-red-100 text-[#c4303c]'
                                  }`}>
                                    {section.type === 'heading' ? '📌 Heading' :
                                     section.type === 'paragraph' ? '📄 Paragraph' :
                                     section.type === 'bulletList' ? '• Bullet List' :
                                     '1. Numbered List'}
                                  </span>
                                </div>
                                <div className="flex gap-2">
                                  {sIdx > 0 && (
                                    <button
                                      onClick={() => {
                                        const updated = [...policiesData];
                                        const sections = [...updated[pIdx].sections];
                                        [sections[sIdx], sections[sIdx - 1]] = [sections[sIdx - 1], sections[sIdx]];
                                        updated[pIdx].sections = sections;
                                        setPoliciesData(updated);
                                      }}
                                      className="text-gray-500 hover:text-gray-700"
                                      title="Move Up"
                                    >
                                      ↑
                                    </button>
                                  )}
                                  {sIdx < (policy.sections?.length || 0) - 1 && (
                                    <button
                                      onClick={() => {
                                        const updated = [...policiesData];
                                        const sections = [...updated[pIdx].sections];
                                        [sections[sIdx], sections[sIdx + 1]] = [sections[sIdx + 1], sections[sIdx]];
                                        updated[pIdx].sections = sections;
                                        setPoliciesData(updated);
                                      }}
                                      className="text-gray-500 hover:text-gray-700"
                                      title="Move Down"
                                    >
                                      ↓
                                    </button>
                                  )}
                                  <button
                                    onClick={() => {
                                      const updated = [...policiesData];
                                      updated[pIdx].sections = updated[pIdx].sections.filter((_, idx) => idx !== sIdx);
                                      setPoliciesData(updated);
                                    }}
                                    className="text-red-500 hover:text-red-700"
                                    title="Delete Section"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>

                              {/* Section Content Based on Type */}
                              {(section.type === 'heading' || section.type === 'paragraph') && (
                                <textarea
                                  value={section.content || ''}
                                  onChange={e => {
                                    const updated = [...policiesData];
                                    updated[pIdx].sections[sIdx].content = e.target.value;
                                    setPoliciesData(updated);
                                  }}
                                  rows={section.type === 'heading' ? 2 : 4}
                                  className={`w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent ${
                                    section.type === 'heading' ? 'font-bold text-lg' : ''
                                  }`}
                                  placeholder={section.type === 'heading' ? 'Enter heading text...' : 'Enter paragraph content...'}
                                />
                              )}

                              {(section.type === 'bulletList' || section.type === 'numberedList') && (
                                <div className="space-y-2">
                                  {(section.items || ['']).map((item, iIdx) => (
                                    <div key={iIdx} className="flex gap-2 items-start">
                                      <span className="text-gray-600 mt-2 font-bold">
                                        {section.type === 'bulletList' ? '•' : `${iIdx + 1}.`}
                                      </span>
                                      <input
                                        type="text"
                                        value={item}
                                        onChange={e => {
                                          const updated = [...policiesData];
                                          updated[pIdx].sections[sIdx].items[iIdx] = e.target.value;
                                          setPoliciesData(updated);
                                        }}
                                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent"
                                        placeholder="Enter list item..."
                                      />
                                      <button
                                        onClick={() => {
                                          const updated = [...policiesData];
                                          updated[pIdx].sections[sIdx].items = updated[pIdx].sections[sIdx].items.filter((_, idx) => idx !== iIdx);
                                          setPoliciesData(updated);
                                        }}
                                        className="text-red-400 hover:text-red-600 mt-2"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  ))}
                                  <button
                                    onClick={() => {
                                      const updated = [...policiesData];
                                      updated[pIdx].sections[sIdx].items = [...(updated[pIdx].sections[sIdx].items || []), ''];
                                      setPoliciesData(updated);
                                    }}
                                    className="text-sm text-[#e63847] hover:text-[#c4303c] font-medium"
                                  >
                                    + Add Item
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                          
                          {(!policy.sections || policy.sections.length === 0) && (
                            <div className="text-center py-8 text-gray-500 border-2 border-dashed border-gray-300 rounded-lg">
                              <p className="text-sm">No sections yet. Click the buttons above to add content!</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Preview Button */}
                      <div className="pt-3 border-t border-gray-300 flex items-center justify-between gap-2">
                        <a
                          href={`/policies/${policy.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200 transition-colors"
                        >
                          <Eye className="w-4 h-4 inline mr-2" />
                          View Public Policy Page
                        </a>
                      </div>
                      </div>
                      )}
                    </div>
                    );
                  })}
                  
                  {policiesData.length === 0 && (
                    <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                      <FileText className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                      <p className="text-gray-600 font-medium">No policies yet</p>
                      <p className="text-sm text-gray-500 mt-1">Click "Add New Policy" to create your first policy</p>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ── TESTIMONIALS ── */}
            {activeTab === 'testimonials' && (
              <>
                <SectionTitle>Testimonials Management</SectionTitle>
                
                {/* Pending Testimonials */}
                {testimonialsData.pending.length > 0 && (
                  <div className="mb-8">
                    <div className="flex items-center justify-between mb-4">
                      <SubTitle>Pending Reviews ({testimonialsData.pending.length})</SubTitle>
                      <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-sm font-medium rounded-full">
                        Requires Action
                      </span>
                    </div>
                    <div className="space-y-4">
                      {testimonialsData.pending.map((testimonial) => (
                        <div key={testimonial.id} className="border-2 border-yellow-200 bg-yellow-50 rounded-lg p-5">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <h4 className="font-semibold text-gray-900">{testimonial.name}</h4>
                              <p className="text-sm text-gray-600">
                                <Phone className="w-3 h-3 inline mr-1" />
                                {testimonial.phone}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">
                                Submitted: {new Date(testimonial.submittedAt).toLocaleString()}
                              </p>
                            </div>
                          </div>
                          <div className="bg-white rounded-lg p-4 mb-4 border border-gray-200">
                            <p className="text-gray-700 leading-relaxed text-[15px]">"{testimonial.text}"</p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={async () => {
                                const ok = await confirm({
                                  title: 'Approve Testimonial?',
                                  message: `Approve testimonial from "${testimonial.name}" so it appears on the website?`,
                                  confirmLabel: 'Approve',
                                  tone: 'primary',
                                });
                                if (ok) {
                                  approveTestimonial(testimonial.id);
                                  setTestimonialsData(getTestimonials());
                                }
                              }}
                              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                              Approve
                            </button>
                            <button
                              onClick={async () => {
                                const ok = await confirm({
                                  title: 'Reject Testimonial?',
                                  message: `Reject and permanently delete testimonial from "${testimonial.name}"?`,
                                  confirmLabel: 'Reject',
                                  tone: 'danger',
                                });
                                if (ok) {
                                  rejectTestimonial(testimonial.id, true);
                                  setTestimonialsData(getTestimonials());
                                }
                              }}
                              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {testimonialsData.pending.length === 0 && (
                  <div className="mb-8 p-6 bg-green-50 border border-green-200 rounded-lg text-center">
                    <svg className="w-12 h-12 mx-auto text-green-600 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-green-800 font-medium">All caught up!</p>
                    <p className="text-sm text-green-700 mt-1">No pending testimonials to review</p>
                  </div>
                )}

                {/* Approved Testimonials */}
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <SubTitle>Approved Testimonials ({testimonialsData.approved.length})</SubTitle>
                    <span className="text-sm text-gray-600">Live on website</span>
                  </div>

                  {testimonialsData.approved.length === 0 ? (
                    <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                      <MessageSquare className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                      <p className="text-gray-600 font-medium">No approved testimonials yet</p>
                      <p className="text-sm text-gray-500 mt-1">Approved testimonials will appear here</p>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-3">
                        {testimonialsData.approved
                          .slice(
                            (testimonialsPage - 1) * testimonialsPageSize,
                            testimonialsPage * testimonialsPageSize
                          )
                          .map((testimonial) => {
                            const isExpanded = expandedTestimonialId === testimonial.id;
                            return (
                              <div key={testimonial.id} className="border border-green-200 bg-white rounded-lg p-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <h4 className="font-semibold text-sm text-gray-900">{testimonial.name}</h4>
                                      <span className="px-2 py-0.5 bg-green-100 text-green-700 text-[11px] font-medium rounded">
                                        ✓ Live
                                      </span>
                                      <span className="text-xs text-gray-500">
                                        {testimonial.phone}
                                      </span>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                      Approved: {testimonial.approvedAt ? new Date(testimonial.approvedAt).toLocaleDateString() : '—'}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => setExpandedTestimonialId(isExpanded ? null : testimonial.id)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-[#fff5f6] text-[#e63847] hover:bg-red-100 transition-colors"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      {isExpanded ? 'Hide' : 'View All'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const ok = await confirm({
                                          title: 'Remove Testimonial?',
                                          message: `Remove testimonial from "${testimonial.name}" from the website?`,
                                          confirmLabel: 'Remove',
                                          tone: 'danger',
                                        });
                                        if (ok) {
                                          rejectTestimonial(testimonial.id, false);
                                          setTestimonialsData(getTestimonials());
                                        }
                                      }}
                                      className="text-red-500 hover:text-red-700 p-1.5"
                                      title="Delete testimonial"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                                {isExpanded && (
                                  <div className="mt-3 bg-gray-50 rounded-lg p-4 border border-gray-200">
                                    <p className="text-gray-700 leading-relaxed text-sm">"{testimonial.text}"</p>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                      </div>
                      <AdminPagination
                        page={testimonialsPage}
                        pageSize={testimonialsPageSize}
                        total={testimonialsData.approved.length}
                        onPageChange={setTestimonialsPage}
                        onPageSizeChange={setTestimonialsPageSize}
                      />
                    </>
                  )}
                </div>

                {/* Info Box */}
                <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800 flex items-start gap-2">
                    <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                    <span>
                      <strong>How it works:</strong> Customers submit testimonials via the website form. New submissions appear in "Pending Reviews" above. 
                      Review each testimonial and click "Approve" to publish it on the website, or "Reject" to delete it.
                    </span>
                  </p>
                </div>
              </>
            )}

            {/* ── Partner Enquiries ── */}
            {activeTab === 'partners' && (
              <>
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div>
                    <SectionTitle>Partner Enquiries</SectionTitle>
                    <p className="-mt-2 text-xs text-gray-500">Enquiries submitted through the public Partner With Us page. New submissions appear here automatically.</p>
                  </div>
                  <button
                    onClick={() => loadPartnersPage(partnersPage, partnersPageSize).catch(() => setPartnersData(getPartnerEnquiries()))}
                    className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    <RefreshCw className="h-4 w-4" /> Refresh
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-600 font-medium">Total Enquiries</p>
                    <p className="text-2xl font-bold text-blue-900 mt-1">{partnersTotal}</p>
                  </div>
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                    <p className="text-sm text-purple-600 font-medium">Partnership Types</p>
                    <p className="text-2xl font-bold text-purple-900 mt-1">
                      {new Set(partnersData.map((p) => p.partnershipType).filter(Boolean)).size}
                    </p>
                  </div>
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <p className="text-sm text-green-600 font-medium">Latest</p>
                    <p className="text-base font-semibold text-green-900 mt-1">
                      {partnersData[0] ? new Date(partnersData[0].createdAt).toLocaleString() : '—'}
                    </p>
                  </div>
                </div>

                {partnersData.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                    <Handshake className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                    <p className="text-gray-600 font-medium">No partner enquiries yet</p>
                    <p className="text-sm text-gray-500 mt-1">Submissions from the Partner With Us page will appear here</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-3">
                      {partnersData.map((partner) => {
                        const isExpanded = expandedPartnerId === partner.id;
                        return (
                          <div key={partner.id} className="border border-gray-200 rounded-lg p-4 bg-white">
                            <div className="flex flex-wrap justify-between items-center gap-3">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="text-sm font-bold text-gray-900 truncate">
                                    {partner.organization || 'Unnamed Organization'}
                                  </h3>
                                  {partner.partnershipType && (
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800">
                                      {partner.partnershipType}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-gray-600 mt-0.5">
                                  <span className="font-semibold">{partner.contactPerson || 'Unknown'}</span>
                                  {' · '}
                                  <span>{partner.phone || '—'}</span>
                                  {' · '}
                                  <span>{partner.createdAt ? new Date(partner.createdAt).toLocaleString() : '—'}</span>
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setExpandedPartnerId(isExpanded ? null : partner.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-[#fff5f6] text-[#e63847] hover:bg-red-100 transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  {isExpanded ? 'Hide' : 'View All'}
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await confirm({
                                      title: 'Delete Partner Enquiry?',
                                      message: `Delete partner enquiry from ${partner.organization || partner.contactPerson || 'this organization'} permanently?`,
                                      confirmLabel: 'Delete',
                                      tone: 'danger',
                                    });
                                    if (ok) {
                                      deletePartnerEnquiry(partner.id);
                                      loadPartnersPage(partnersPage, partnersPageSize).catch(() => {});
                                    }
                                  }}
                                  className="text-red-500 hover:text-red-700 p-1.5"
                                  title="Delete enquiry"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {isExpanded && (
                              <div className="mt-3 space-y-3 border-t border-gray-100 pt-3">
                                <div className="grid sm:grid-cols-2 gap-3 text-xs bg-gray-50 rounded-lg p-3 border border-gray-200">
                                  <p className="flex items-center gap-2">
                                    <Mail className="w-3.5 h-3.5 text-gray-500" />
                                    <span className="text-gray-600">Email:</span>
                                    <a href={`mailto:${partner.email}`} className="font-medium text-[#e63847] hover:underline break-all">
                                      {partner.email || '—'}
                                    </a>
                                  </p>
                                  <p className="flex items-center gap-2">
                                    <Phone className="w-3.5 h-3.5 text-gray-500" />
                                    <span className="text-gray-600">Phone:</span>
                                    <a href={`tel:${partner.phone}`} className="font-medium text-[#e63847] hover:underline">
                                      {partner.phone || '—'}
                                    </a>
                                  </p>
                                  <p>
                                    <span className="text-gray-600">Contact Person:</span>{' '}
                                    <span className="font-medium text-gray-800">{partner.contactPerson || '—'}</span>
                                  </p>
                                  <p>
                                    <span className="text-gray-600">Partnership Type:</span>{' '}
                                    <span className="font-medium text-gray-800">{partner.partnershipType || '—'}</span>
                                  </p>
                                </div>
                                <div className="bg-white rounded-lg p-3 border border-gray-200">
                                  <h4 className="font-semibold text-gray-700 mb-1 text-xs">Message</h4>
                                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{partner.message || '—'}</p>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <AdminPagination
                      page={partnersPage}
                      pageSize={partnersPageSize}
                      totalItems={partnersTotal}
                      onPageChange={setPartnersPage}
                      onPageSizeChange={(size) => { setPartnersPageSize(size); setPartnersPage(1); }}
                    />
                  </>
                )}
              </>
            )}

            {/* ── Contact Submissions ── */}
            {activeTab === 'contacts' && (
              <>
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div>
                    <SectionTitle>Contact Submissions</SectionTitle>
                    <p className="-mt-2 text-xs text-gray-500">Messages sent through the public Contact Us form. New submissions appear here automatically.</p>
                  </div>
                  <button
                    onClick={() => setContactsData(getContacts())}
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    <RefreshCw className="h-4 w-4" /> Refresh
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-600 font-medium">Total Messages</p>
                    <p className="text-2xl font-bold text-blue-900 mt-1">{contactsData.length}</p>
                  </div>
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <p className="text-sm text-green-600 font-medium">Latest</p>
                    <p className="text-base font-semibold text-green-900 mt-1">
                      {contactsData[0] ? new Date(contactsData[0].createdAt).toLocaleString() : '—'}
                    </p>
                  </div>
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                    <p className="text-sm text-purple-600 font-medium">Subjects</p>
                    <p className="text-2xl font-bold text-purple-900 mt-1">
                      {new Set(contactsData.map((c) => c.subject).filter(Boolean)).size}
                    </p>
                  </div>
                </div>

                {contactsData.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                    <Mail className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                    <p className="text-gray-600 font-medium">No contact messages yet</p>
                    <p className="text-sm text-gray-500 mt-1">Messages submitted through the Contact Us page will appear here</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-3">
                      {contactsData.map((contact) => {
                        const isExpanded = expandedContactId === contact.id;
                        return (
                          <div key={contact.id} className="border border-gray-200 rounded-lg p-4 bg-white">
                            <div className="flex flex-wrap justify-between items-center gap-3">
                              <div className="min-w-0">
                                <h3 className="text-sm font-bold text-gray-900 truncate">{contact.subject || 'No subject'}</h3>
                                <p className="text-xs text-gray-600 mt-0.5">
                                  <span className="font-semibold">{contact.name || 'Unknown'}</span>
                                  {' · '}
                                  <span>{contact.email || '—'}</span>
                                  {' · '}
                                  <span>{contact.createdAt ? new Date(contact.createdAt).toLocaleString() : '—'}</span>
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setExpandedContactId(isExpanded ? null : contact.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-[#fff5f6] text-[#e63847] hover:bg-red-100 transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  {isExpanded ? 'Hide' : 'View All'}
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await confirm({
                                      title: 'Delete Contact Message?',
                                      message: `Delete contact message from ${contact.name || 'this user'} permanently?`,
                                      confirmLabel: 'Delete',
                                      tone: 'danger',
                                    });
                                    if (ok) {
                                      deleteContact(contact.id);
                                      loadContactsPage(contactsPage, contactsPageSize).catch(() => {});
                                    }
                                  }}
                                  className="text-red-500 hover:text-red-700 p-1.5"
                                  title="Delete message"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {isExpanded && (
                              <div className="mt-3 space-y-3 border-t border-gray-100 pt-3">
                                <div className="grid sm:grid-cols-2 gap-3 text-xs bg-gray-50 rounded-lg p-3 border border-gray-200">
                                  <p className="flex items-center gap-2">
                                    <Mail className="w-3.5 h-3.5 text-gray-500" />
                                    <span className="text-gray-600">Email:</span>
                                    <a href={`mailto:${contact.email}`} className="font-medium text-[#e63847] hover:underline break-all">
                                      {contact.email || '—'}
                                    </a>
                                  </p>
                                  <p>
                                    <span className="text-gray-600">Message ID:</span>{' '}
                                    <span className="font-mono text-gray-700">{contact.id}</span>
                                  </p>
                                </div>
                                <div className="bg-white rounded-lg p-3 border border-gray-200">
                                  <h4 className="font-semibold text-gray-700 mb-1 text-xs">Message</h4>
                                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{contact.message || '—'}</p>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <AdminPagination
                      page={contactsPage}
                      pageSize={contactsPageSize}
                      total={contactsTotal}
                      onPageChange={setContactsPage}
                      onPageSizeChange={setContactsPageSize}
                    />
                  </>
                )}
              </>
            )}

            {/* ── Complaints ── */}
            {activeTab === 'complaints' && (
              <>
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div>
                    <SectionTitle>Complaints & Grievances</SectionTitle>
                    <p className="-mt-2 text-xs text-gray-500">Complaints registered through the public Complaints page. New submissions appear here automatically.</p>
                  </div>
                  <button
                    onClick={() => setComplaintsData(getComplaints())}
                    className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    <RefreshCw className="h-4 w-4" /> Refresh
                  </button>
                </div>

                <div className="mb-6 rounded-xl border border-gray-200 bg-gray-50/70">
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">Grievance Redressal Details (Complaints Page)</h3>
                      <p className="text-xs text-gray-500">Manage Grievance Officer, Email, Phone, Resolution Timeline, Escalation Process &amp; Notes.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowGrievanceEditor((v) => !v)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#e63847]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#e63847] hover:bg-[#fff5f6]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      {showGrievanceEditor ? 'Close Editor' : 'Edit Grievance Details'}
                    </button>
                  </div>

                  {showGrievanceEditor && (
                    <div className="border-t border-gray-200 bg-white p-5 rounded-b-xl space-y-4">
                      <div className="grid sm:grid-cols-3 gap-4">
                        <Input
                          label="Grievance Officer"
                          value={grievanceData.officer}
                          onChange={(e) => setGrievanceData({ ...grievanceData, officer: e.target.value })}
                        />
                        <Input
                          label="Grievance Email"
                          type="email"
                          value={grievanceData.email}
                          onChange={(e) => setGrievanceData({ ...grievanceData, email: e.target.value })}
                        />
                        <Input
                          label="Grievance Phone"
                          value={grievanceData.phone}
                          onChange={(e) => setGrievanceData({ ...grievanceData, phone: e.target.value })}
                        />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <Textarea
                          label="Resolution Timeline"
                          rows={2}
                          value={grievanceData.resolutionTimeline}
                          onChange={(e) => setGrievanceData({ ...grievanceData, resolutionTimeline: e.target.value })}
                        />
                        <Textarea
                          label="Escalation Process"
                          rows={2}
                          value={grievanceData.escalationProcess}
                          onChange={(e) => setGrievanceData({ ...grievanceData, escalationProcess: e.target.value })}
                        />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <Textarea
                          label="Grievance Note (Bottom of Card)"
                          rows={2}
                          value={grievanceData.note}
                          onChange={(e) => setGrievanceData({ ...grievanceData, note: e.target.value })}
                        />
                        <Textarea
                          label="Please Note (Sidebar Info Box)"
                          rows={2}
                          value={grievanceData.pleaseNote}
                          onChange={(e) => setGrievanceData({ ...grievanceData, pleaseNote: e.target.value })}
                        />
                      </div>
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          disabled={savingGrievance}
                          onClick={async () => {
                            const confirmed = await confirm({
                              title: 'Save Grievance Redressal Details?',
                              message: 'Update the Grievance Redressal details shown on the public Complaints page?',
                              confirmLabel: 'Save Grievance Details',
                              tone: 'primary',
                            });
                            if (!confirmed) return;
                            setSavingGrievance(true);
                            flashSave('saving', 'Saving grievance redressal details…');
                            try {
                              saveGrievanceRedressal(grievanceData);
                              const results = await takeSupabaseResults();
                              const failed = results.filter((r) => !r.ok);
                              if (failed.length) {
                                flashSave('warning', 'Saved locally, but Supabase sync failed.', failed.slice(0, 2).map((r) => String(r.error?.message || r.error)));
                              } else {
                                flashSave('success', 'Grievance Redressal details saved and synced.');
                              }
                            } finally {
                              setSavingGrievance(false);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#e63847] px-4 py-2 text-xs font-semibold text-white hover:bg-[#c62d3c] disabled:opacity-60"
                        >
                          {savingGrievance ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                          {savingGrievance ? 'Saving...' : 'Save Grievance Details'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-600 font-medium">Total Complaints</p>
                    <p className="text-2xl font-bold text-blue-900 mt-1">{complaintsData.length}</p>
                  </div>
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <p className="text-sm text-yellow-600 font-medium">Categories</p>
                    <p className="text-2xl font-bold text-yellow-900 mt-1">
                      {new Set(complaintsData.map((c) => c.category).filter(Boolean)).size}
                    </p>
                  </div>
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <p className="text-sm text-green-600 font-medium">Latest</p>
                    <p className="text-base font-semibold text-green-900 mt-1">
                      {complaintsData[0] ? new Date(complaintsData[0].createdAt).toLocaleString() : '—'}
                    </p>
                  </div>
                </div>

                {complaintsData.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                    <MessageSquare className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                    <p className="text-gray-600 font-medium">No complaints registered yet</p>
                    <p className="text-sm text-gray-500 mt-1">Complaints submitted through the Complaints page will appear here</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-3">
                      {complaintsData.map((complaint) => {
                        const isExpanded = expandedComplaintId === complaint.id;
                        return (
                          <div key={complaint.id} className="border border-gray-200 rounded-lg p-4 bg-white">
                            <div className="flex flex-wrap justify-between items-center gap-3">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="text-sm font-bold text-gray-900">
                                    Ref: {complaint.reference || '—'}
                                  </h3>
                                  {complaint.category && (
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800">
                                      {complaint.category}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-gray-600 mt-0.5">
                                  <span className="font-semibold">{complaint.name || 'Unknown'}</span>
                                  {' · '}
                                  <span>{complaint.mobile || '—'}</span>
                                  {' · '}
                                  <span>{complaint.createdAt ? new Date(complaint.createdAt).toLocaleString() : '—'}</span>
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setExpandedComplaintId(isExpanded ? null : complaint.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-[#fff5f6] text-[#e63847] hover:bg-red-100 transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  {isExpanded ? 'Hide' : 'View All'}
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await confirm({
                                      title: 'Delete Complaint?',
                                      message: `Delete complaint ${complaint.reference || ''} from ${complaint.name || 'this customer'} permanently?`,
                                      confirmLabel: 'Delete',
                                      tone: 'danger',
                                    });
                                    if (ok) {
                                      deleteComplaint(complaint.id);
                                      loadComplaintsPage(complaintsPage, complaintsPageSize).catch(() => {});
                                    }
                                  }}
                                  className="text-red-500 hover:text-red-700 p-1.5"
                                  title="Delete complaint"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {isExpanded && (
                              <div className="mt-3 space-y-3 border-t border-gray-100 pt-3">
                                <div className="grid md:grid-cols-2 gap-3">
                                  <div className="bg-gray-50 rounded-lg p-3 border border-gray-200 text-xs space-y-1.5">
                                    <h4 className="font-semibold text-gray-700 mb-1 flex items-center gap-1.5">
                                      <Users className="w-3.5 h-3.5" /> Customer Information
                                    </h4>
                                    <p><span className="text-gray-600">Name:</span> <span className="font-medium">{complaint.name || '—'}</span></p>
                                    <p className="flex items-center gap-1">
                                      <Phone className="w-3 h-3 text-gray-600" />
                                      <span className="text-gray-600">Mobile:</span>
                                      <a href={`tel:${complaint.mobile}`} className="font-medium text-[#e63847] hover:underline">
                                        {complaint.mobile || '—'}
                                      </a>
                                    </p>
                                    <p className="flex items-center gap-1">
                                      <Mail className="w-3 h-3 text-gray-600" />
                                      <span className="text-gray-600">Email:</span>
                                      <a href={`mailto:${complaint.email}`} className="font-medium text-[#e63847] hover:underline break-all">
                                        {complaint.email || '—'}
                                      </a>
                                    </p>
                                  </div>

                                  <div className="bg-gray-50 rounded-lg p-3 border border-gray-200 text-xs space-y-1.5">
                                    <h4 className="font-semibold text-gray-700 mb-1 flex items-center gap-1.5">
                                      <MessageSquare className="w-3.5 h-3.5" /> Complaint Details
                                    </h4>
                                    <p><span className="text-gray-600">Product:</span> <span className="font-medium">{complaint.product || 'Not specified'}</span></p>
                                    <p><span className="text-gray-600">Category:</span> <span className="font-medium">{complaint.category || '—'}</span></p>
                                    <p><span className="text-gray-600">Preferred contact:</span> <span className="font-medium">{complaint.contactMethod || '—'}</span></p>
                                  </div>
                                </div>

                                <div className="bg-white rounded-lg p-3 border border-gray-200">
                                  <h4 className="font-semibold text-gray-700 mb-1 text-xs">Description</h4>
                                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{complaint.description || '—'}</p>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <AdminPagination
                      page={complaintsPage}
                      pageSize={complaintsPageSize}
                      total={complaintsTotal}
                      onPageChange={setComplaintsPage}
                      onPageSizeChange={setComplaintsPageSize}
                    />
                  </>
                )}
              </>
            )}

            {/* ── FAQ ── */}
            {activeTab === 'faq' && <FaqManager />}

            {/* ── Careers ── */}
            {activeTab === 'careers' && (
              <>
                <SectionTitle>Careers Page</SectionTitle>
                <div className="grid gap-4">
                  <Input label="Page Title" value={careersData.pageTitle} onChange={e => setCareersData({...careersData, pageTitle: e.target.value})} />
                  <Textarea label="Page Subtitle" value={careersData.pageSubtitle} onChange={e => setCareersData({...careersData, pageSubtitle: e.target.value})} rows={2} />
                  <div className="flex items-center justify-between gap-3">
                    <SubTitle>Job Listings</SubTitle>
                    <button
                      onClick={() => {
                        if (editingJobId) {
                          flashSave('error', 'Finish editing the current career before creating another.');
                          return;
                        }
                        const incomplete = careerJobs.findIndex(job =>
                          !job?.title?.trim() || !job?.category?.trim() || !plainDescription(job?.description)
                        );
                        if (incomplete !== -1) {
                          setCareerDraftSnapshot(JSON.parse(JSON.stringify(careerJobs[incomplete])));
                          setEditingJobId(careerJobs[incomplete].id || `job-${incomplete}`);
                          flashSave('error', 'Complete the unfinished career before creating another.');
                          return;
                        }
                        const id = `job_${Date.now()}`;
                        setCareersData({
                          ...careersData,
                          jobs: [...careerJobs, {
                            id,
                            title: JOB_TITLES[0],
                            category: JOB_CATEGORIES[0],
                            description: '',
                          }],
                        });
                        setCareerDraftSnapshot(null);
                        setEditingJobId(id);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#e63847] px-3 py-2 text-sm font-semibold text-white hover:bg-[#c62d3c]"
                    >
                      <Plus className="h-4 w-4" /> Create Careers
                    </button>
                  </div>
                  <div className="space-y-3">
                    {careerJobs.map((job, i) => {
                      const jobKey = job.id || `job-${i}`;
                      const isEditing = editingJobId === jobKey;
                      return (
                        <div key={jobKey} className="rounded-lg border border-gray-200 bg-white">
                          {isEditing ? (
                            <div className="space-y-4 p-4">
                              <div className="flex items-center justify-between gap-3">
                                <h3 className="font-semibold text-gray-900">Edit Career</h3>
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    onClick={() => {
                                      let nextJobs;
                                      if (careerDraftSnapshot) {
                                        nextJobs = [...careerJobs];
                                        nextJobs[i] = careerDraftSnapshot;
                                      } else {
                                        nextJobs = delArr(careerJobs, i);
                                      }
                                      setCareersData({ ...careersData, jobs: nextJobs });
                                      setCareerDraftSnapshot(null);
                                      setEditingJobId(null);
                                      flashSave('success', 'Career changes discarded.');
                                    }}
                                    className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    disabled={saveStatus === 'saving'}
                                    onClick={async () => {
                                      const error = validateCareerJob(job, careerJobs, i);
                                      if (error) {
                                        flashSave('error', error);
                                        return;
                                      }
                                      await persistCareers(careersData, 'Career saved and synced.');
                                      setCareerDraftSnapshot(null);
                                      setEditingJobId(null);
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-md bg-[#e63847] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#c62d3c] disabled:opacity-60"
                                  >
                                    {saveStatus === 'saving' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                    {saveStatus === 'saving' ? 'Saving...' : 'Save'}
                                  </button>
                                </div>
                              </div>
                              <div className="grid sm:grid-cols-2 gap-3">
                                <Select
                                  label="Job Title"
                                  value={job.title}
                                  options={jobTitleOptions}
                                  onChange={e => setCareersData({...careersData, jobs: updArr(careersData.jobs, i, 'title', e.target.value)})}
                                />
                                <Select
                                  label="Job Category"
                                  value={job.category || job.dept || ''}
                                  options={jobCategoryOptions}
                                  onChange={e => setCareersData({...careersData, jobs: updArr(careersData.jobs, i, 'category', e.target.value)})}
                                />
                              </div>
                              <RichTextEditor
                                label="Job Description"
                                value={job.description || ''}
                                placeholder="Write the complete job description. Use the toolbar for bold, lists, alignment and links…"
                                onChange={html => setCareersData({...careersData, jobs: updArr(careersData.jobs, i, 'description', html)})}
                              />
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                              <div>
                                <p className="font-semibold text-gray-900">{job.title || `Job ${i + 1}`}</p>
                                <p className="mt-0.5 text-xs text-gray-500">{job.category || job.dept || 'No category'}</p>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  onClick={() => {
                                    if (editingJobId && editingJobId !== jobKey) {
                                      flashSave('error', 'Finish editing the current career before editing another.');
                                      return;
                                    }
                                    setCareerDraftSnapshot(JSON.parse(JSON.stringify(job)));
                                    setEditingJobId(jobKey);
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                                >
                                  <Edit3 className="h-3.5 w-3.5" /> Edit
                                </button>
                                <button
                                  onClick={() => {
                                    if (confirm(`Delete ${job.title || 'this career'}?`)) {
                                      const next = { ...careersData, jobs: delArr(careersData.jobs, i) };
                                      if (isEditing) setEditingJobId(null);
                                      persistCareers(next, 'Career deleted and synced.');
                                    }
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-md border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" /> Delete
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {!careerJobs.length && (
                      <p className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-sm text-gray-500">
                        No careers yet. Use Create Careers to add one.
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* ── Career Applications ── */}
            {activeTab === 'career-applications' && (
              <>
                <SectionTitle>Career Applications</SectionTitle>
                <p className="mb-4 text-sm text-gray-500">
                  Review resumes and contact details submitted from the Careers page.
                </p>
                <CareerApplicationsManager />
              </>
            )}

            {/* ── Footer ── */}
            {activeTab === 'footer' && (
              <>
                <SectionTitle>Footer</SectionTitle>
                <div className="grid gap-4">
                  <Input label="CTA Heading" value={footerData.ctaHeading} onChange={e => setFooterData({...footerData, ctaHeading: e.target.value})} />
                  <Textarea label="CTA Subtext" value={footerData.ctaSubtext} onChange={e => setFooterData({...footerData, ctaSubtext: e.target.value})} rows={2} />
                  <Textarea label="Disclaimer Text" value={footerData.disclaimer} onChange={e => setFooterData({...footerData, disclaimer: e.target.value})} rows={3} />
                  <Input label="Copyright Text" value={footerData.copyright} onChange={e => setFooterData({...footerData, copyright: e.target.value})} />
                </div>

                <div className="mt-6 space-y-6">
                  {[
                    { key: 'quickLinks', title: 'Quick Links' },
                    { key: 'customerSupportLinks', title: 'Customer Support' },
                    {
                      key: 'productLinks',
                      title: 'Products',
                      autoItems: (productsData || [])
                        .filter((p) => p && p.active !== false && !p.parentSlug)
                        .map((p) => ({
                          label: String(p.name || '').replace(/^Ramaiah\s+/i, ''),
                          to: `/products/${p.slug}`,
                        })),
                    },
                  ].map((col) => {
                    const list = Array.isArray(footerData[col.key])
                      ? footerData[col.key]
                      : col.autoItems || [];
                    const setList = (nextList) =>
                      setFooterData({ ...footerData, [col.key]: nextList });

                    return (
                      <div key={col.key} className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-bold text-gray-900">{col.title} ({list.length})</h3>
                            {col.key === 'productLinks' && !Array.isArray(footerData.productLinks) && (
                              <p className="text-xs text-gray-500">Auto-synced from active Loan Products (edit or add to customize).</p>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {col.key === 'productLinks' && Array.isArray(footerData.productLinks) && (
                              <button
                                type="button"
                                onClick={() => setFooterData({ ...footerData, productLinks: null })}
                                className="px-2.5 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-100"
                              >
                                Reset to Auto-Sync
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setList([...list, { label: '', to: '/' }])}
                              className="inline-flex items-center gap-1 px-3 py-1 bg-[#fff5f6] text-[#e63847] border border-red-200 rounded-lg text-xs font-semibold hover:bg-red-100"
                            >
                              <Plus className="w-3.5 h-3.5" /> Add Link
                            </button>
                          </div>
                        </div>

                        {list.length === 0 ? (
                          <p className="text-xs text-gray-500 italic">No links in {col.title}. Click Add Link to add one.</p>
                        ) : (
                          <div className="space-y-2">
                            {list.map((link, idx) => (
                              <div key={idx} className="grid sm:grid-cols-[1fr_1.4fr_auto] gap-2 items-center">
                                <input
                                  type="text"
                                  value={link.label || ''}
                                  onChange={(e) => {
                                    const next = [...list];
                                    next[idx] = { ...next[idx], label: e.target.value };
                                    setList(next);
                                  }}
                                  placeholder="Link Label (e.g. About Us)"
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-[#e63847] focus:border-transparent"
                                />
                                <input
                                  type="text"
                                  value={link.to || ''}
                                  onChange={(e) => {
                                    const next = [...list];
                                    next[idx] = { ...next[idx], to: e.target.value };
                                    setList(next);
                                  }}
                                  placeholder="/about or https://..."
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white font-mono focus:ring-2 focus:ring-[#e63847] focus:border-transparent"
                                />
                                <button
                                  type="button"
                                  onClick={() => setList(list.filter((_, i) => i !== idx))}
                                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg justify-self-start sm:justify-self-auto"
                                  title="Remove link"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* ── Meta Tags ── */}
            {activeTab === 'meta-tags' && <MetaTagsManager />}

            {/* ── Images ── */}
            {activeTab === 'images' && (
              <>
                <SectionTitle>Manage Images</SectionTitle>

                {/* Logo */}
                <div className="mb-6">
                  <SubTitle>Company Logo</SubTitle>
                  <ImageUploader
                    currentImage={images.logo}
                    onUpload={(imageData) => setImages({ ...images, logo: imageData })}
                    label="Upload Logo"
                    aspectRatio="1/1"
                  />
                </div>

                {/* Hero */}
                <div className="mb-6">
                  <SubTitle>Hero Image</SubTitle>
                  <ImageUploader
                    currentImage={images.hero}
                    onUpload={(imageData) => setImages({ ...images, hero: imageData })}
                    label="Upload Hero Image"
                    aspectRatio="16/9"
                  />
                </div>

                {/* CEO */}
                <div className="mb-6">
                  <SubTitle>CEO Image</SubTitle>
                  <ImageUploader
                    currentImage={images.ceo}
                    onUpload={(imageData) => setImages({ ...images, ceo: imageData })}
                    label="Upload CEO Image"
                    aspectRatio="1/1"
                  />
                </div>

                {/* Gallery with Drag and Drop Reordering */}
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <SubTitle>Gallery Images</SubTitle>
                    <button 
                      onClick={() => handleImageUpload('gallery')} 
                      className="flex items-center gap-2 px-3 py-2 bg-[#e63847] text-white rounded-lg hover:bg-[#c4303c] text-sm transition-colors"
                    >
                      <Plus className="w-4 h-4" /> Add Image
                    </button>
                  </div>
                  
                  <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800 flex items-start gap-2">
                      <GripVertical className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span><strong>Tip:</strong> Drag and drop images to reorder them. The order here will be reflected on your website gallery.</span>
                    </p>
                  </div>

                  {images.gallery.length === 0 ? (
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                      <Image className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                      <p className="text-gray-600 font-medium">No gallery images yet</p>
                      <p className="text-sm text-gray-500 mt-1">Click "Add Image" to upload your first gallery image</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {images.gallery.map((img, index) => (
                        <div
                          key={index}
                          draggable
                          onDragStart={(e) => handleGalleryDragStart(e, index)}
                          onDragOver={(e) => handleGalleryDragOver(e, index)}
                          onDragEnd={handleGalleryDragEnd}
                          className={`relative group aspect-square border-2 rounded-lg overflow-hidden cursor-move transition-all ${
                            draggedIndex === index 
                              ? 'border-[#e63847] opacity-50 scale-95' 
                              : 'border-gray-300 hover:border-[#e63847]'
                          }`}
                        >
                          <img 
                            src={img} 
                            alt={`Gallery ${index + 1}`} 
                            className="w-full h-full object-cover pointer-events-none" 
                          />
                          
                          {/* Drag handle indicator */}
                          <div className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm rounded p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <GripVertical className="w-4 h-4 text-gray-600" />
                          </div>
                          
                          {/* Position badge */}
                          <div className="absolute top-2 right-2 bg-black/70 text-white text-xs font-bold rounded px-2 py-1">
                            {index + 1}
                          </div>
                          
                          {/* Action buttons on hover */}
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            <button 
                              onClick={() => handleImageUpload('gallery', index)} 
                              className="p-2 bg-white rounded-md hover:bg-gray-100 transition-colors"
                              title="Replace image"
                            >
                              <Edit3 className="w-4 h-4 text-gray-700" />
                            </button>
                            <button 
                              onClick={() => setImages({ ...images, gallery: images.gallery.filter((_, i) => i !== index) })} 
                              className="p-2 bg-white rounded-md hover:bg-red-50 transition-colors"
                              title="Delete image"
                            >
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ── Email Notifications ── */}
            {activeTab === 'email-notifications' && (
              <EmailNotificationManager />
            )}

            {/* ── Accounts Management ── */}
            {activeTab === 'accounts' && (
              <AccountManagement />
            )}

            {SECTION_SAVE_TABS.has(activeTab) && (
              <div className="pt-4 border-t border-gray-200 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleSave(activeTab)}
                  disabled={saveStatus === 'saving'}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#e63847] text-white rounded-lg hover:bg-[#c4303c] disabled:opacity-60 text-sm font-medium transition-colors"
                >
                  {saveStatus === 'saving' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {saveStatus === 'saving' ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  );
}
