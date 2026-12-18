import { useEffect, useMemo, useState } from 'react';
import {
  Tag,
  Plus,
  Trash2,
  Save,
  Edit3,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  Globe,
  Loader2,
  Image as ImageIcon,
  FileText,
  LayoutGrid,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  getSeoMetaTags,
  saveSeoMetaTags,
  getLoanProducts,
  getNavbar,
  getImages,
  getBranches,
  getTopManagement,
} from '../services/contentService';
import { getPolicyDetails } from '../data/policyContent';
import { downloadFiles } from '../data/policyData';
import { takeSupabaseResults } from '../services/supabaseSync';
import { useAdminConfirm } from './AdminConfirmModal';

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent bg-white';

const CORE_ROUTES = [
  { label: 'Home Page', targetType: 'page', targetPath: '/' },
  { label: 'Contact Us', targetType: 'page', targetPath: '/contact' },
  { label: 'About Us', targetType: 'page', targetPath: '/about' },
  { label: 'Careers', targetType: 'page', targetPath: '/careers' },
  { label: 'Branches', targetType: 'page', targetPath: '/branches' },
  { label: 'Top Management (CEO)', targetType: 'page', targetPath: '/top-management' },
  { label: 'Board of Directors', targetType: 'page', targetPath: '/board-of-directors' },
  { label: 'Products Listing', targetType: 'page', targetPath: '/products' },
  { label: 'EMI Calculator', targetType: 'page', targetPath: '/emi-calculator' },
  { label: 'Partner With Us', targetType: 'page', targetPath: '/partner' },
  { label: 'FAQ', targetType: 'page', targetPath: '/faq' },
  { label: 'Policies', targetType: 'page', targetPath: '/policies' },
  { label: 'Gallery', targetType: 'page', targetPath: '/gallery' },
  { label: 'Downloads', targetType: 'page', targetPath: '/downloads' },
  { label: 'Complaints', targetType: 'page', targetPath: '/complaints' },
];

const TARGET_TYPES = [
  { value: 'page', label: 'Page' },
  { value: 'product', label: 'Loan Product' },
  { value: 'policy', label: 'Policy' },
  { value: 'document', label: 'Document' },
  { value: 'image', label: 'Image / Gallery' },
  { value: 'section', label: 'Dynamic Section' },
];

export default function MetaTagsManager() {
  const [seoData, setSeoData] = useState(getSeoMetaTags);
  const [activeSubTab, setActiveSubTab] = useState('pages'); // 'pages' | 'images' | 'documents' | 'global'
  const [expandedId, setExpandedId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [pinging, setPinging] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [selectedPreset, setSelectedPreset] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const { confirm, confirmModal } = useAdminConfirm();

  useEffect(() => {
    const refresh = () => setSeoData(getSeoMetaTags());
    window.addEventListener('contentUpdated', refresh);
    return () => window.removeEventListener('contentUpdated', refresh);
  }, []);

  // All site images discovered from Supabase/local content
  const discoveredImages = useMemo(() => {
    const list = [];
    const seenUrls = new Set();
    const pushImg = (item) => {
      const url = String(item?.imageUrl || '').trim();
      if (!url || seenUrls.has(url)) return;
      seenUrls.add(url);
      list.push(item);
    };

    const siteImages = getImages() || {};
    const ceo = getTopManagement() || {};
    if (siteImages.logo) {
      pushImg({ label: 'Company Logo', targetType: 'image', targetPath: '/', imageUrl: siteImages.logo });
    }
    if (siteImages.hero) {
      pushImg({ label: 'Hero Banner', targetType: 'image', targetPath: '/', imageUrl: siteImages.hero });
    }
    if (siteImages.ceo || ceo.image) {
      pushImg({
        label: `CEO Photo (${ceo.name || 'Leadership'})`,
        targetType: 'image',
        targetPath: '/top-management',
        imageUrl: siteImages.ceo || ceo.image,
      });
    }
    (Array.isArray(siteImages.gallery) ? siteImages.gallery : []).forEach((imgUrl, idx) => {
      pushImg({ label: `Gallery Photo #${idx + 1}`, targetType: 'image', targetPath: '/gallery', imageUrl: imgUrl });
    });

    (getLoanProducts() || []).forEach((p) => {
      if (!p?.slug) return;
      if (p.image) {
        pushImg({
          label: `Product: ${p.name || p.slug} (Main)`,
          targetType: 'image',
          targetPath: `/products/${p.slug}`,
          imageUrl: p.image,
        });
      }
      (Array.isArray(p.gallery) ? p.gallery : []).forEach((imgUrl, idx) => {
        pushImg({
          label: `Product: ${p.name || p.slug} Gallery #${idx + 1}`,
          targetType: 'image',
          targetPath: `/products/${p.slug}`,
          imageUrl: imgUrl,
        });
      });
    });

    (getBranches() || []).forEach((b) => {
      if (b?.image) {
        pushImg({
          label: `Branch: ${b.name || 'Branch'}`,
          targetType: 'image',
          targetPath: '/branches',
          imageUrl: b.image,
        });
      }
    });

    const navItems = getNavbar()?.items || [];
    navItems.forEach((i) => {
      if (String(i?.to || '').startsWith('/section/') && i.content?.image) {
        pushImg({
          label: `Section: ${i.label || i.to}`,
          targetType: 'image',
          targetPath: i.to,
          imageUrl: i.content.image,
        });
      }
    });

    return list;
  }, [seoData]);

  // All site documents discovered
  const discoveredDocuments = useMemo(() => {
    const navItems = getNavbar()?.items || [];
    return [
      ...(downloadFiles || []).map((doc) => ({
        label: doc.name,
        targetType: 'document',
        targetPath: '/downloads',
      })),
      ...navItems.flatMap((i) =>
        (Array.isArray(i?.content?.documents) ? i.content.documents : [])
          .filter((d) => d?.name || d?.fileName)
          .map((d) => ({
            label: `${d.name || d.fileName} (${i.label || i.to})`,
            targetType: 'document',
            targetPath: i.to || '/downloads',
          }))
      ),
    ];
  }, [seoData]);

  // Page/Product/Policy/Section presets
  const pagePresets = useMemo(() => {
    const products = (getLoanProducts() || [])
      .filter((p) => p?.slug)
      .map((p) => ({
        label: `Product: ${p.name || p.slug}`,
        targetType: 'product',
        targetPath: `/products/${p.slug}`,
      }));

    const policies = (getPolicyDetails() || [])
      .filter((p) => p?.slug)
      .map((p) => ({
        label: `Policy: ${p.title || p.slug}`,
        targetType: 'policy',
        targetPath: `/policies/${p.slug}`,
      }));

    const navItems = getNavbar()?.items || [];
    const sections = navItems
      .filter((i) => String(i?.to || '').startsWith('/section/'))
      .map((i) => ({
        label: `Section: ${i.label || i.to}`,
        targetType: 'section',
        targetPath: i.to,
      }));

    return [...CORE_ROUTES, ...products, ...policies, ...sections];
  }, [seoData]);

  const showFeedback = (text, type = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 5000);
  };

  const handleSave = async () => {
    const ok = await confirm({
      title: 'Save Meta Tags?',
      message: 'Save and apply these SEO meta tags across the website?',
      confirmLabel: 'Save Meta Tags',
      tone: 'primary',
    });
    if (!ok) return;

    setSaving(true);
    try {
      saveSeoMetaTags(seoData);
      const results = await takeSupabaseResults().catch(() => []);
      if (results.some((r) => r && r.ok === false)) {
        showFeedback('Saved locally, but Supabase sync failed.', 'error');
      } else {
        showFeedback('SEO meta tags saved and synced to Supabase.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePingSearchEngines = async () => {
    setPinging(true);
    try {
      const paths = [
        '/',
        '/contact',
        '/about',
        '/careers',
        '/branches',
        '/top-management',
        '/board-of-directors',
        '/products',
        '/emi-calculator',
        '/faq',
        ...(seoData.entries || []).map((e) => e.targetPath).filter(Boolean),
      ];
      const res = await fetch('/api/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paths: [...new Set(paths)] }),
      });
      const json = await res.json().catch(() => ({}));
      if (json.ok) {
        showFeedback(`Submitted ${json.submitted || 0} URLs to IndexNow for faster search re-indexing.`);
      } else {
        showFeedback('IndexNow ping only runs on the live deployed Vercel domain.', 'error');
      }
    } catch {
      showFeedback('IndexNow ping only runs on the live deployed Vercel domain.', 'error');
    } finally {
      setPinging(false);
    }
  };

  const addEntry = (preset) => {
    const id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `seo_${Date.now()}`;
    const newEntry = {
      id,
      targetType: preset?.targetType || 'page',
      targetLabel: preset?.label || 'Custom Page / Item',
      targetPath: preset?.targetPath || '/',
      ...(preset?.imageUrl ? { imageUrl: preset.imageUrl } : {}),
      title: '',
      description: '',
      keywords: '',
      metaTags: [{ name: '', content: '' }],
    };
    setSeoData((prev) => ({ ...prev, entries: [newEntry, ...(prev.entries || [])] }));
    setExpandedId(id);
    setSelectedPreset('');
    return id;
  };

  const openOrCreateImageEntry = (imgItem) => {
    const existing = (seoData.entries || []).find(
      (e) => e.targetType === 'image' && e.imageUrl === imgItem.imageUrl
    );
    if (existing) {
      setExpandedId(existing.id === expandedId ? null : existing.id);
    } else {
      addEntry({
        label: imgItem.label,
        targetType: 'image',
        targetPath: imgItem.targetPath,
        imageUrl: imgItem.imageUrl,
      });
    }
  };

  const openOrCreateDocEntry = (docItem) => {
    const existing = (seoData.entries || []).find(
      (e) => e.targetType === 'document' && e.targetLabel === docItem.label
    );
    if (existing) {
      setExpandedId(existing.id === expandedId ? null : existing.id);
    } else {
      addEntry({
        label: docItem.label,
        targetType: 'document',
        targetPath: docItem.targetPath,
      });
    }
  };

  const updateEntry = (id, patch) => {
    setSeoData((prev) => ({
      ...prev,
      entries: (prev.entries || []).map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  };

  const deleteEntry = (id) => {
    setSeoData((prev) => ({
      ...prev,
      entries: (prev.entries || []).filter((e) => e.id !== id),
    }));
    if (expandedId === id) setExpandedId(null);
  };

  const entries = seoData.entries || [];
  const q = searchQuery.trim().toLowerCase();

  const pageEntries = entries.filter(
    (e) =>
      e.targetType !== 'image' &&
      e.targetType !== 'document' &&
      (!q ||
        String(e.targetLabel || '').toLowerCase().includes(q) ||
        String(e.targetPath || '').toLowerCase().includes(q) ||
        String(e.keywords || '').toLowerCase().includes(q))
  );

  const imageEntriesCount = entries.filter((e) => e.targetType === 'image').length;
  const docEntriesCount = entries.filter((e) => e.targetType === 'document').length;

  const renderEntryEditor = (entry) => (
    <div className="p-4 border-t border-gray-200 space-y-4 bg-white">
      <div className="grid sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Target Type</label>
          <select
            value={entry.targetType || 'page'}
            onChange={(e) => updateEntry(entry.id, { targetType: e.target.value })}
            className={inputClass}
          >
            {TARGET_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Display Label</label>
          <input
            type="text"
            value={entry.targetLabel || ''}
            onChange={(e) => updateEntry(entry.id, { targetLabel: e.target.value })}
            placeholder="e.g. Home Page or Hero Banner"
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Target Route Path</label>
          <input
            type="text"
            value={entry.targetPath || ''}
            onChange={(e) => updateEntry(entry.id, { targetPath: e.target.value })}
            placeholder="/ or /products/slug or *"
            className={inputClass}
          />
        </div>
      </div>

      {entry.targetType === 'image' && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-3 rounded-lg bg-gray-50 border border-gray-200">
          {entry.imageUrl && (
            <img
              src={entry.imageUrl}
              alt={entry.targetLabel || 'Image preview'}
              className="h-20 w-28 rounded-lg border border-gray-200 object-cover bg-white shrink-0"
            />
          )}
          <div className="flex-1 min-w-0">
            <label className="block text-xs font-medium text-gray-700 mb-1">Image URL</label>
            <input
              type="text"
              value={entry.imageUrl || ''}
              onChange={(e) => updateEntry(entry.id, { imageUrl: e.target.value })}
              placeholder="https://... or /images/..."
              className={inputClass}
            />
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            {entry.targetType === 'image' ? 'Image SEO Title / Alt Text' : 'SEO Title Override (optional)'}
          </label>
          <input
            type="text"
            value={entry.title || ''}
            onChange={(e) => updateEntry(entry.id, { title: e.target.value })}
            placeholder={entry.targetType === 'image' ? 'e.g. Ramaiah Capital Loan Branch in Ashwath Nagar' : 'Page <title>'}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Keywords (comma-separated)</label>
          <input
            type="text"
            value={entry.keywords || ''}
            onChange={(e) => updateEntry(entry.id, { keywords: e.target.value })}
            placeholder="keyword1, keyword2, Bangalore NBFC"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          Meta Description {entry.targetType === 'image' ? '/ Image Caption' : 'Override (optional)'}
        </label>
        <textarea
          rows={2}
          value={entry.description || ''}
          onChange={(e) => updateEntry(entry.id, { description: e.target.value })}
          placeholder="Concise description shown in Google Search results..."
          className={inputClass}
        />
      </div>

      {/* Custom meta tags */}
      <div className="space-y-2 pt-2 border-t border-gray-100">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-gray-700">
            Custom &lt;meta&gt; Tags ({(entry.metaTags || []).length})
          </label>
          <button
            type="button"
            onClick={() =>
              updateEntry(entry.id, {
                metaTags: [...(entry.metaTags || []), { name: '', content: '' }],
              })
            }
            className="inline-flex items-center gap-1 text-xs font-medium text-[#e63847] hover:underline"
          >
            <Plus className="w-3.5 h-3.5" /> Add Meta Tag
          </button>
        </div>

        {(entry.metaTags || []).map((tag, tagIdx) => (
          <div key={tagIdx} className="grid sm:grid-cols-[1fr_1.5fr_auto] gap-2 items-center">
            <input
              type="text"
              value={tag.name}
              onChange={(e) => {
                const next = [...(entry.metaTags || [])];
                next[tagIdx] = { ...next[tagIdx], name: e.target.value };
                updateEntry(entry.id, { metaTags: next });
              }}
              placeholder="name (e.g. og:image:alt, subject)"
              className={inputClass}
            />
            <input
              type="text"
              value={tag.content}
              onChange={(e) => {
                const next = [...(entry.metaTags || [])];
                next[tagIdx] = { ...next[tagIdx], content: e.target.value };
                updateEntry(entry.id, { metaTags: next });
              }}
              placeholder="content value"
              className={inputClass}
            />
            <button
              type="button"
              onClick={() =>
                updateEntry(entry.id, {
                  metaTags: (entry.metaTags || []).filter((_, i) => i !== tagIdx),
                })
              }
              className="p-2 text-red-500 hover:bg-red-50 rounded-lg justify-self-start sm:justify-self-auto"
              title="Remove tag"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {confirmModal}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-gray-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Tag className="w-5 h-5 text-[#e63847]" />
            SEO &amp; Meta Tags
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Manage Google search titles, descriptions, keywords, image SEO tags, and document tags cleanly in one place.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={pinging}
            onClick={handlePingSearchEngines}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-medium rounded-lg transition-colors disabled:opacity-60"
          >
            {pinging ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5 text-[#e63847]" />}
            Ping Search Engines
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#e63847] hover:bg-[#c4303c] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : 'Save All Meta Tags'}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm border ${
            feedback.type === 'error'
              ? 'bg-red-50 text-red-700 border-red-200'
              : 'bg-green-50 text-green-700 border-green-200'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Clean Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gray-50 p-1.5 rounded-xl border border-gray-200">
        <div className="flex flex-wrap gap-1">
          {[
            { id: 'pages', label: `Pages & Products (${pageEntries.length})`, icon: LayoutGrid },
            { id: 'images', label: `Images (${discoveredImages.length})`, icon: ImageIcon, badge: imageEntriesCount },
            { id: 'documents', label: `Documents (${discoveredDocuments.length})`, icon: FileText, badge: docEntriesCount },
            { id: 'global', label: 'Global Keywords & Tags', icon: Globe },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveSubTab(tab.id);
                  setExpandedId(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-white text-[#e63847] shadow-sm border border-gray-200'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-white/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.badge > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-green-100 text-green-700 text-[10px]">
                    {tab.badge} tagged
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeSubTab !== 'global' && (
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter items..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-[#e63847] focus:border-transparent"
            />
          </div>
        )}
      </div>

      {/* TAB 1: Pages, Products, Policies & Sections */}
      {activeSubTab === 'pages' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-gray-200">
            <p className="text-xs text-gray-600">
              Add or edit SEO titles, descriptions, and keywords for any page, loan product, policy, or custom section.
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <select
                value={selectedPreset}
                onChange={(e) => {
                  const idx = e.target.value;
                  if (idx === '') return;
                  addEntry(pagePresets[Number(idx)]);
                }}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-[#e63847] max-w-[240px]"
              >
                <option value="">+ Add Page / Product / Policy…</option>
                {pagePresets.map((t, idx) => (
                  <option key={`${t.targetPath}-${idx}`} value={idx}>
                    {t.label} ({t.targetPath})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => addEntry(null)}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#fff5f6] text-[#e63847] border border-red-200 rounded-lg text-xs font-semibold hover:bg-red-100"
              >
                <Plus className="w-3.5 h-3.5" /> Custom Page
              </button>
            </div>
          </div>

          {pageEntries.length === 0 ? (
            <div className="text-center py-10 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
              <Tag className="w-8 h-8 mx-auto text-gray-400 mb-2" />
              <p className="text-sm font-medium text-gray-600">No matching page entries found</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {pageEntries.map((entry) => {
                const isOpen = expandedId === entry.id;
                const tagCount = (entry.metaTags || []).filter((t) => t.name || t.content).length;
                return (
                  <div key={entry.id} className="border border-gray-200 rounded-xl bg-white overflow-hidden">
                    <div className="flex items-center justify-between gap-3 px-4 py-3 bg-gray-50/70">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-[#c4303c] uppercase tracking-wide">
                            {entry.targetType || 'page'}
                          </span>
                          <span className="text-sm font-semibold text-gray-900 truncate">
                            {entry.targetLabel || entry.targetPath || 'Untitled Entry'}
                          </span>
                          <span className="text-xs font-mono text-gray-500 bg-white px-2 py-0.5 rounded border border-gray-200">
                            {entry.targetPath || '*'}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1 truncate">
                          {entry.title ? `Title: ${entry.title}` : 'Uses default page title'}
                          {tagCount > 0 ? ` · ${tagCount} custom tag${tagCount === 1 ? '' : 's'}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isOpen ? null : entry.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-[#fff5f6] px-3 py-1.5 text-xs font-medium text-[#e63847] hover:bg-red-100"
                        >
                          {isOpen ? (
                            <>
                              <ChevronUp className="w-3.5 h-3.5" /> Collapse
                            </>
                          ) : (
                            <>
                              <Edit3 className="w-3.5 h-3.5" /> Edit
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteEntry(entry.id)}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                          title="Delete entry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {isOpen && renderEntryEditor(entry)}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Visual Image Grid for Image SEO */}
      {activeSubTab === 'images' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-gray-200">
            <p className="text-xs text-gray-600">
              Click any image below to add or edit its SEO Alt Text, Keywords, and Meta Tags for Google Image Search.
            </p>
            <button
              type="button"
              onClick={() =>
                addEntry({
                  label: 'Custom Image',
                  targetType: 'image',
                  targetPath: '/gallery',
                  imageUrl: '',
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#fff5f6] text-[#e63847] border border-red-200 rounded-lg text-xs font-semibold hover:bg-red-100 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Add Custom Image URL
            </button>
          </div>

          {/* Visual Grid of Discovered Site Images */}
          {discoveredImages.length === 0 ? (
            <div className="text-center py-10 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
              <ImageIcon className="w-8 h-8 mx-auto text-gray-400 mb-2" />
              <p className="text-sm font-medium text-gray-600">No images found yet</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {discoveredImages
                .filter(
                  (img) =>
                    !q ||
                    img.label.toLowerCase().includes(q) ||
                    img.targetPath.toLowerCase().includes(q)
                )
                .map((img) => {
                  const matched = entries.find(
                    (e) => e.targetType === 'image' && e.imageUrl === img.imageUrl
                  );
                  const isOpen = matched && expandedId === matched.id;
                  return (
                    <div
                      key={img.imageUrl}
                      className={`rounded-xl border overflow-hidden bg-white transition-shadow ${
                        isOpen ? 'border-[#e63847] ring-2 ring-[#e63847]/20 shadow-md sm:col-span-2 lg:col-span-3' : 'border-gray-200 hover:shadow-sm'
                      }`}
                    >
                      <div className={isOpen ? 'flex flex-col sm:flex-row items-start gap-4 p-4 bg-gray-50/70' : ''}>
                        <div className={isOpen ? 'w-full sm:w-44 h-32 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 shrink-0' : 'w-full h-40 bg-gray-100 border-b border-gray-200 overflow-hidden'}>
                          <img
                            src={img.imageUrl}
                            alt={img.label}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        </div>
                        <div className={isOpen ? 'flex-1 min-w-0 w-full' : 'p-3.5'}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-gray-900 truncate">{img.label}</p>
                              <p className="text-xs font-mono text-gray-500 truncate mt-0.5">{img.targetPath}</p>
                            </div>
                            {matched ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-green-100 text-green-700 shrink-0">
                                Tagged
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-600 shrink-0">
                                Untapped
                              </span>
                            )}
                          </div>
                          {matched?.keywords && (
                            <p className="text-xs text-gray-600 mt-2 truncate">
                              <span className="font-medium">Keywords:</span> {matched.keywords}
                            </p>
                          )}
                          <div className="mt-3 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => openOrCreateImageEntry(img)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-[#fff5f6] text-xs font-semibold text-[#e63847] hover:bg-red-100"
                            >
                              {isOpen ? (
                                <>
                                  <ChevronUp className="w-3.5 h-3.5" /> Close Editor
                                </>
                              ) : matched ? (
                                <>
                                  <Edit3 className="w-3.5 h-3.5" /> Edit Image Meta Tags
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" /> Add Meta Tags
                                </>
                              )}
                            </button>
                            {matched && (
                              <button
                                type="button"
                                onClick={() => deleteEntry(matched.id)}
                                className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                                title="Remove image SEO entry"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                      {isOpen && renderEntryEditor(matched)}
                    </div>
                  );
                })}
            </div>
          )}

          {/* Any custom image entries whose URL is not in discoveredImages */}
          {entries
            .filter(
              (e) =>
                e.targetType === 'image' &&
                !discoveredImages.some((d) => d.imageUrl === e.imageUrl)
            )
            .map((entry) => {
              const isOpen = expandedId === entry.id;
              return (
                <div key={entry.id} className="border border-gray-200 rounded-xl bg-white overflow-hidden">
                  <div className="flex items-center justify-between gap-3 px-4 py-3 bg-gray-50/70">
                    <div className="flex items-center gap-3 min-w-0">
                      {entry.imageUrl && (
                        <img
                          src={entry.imageUrl}
                          alt={entry.targetLabel}
                          className="h-10 w-14 rounded border border-gray-200 object-cover bg-white shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">{entry.targetLabel}</p>
                        <p className="text-xs font-mono text-gray-500 truncate">{entry.targetPath}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : entry.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-[#fff5f6] px-3 py-1.5 text-xs font-medium text-[#e63847] hover:bg-red-100"
                      >
                        {isOpen ? 'Collapse' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteEntry(entry.id)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {isOpen && renderEntryEditor(entry)}
                </div>
              );
            })}
        </div>
      )}

      {/* TAB 3: Documents & PDFs */}
      {activeSubTab === 'documents' && (
        <div className="space-y-3">
          <div className="bg-white p-3.5 rounded-xl border border-gray-200">
            <p className="text-xs text-gray-600">
              Add SEO keywords and meta tags to downloadable PDFs and forms so customers can find them in Google Search.
            </p>
          </div>
          <div className="space-y-2.5">
            {discoveredDocuments
              .filter((doc) => !q || doc.label.toLowerCase().includes(q))
              .map((doc) => {
                const matched = entries.find(
                  (e) => e.targetType === 'document' && e.targetLabel === doc.label
                );
                const isOpen = matched && expandedId === matched.id;
                return (
                  <div key={doc.label} className="border border-gray-200 rounded-xl bg-white overflow-hidden">
                    <div className="flex items-center justify-between gap-3 px-4 py-3 bg-gray-50/70">
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="w-5 h-5 text-[#e63847] shrink-0" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-gray-900 truncate">{doc.label}</p>
                            {matched && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-green-100 text-green-700">
                                Tagged
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-mono text-gray-500 truncate">{doc.targetPath}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openOrCreateDocEntry(doc)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-[#fff5f6] px-3 py-1.5 text-xs font-medium text-[#e63847] hover:bg-red-100"
                        >
                          {isOpen ? 'Collapse' : matched ? 'Edit Meta Tags' : '+ Add Meta Tags'}
                        </button>
                        {matched && (
                          <button
                            type="button"
                            onClick={() => deleteEntry(matched.id)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    {isOpen && renderEntryEditor(matched)}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 4: Global Site Keywords & Meta Tags */}
      {activeSubTab === 'global' && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-5">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <Sparkles className="w-4 h-4 text-[#e63847]" />
            <div>
              <h3 className="font-semibold text-gray-900 text-sm">Global Site SEO (Applied Across Every Page)</h3>
              <p className="text-xs text-gray-500">These keywords and meta tags are merged into every route automatically.</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Global SEO Keywords (comma-separated)
            </label>
            <textarea
              rows={4}
              value={seoData.globalKeywords}
              onChange={(e) => setSeoData((prev) => ({ ...prev, globalKeywords: e.target.value }))}
              placeholder="Ramaiah Capital, NBFC in Bangalore, Loans near me, Ashwath Nagar..."
              className={inputClass}
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-700">
                Global Custom &lt;meta&gt; Tags ({(seoData.globalMetaTags || []).length})
              </label>
              <button
                type="button"
                onClick={() =>
                  setSeoData((prev) => ({
                    ...prev,
                    globalMetaTags: [...(prev.globalMetaTags || []), { name: '', content: '' }],
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#e63847] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add Global Meta Tag
              </button>
            </div>

            {(seoData.globalMetaTags || []).map((tag, idx) => (
              <div key={idx} className="grid sm:grid-cols-[1fr_1.5fr_auto] gap-2 items-center">
                <input
                  type="text"
                  value={tag.name}
                  onChange={(e) => {
                    const next = [...(seoData.globalMetaTags || [])];
                    next[idx] = { ...next[idx], name: e.target.value };
                    setSeoData((prev) => ({ ...prev, globalMetaTags: next }));
                  }}
                  placeholder="meta name (e.g. author, geo.region)"
                  className={inputClass}
                />
                <input
                  type="text"
                  value={tag.content}
                  onChange={(e) => {
                    const next = [...(seoData.globalMetaTags || [])];
                    next[idx] = { ...next[idx], content: e.target.value };
                    setSeoData((prev) => ({ ...prev, globalMetaTags: next }));
                  }}
                  placeholder="meta content"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() =>
                    setSeoData((prev) => ({
                      ...prev,
                      globalMetaTags: (prev.globalMetaTags || []).filter((_, i) => i !== idx),
                    }))
                  }
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg justify-self-start sm:justify-self-auto"
                  title="Remove meta tag"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
