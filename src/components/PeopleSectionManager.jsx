import { useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  Edit3,
  ChevronUp,
  ChevronDown,
  Upload,
  CloudUpload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Users,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { uploadImage } from '../services/storageService';
import { takeSupabaseResults } from '../services/supabaseSync';
import { useAdminConfirm } from './AdminConfirmModal';

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent bg-white';

const isSupabaseUrl = (url = '') =>
  /^https?:\/\//i.test(String(url)) && String(url).includes('supabase');

const initialsOf = (name = '') => {
  const parts = String(name)
    .replace(/^(mr\.|dr\.|ms\.|mrs\.)\s*/i, '')
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'RC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return parts.slice(0, 2).map((w) => w[0]).join('').toUpperCase();
};

export default function PeopleSectionManager({
  title,
  subtitle,
  addLabel,
  emptyLabel,
  defaultRole,
  getInitialItems,
  saveItems,
}) {
  const [items, setItems] = useState(getInitialItems);
  const [expandedIdx, setExpandedIdx] = useState(null);
  const [saving, setSaving] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const { confirm, confirmModal } = useAdminConfirm();

  const showFeedback = (text, type = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 6000);
  };

  const persist = async (nextItems, successText) => {
    setSaving(true);
    try {
      saveItems(nextItems);
      const results = await takeSupabaseResults().catch(() => []);
      if (results.some((r) => r && r.ok === false)) {
        const failed = results.find((r) => r && r.ok === false);
        showFeedback(`Saved locally, but Supabase sync failed: ${failed?.error || 'Unknown error'}`, 'error');
      } else {
        showFeedback(successText);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => persist(items, `${title} saved and synced to Supabase.`);

  const handleAdd = () => {
    const newItem = {
      id: `person-${Date.now()}`,
      name: '',
      role: defaultRole || '',
      image: '',
      paragraphs: [''],
    };
    const next = [...items, newItem];
    setItems(next);
    setExpandedIdx(next.length - 1);
  };

  const updateItem = (idx, patch) => {
    setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const moveItem = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setItems(next);
    if (expandedIdx === idx) setExpandedIdx(target);
    else if (expandedIdx === target) setExpandedIdx(idx);
  };

  const handleDelete = async (idx) => {
    const target = items[idx];
    const ok = await confirm({
      title: `Remove ${target?.name || 'Member'}?`,
      message: 'This member will be removed from the page once saved.',
      confirmLabel: 'Remove',
      tone: 'danger',
    });
    if (!ok) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
    if (expandedIdx === idx) setExpandedIdx(null);
    else if (expandedIdx !== null && expandedIdx > idx) setExpandedIdx(expandedIdx - 1);
  };

  const handleImageUpload = async (idx, file) => {
    if (!file) return;
    setUploadingIdx(idx);
    try {
      const url = await uploadImage(file);
      updateItem(idx, { image: url });
      showFeedback('Photo uploaded to Supabase Storage. Click Save Changes to publish.');
    } catch (err) {
      showFeedback(err?.message || 'Image upload failed.', 'error');
    } finally {
      setUploadingIdx(null);
    }
  };

  const localImagesCount = items.filter(
    (item) => item.image && !isSupabaseUrl(item.image) && !item.image.startsWith('data:')
  ).length;

  const handleMigrateImages = async () => {
    if (localImagesCount === 0) {
      showFeedback('All existing photos are already hosted on Supabase.');
      return;
    }
    const ok = await confirm({
      title: 'Migrate Existing Images to Supabase?',
      message: `Upload ${localImagesCount} local image(s) to Supabase Storage and save the permanent URLs?`,
      confirmLabel: 'Migrate Images',
      tone: 'primary',
    });
    if (!ok) return;

    setMigrating(true);
    let migrated = 0;
    const errors = [];
    const next = [...items];

    for (let i = 0; i < next.length; i += 1) {
      const src = String(next[i]?.image || '').trim();
      if (!src || isSupabaseUrl(src) || src.startsWith('data:')) continue;
      try {
        const res = await fetch(encodeURI(src));
        if (!res.ok) throw new Error(`HTTP ${res.status} for ${src}`);
        const blob = await res.blob();
        const fileName = src.split('/').pop() || `leader-${i + 1}.jpg`;
        const file = new File([blob], fileName, { type: blob.type || 'image/jpeg' });
        const publicUrl = await uploadImage(file);
        next[i] = { ...next[i], image: publicUrl };
        migrated += 1;
      } catch (err) {
        errors.push(`${next[i]?.name || src}: ${err?.message || 'Failed'}`);
      }
    }

    setItems(next);
    setMigrating(false);

    if (migrated > 0) {
      await persist(
        next,
        errors.length
          ? `Migrated ${migrated} image(s) to Supabase (${errors.length} failed: ${errors[0]}).`
          : `Successfully migrated ${migrated} image(s) to Supabase Storage and saved.`
      );
    } else if (errors.length) {
      showFeedback(`Could not migrate images: ${errors[0]}`, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {confirmModal}

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-gray-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-[#e63847]" />
            {title}
          </h2>
          <p className="text-xs text-gray-600 mt-1">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={migrating || localImagesCount === 0}
            onClick={handleMigrateImages}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-lg transition-colors disabled:opacity-50"
            title={localImagesCount === 0 ? 'All photos are already on Supabase' : 'Upload local photos to Supabase Storage'}
          >
            {migrating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudUpload className="w-3.5 h-3.5 text-[#e63847]" />}
            {migrating
              ? 'Migrating...'
              : localImagesCount > 0
              ? `Migrate Images to Supabase (${localImagesCount})`
              : 'Images Synced to Supabase'}
          </button>
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#fff5f6] text-[#e63847] border border-red-200 hover:bg-red-100 text-xs font-semibold rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            {addLabel}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#e63847] hover:bg-[#c4303c] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : 'Save Changes'}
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
          {feedback.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* List */}
      {items.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
          <Users className="w-9 h-9 mx-auto text-gray-400 mb-2" />
          <p className="text-sm font-medium text-gray-600">{emptyLabel}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => {
            const isOpen = expandedIdx === idx;
            const paraList = Array.isArray(item.paragraphs) ? item.paragraphs : [];
            const hostedInSupabase = isSupabaseUrl(item.image);

            return (
              <div key={item.id || idx} className="border border-gray-200 rounded-xl bg-white overflow-hidden">
                {/* Collapsed Summary Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-gray-50/70">
                  <div className="flex items-center gap-3 min-w-0">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name || 'Member'}
                        className="h-12 w-12 rounded-lg object-cover border border-gray-200 bg-white shrink-0"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-lg bg-[#fff5f6] border border-red-200 flex items-center justify-center text-sm font-bold text-[#e63847] shrink-0">
                        {initialsOf(item.name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-gray-900 truncate">
                          {item.name || 'Untitled Member'}
                        </span>
                        {item.image && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              hostedInSupabase
                                ? 'bg-green-100 text-green-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {hostedInSupabase ? 'Supabase Image' : 'Local Image'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-600 truncate mt-0.5">
                        {item.role || 'Role not set'} · {paraList.filter(Boolean).length} paragraph{paraList.filter(Boolean).length === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      className="p-1.5 text-gray-500 hover:bg-gray-200 rounded-lg disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      className="p-1.5 text-gray-500 hover:bg-gray-200 rounded-lg disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedIdx(isOpen ? null : idx)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-[#fff5f6] px-3 py-1.5 text-xs font-semibold text-[#e63847] hover:bg-red-100"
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
                      onClick={() => handleDelete(idx)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                      title="Delete member"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Expanded Edit Form (Only shown after clicking Edit) */}
                {isOpen && (
                  <div className="p-5 border-t border-gray-200 space-y-4 bg-white">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
                        <input
                          type="text"
                          className={inputClass}
                          value={item.name || ''}
                          onChange={(e) => updateItem(idx, { name: e.target.value })}
                          placeholder="e.g. Mr. Vishwanath Bhat"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Role / Designation</label>
                        <input
                          type="text"
                          className={inputClass}
                          value={item.role || ''}
                          onChange={(e) => updateItem(idx, { role: e.target.value })}
                          placeholder={defaultRole || 'Designation'}
                        />
                      </div>
                    </div>

                    {/* Photo Upload & URL */}
                    <div className="p-3.5 rounded-lg bg-gray-50 border border-gray-200 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name || 'Preview'}
                            className="h-24 w-24 rounded-xl object-cover border border-gray-200 bg-white shrink-0"
                          />
                        ) : (
                          <div className="h-24 w-24 rounded-xl bg-white border border-dashed border-gray-300 flex items-center justify-center text-xs text-gray-400 shrink-0">
                            No Photo
                          </div>
                        )}
                        <div className="flex-1 space-y-2 min-w-0">
                          <label className="block text-xs font-semibold text-gray-700">Photo</label>
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer">
                              {uploadingIdx === idx ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Upload className="w-3.5 h-3.5 text-[#e63847]" />
                              )}
                              {uploadingIdx === idx ? 'Uploading...' : 'Upload Photo to Supabase'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                disabled={uploadingIdx === idx}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleImageUpload(idx, file);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            {item.image && (
                              <button
                                type="button"
                                onClick={() => updateItem(idx, { image: '' })}
                                className="px-2.5 py-1.5 text-xs text-red-600 hover:bg-red-50 rounded-lg"
                              >
                                Remove Photo
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            className={inputClass}
                            value={item.image || ''}
                            onChange={(e) => updateItem(idx, { image: e.target.value })}
                            placeholder="https://... (Supabase Storage URL)"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Biography Paragraphs */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-gray-700">
                          Biography Paragraphs ({paraList.length})
                        </label>
                        <button
                          type="button"
                          onClick={() => updateItem(idx, { paragraphs: [...paraList, ''] })}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#e63847] hover:underline"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Paragraph
                        </button>
                      </div>
                      {paraList.map((para, pIdx) => (
                        <div key={pIdx} className="flex items-start gap-2">
                          <textarea
                            rows={3}
                            className={inputClass}
                            value={para}
                            onChange={(e) => {
                              const nextParas = [...paraList];
                              nextParas[pIdx] = e.target.value;
                              updateItem(idx, { paragraphs: nextParas });
                            }}
                            placeholder={`Paragraph ${pIdx + 1}`}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(idx, {
                                paragraphs: paraList.filter((_, i) => i !== pIdx),
                              })
                            }
                            className="p-2 text-red-500 hover:bg-red-50 rounded-lg shrink-0 mt-1"
                            title="Remove paragraph"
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
          })}
        </div>
      )}
    </div>
  );
}
