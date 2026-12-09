import { useEffect, useMemo, useState } from 'react';
import {
  Plus, Edit3, Trash2, Save, X, AlertTriangle, CheckCircle2, AlertCircle, Sparkles, Loader2,
} from 'lucide-react';
import { takeSupabaseResults } from '../services/supabaseSync';
import { resolveLucideIcon, isValidLucideIcon } from '../utils/icon';
import { useAdminConfirm } from './AdminConfirmModal';

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent bg-white';

/**
 * Reusable Main-Editor + Collapsed-Card list manager with custom Unsaved
 * Changes confirmation modal.
 */
export default function SectionListEditor({
  title,
  subtitle,
  itemLabel = 'Item',
  fields = [],
  getItems,
  saveItems,
  createEmpty = () => ({}),
  getCardTitle = (item, idx) => item?.title || `${itemLabel} ${idx + 1}`,
  getCardBadge = (item) => item?.icon || '',
  getCardSummary = (item) => item?.text || '',
}) {
  const [items, setItems] = useState(getItems);
  const [editingIndex, setEditingIndex] = useState(null);
  const [draft, setDraft] = useState(() => createEmpty(getItems()));
  const [baseline, setBaseline] = useState(() => createEmpty(getItems()));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [unsavedPrompt, setUnsavedPrompt] = useState(null);
  const { confirm, confirmModal } = useAdminConfirm();

  useEffect(() => {
    const refresh = () => setItems(getItems());
    window.addEventListener('contentUpdated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('contentUpdated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [getItems]);

  const isDirty = useMemo(
    () => fields.some((f) => String(draft?.[f.key] ?? '') !== String(baseline?.[f.key] ?? '')),
    [fields, draft, baseline]
  );

  const showFeedback = (text, type = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 4500);
  };

  const commitItems = async (nextItems, successMessage) => {
    setSaving(true);
    try {
      saveItems(nextItems);
      const results = await takeSupabaseResults().catch(() => []);
      const failed = results.some((r) => r && r.ok === false);
      setItems(nextItems);
      if (failed) {
        showFeedback('Saved locally, but Supabase sync failed.', 'error');
        return false;
      }
      showFeedback(successMessage);
      return true;
    } finally {
      setSaving(false);
    }
  };

  const loadAddMode = (currentList = items) => {
    const fresh = createEmpty(currentList);
    setEditingIndex(null);
    setDraft(fresh);
    setBaseline(fresh);
  };

  const loadEditMode = (index) => {
    const target = items[index];
    if (!target) return;
    const next = { ...createEmpty(items), ...target };
    setEditingIndex(index);
    setDraft(next);
    setBaseline(next);
  };

  const handleSaveDraft = async (e, skipConfirm = false) => {
    if (e) e.preventDefault();
    const cleaned = { ...draft };
    for (const f of fields) {
      const val = String(cleaned[f.key] ?? '').trim();
      if (f.required && !val) {
        showFeedback(`Please enter ${f.label}.`, 'error');
        return false;
      }
      cleaned[f.key] = val || (f.defaultValue ?? '');
    }

    if (!skipConfirm) {
      const confirmed = await confirm({
        title: editingIndex === null ? `Add ${itemLabel}?` : `Save ${itemLabel} Changes?`,
        message:
          editingIndex === null
            ? `Add "${cleaned.title || itemLabel}" and publish to the website?`
            : `Save changes to "${cleaned.title || itemLabel}"?`,
        confirmLabel: editingIndex === null ? `Add & Save` : 'Save Changes',
        tone: 'primary',
      });
      if (!confirmed) return false;
    }

    let nextItems;
    if (editingIndex === null) {
      nextItems = [...items, cleaned];
      const ok = await commitItems(nextItems, `${itemLabel} added and saved.`);
      if (ok) loadAddMode(nextItems);
      return ok;
    }

    nextItems = items.map((item, idx) => (idx === editingIndex ? cleaned : item));
    const ok = await commitItems(nextItems, `${itemLabel} updated and saved.`);
    if (ok) {
      setDraft(cleaned);
      setBaseline(cleaned);
    }
    return ok;
  };

  const guardUnsaved = (actionLabel, proceed) => {
    if (!isDirty) {
      proceed();
      return;
    }
    setUnsavedPrompt({
      actionLabel,
      onDiscard: () => {
        setUnsavedPrompt(null);
        proceed();
      },
      onSaveAndProceed: async () => {
        const ok = await handleSaveDraft(null, true);
        if (ok) {
          setUnsavedPrompt(null);
          proceed();
        }
      },
    });
  };

  const handleDelete = async (index) => {
    const targetName = getCardTitle(items[index], index);
    const confirmed = await confirm({
      title: `Delete ${itemLabel}?`,
      message: `Are you sure you want to delete "${targetName}"?`,
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!confirmed) return;

    const nextItems = items.filter((_, idx) => idx !== index);
    const ok = await commitItems(nextItems, `${itemLabel} deleted.`);
    if (ok) {
      if (editingIndex === index) {
        loadAddMode(nextItems);
      } else if (editingIndex !== null && editingIndex > index) {
        setEditingIndex(editingIndex - 1);
      }
    }
  };

  return (
    <div className="space-y-6">
      {confirmModal}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">{title}</h2>
          {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
        {editingIndex !== null && (
          <button
            type="button"
            onClick={() => guardUnsaved(`switch to adding a new ${itemLabel.toLowerCase()}`, () => loadAddMode())}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#fff5f6] text-[#e63847] border border-red-200 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add New {itemLabel}
          </button>
        )}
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

      {/* Main Editor */}
      <form
        onSubmit={handleSaveDraft}
        className="rounded-xl border border-gray-200 bg-gray-50/70 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#e63847]" />
            <h3 className="font-semibold text-sm text-gray-900">
              {editingIndex === null
                ? `Main Editor — Add New ${itemLabel}`
                : `Main Editor — Editing ${getCardTitle(draft, editingIndex)}`}
            </h3>
          </div>
          {isDirty && (
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-medium">
              Unsaved changes
            </span>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {fields.map((f) => {
            const val = String(draft?.[f.key] ?? '');
            const wrapperClass = f.fullWidth || f.type === 'textarea' ? 'sm:col-span-2' : '';

            if (f.type === 'icon') {
              const PreviewIcon = resolveLucideIcon(val, resolveLucideIcon(f.defaultValue || 'Star'));
              return (
                <div key={f.key} className={wrapperClass}>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    {f.label}{f.required ? ' *' : ''}
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="h-9 w-9 shrink-0 rounded-lg border border-gray-200 bg-white flex items-center justify-center">
                      <PreviewIcon className="w-4 h-4 text-[#e63847]" />
                    </div>
                    <input
                      type="text"
                      value={val}
                      onChange={(e) => setDraft((prev) => ({ ...prev, [f.key]: e.target.value }))}
                      placeholder={f.placeholder || 'e.g. Star, Users, Eye'}
                      className={inputClass}
                    />
                  </div>
                  {val.trim() && !isValidLucideIcon(val) && (
                    <p className="mt-1 text-[11px] text-amber-700">
                      Unknown icon name — website will safely fall back to {f.defaultValue || 'Star'}.
                    </p>
                  )}
                </div>
              );
            }

            if (f.type === 'textarea') {
              return (
                <div key={f.key} className={wrapperClass}>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    {f.label}{f.required ? ' *' : ''}
                  </label>
                  <textarea
                    rows={f.rows || 3}
                    value={val}
                    onChange={(e) => setDraft((prev) => ({ ...prev, [f.key]: e.target.value }))}
                    placeholder={f.placeholder || ''}
                    className={inputClass}
                  />
                </div>
              );
            }

            return (
              <div key={f.key} className={wrapperClass}>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  {f.label}{f.required ? ' *' : ''}
                </label>
                <input
                  type="text"
                  value={val}
                  onChange={(e) => setDraft((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  placeholder={f.placeholder || ''}
                  className={inputClass}
                />
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          {(editingIndex !== null || isDirty) && (
            <button
              type="button"
              onClick={() => loadAddMode()}
              className="px-4 py-2 border border-gray-300 text-gray-700 bg-white rounded-lg text-sm hover:bg-gray-100 transition-colors"
            >
              {editingIndex !== null ? 'Cancel Edit' : 'Clear'}
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#e63847] text-white rounded-lg text-sm font-medium hover:bg-[#c4303c] disabled:opacity-60 transition-colors"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving
              ? 'Saving...'
              : editingIndex === null
              ? `Add & Save ${itemLabel}`
              : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* Collapsed List */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-semibold text-gray-800">
          Saved {itemLabel}s ({items.length})
        </h3>
        {items.length === 0 ? (
          <p className="text-sm text-gray-500 py-6 text-center border border-dashed border-gray-200 rounded-lg">
            No {itemLabel.toLowerCase()}s yet. Use the main editor above to add one.
          </p>
        ) : (
          <div className="space-y-2.5">
            {items.map((item, idx) => {
              const isEditingThis = editingIndex === idx;
              const badge = getCardBadge(item, idx);
              const summary = getCardSummary(item, idx);
              return (
                <div
                  key={`${getCardTitle(item, idx)}-${idx}`}
                  className={`rounded-lg border p-4 transition-colors ${
                    isEditingThis
                      ? 'border-[#e63847] bg-[#fff5f6]/60'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-gray-900">
                          {getCardTitle(item, idx)}
                        </span>
                        {badge && (
                          <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-600 text-[11px] font-medium">
                            {badge}
                          </span>
                        )}
                        {isEditingThis && (
                          <span className="px-2 py-0.5 rounded bg-[#e63847] text-white text-[11px] font-medium">
                            Currently in Editor
                          </span>
                        )}
                      </div>
                      {summary && (
                        <p className="mt-1 text-xs text-gray-600 leading-relaxed line-clamp-2">
                          {summary}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          if (isEditingThis) return;
                          guardUnsaved(`edit "${getCardTitle(item, idx)}"`, () =>
                            loadEditMode(idx)
                          );
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                          isEditingThis
                            ? 'bg-red-100 text-[#c4303c] cursor-default'
                            : 'bg-[#fff5f6] text-[#e63847] hover:bg-red-100'
                        }`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        {isEditingThis ? 'Editing' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          guardUnsaved(`delete "${getCardTitle(item, idx)}"`, () =>
                            handleDelete(idx)
                          )
                        }
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                        title={`Delete ${itemLabel.toLowerCase()}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Custom Unsaved Changes Alert Modal */}
      {unsavedPrompt && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full shadow-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between bg-[#fff5f6]">
              <div className="flex items-center gap-2 text-[#c4303c]">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h4 className="font-semibold text-sm">Unsaved Changes Detected</h4>
              </div>
              <button
                type="button"
                onClick={() => setUnsavedPrompt(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-gray-700 leading-relaxed">
                You have unsaved edits in the main editor. If you {unsavedPrompt.actionLabel} now without saving, your current changes will be lost.
              </p>
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUnsavedPrompt(null)}
                  className="px-3.5 py-2 border border-gray-300 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-50"
                >
                  Keep Editing
                </button>
                <button
                  type="button"
                  onClick={unsavedPrompt.onDiscard}
                  className="px-3.5 py-2 border border-red-200 bg-red-50 text-red-700 rounded-lg text-xs font-medium hover:bg-red-100"
                >
                  Discard Changes
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={unsavedPrompt.onSaveAndProceed}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#e63847] text-white rounded-lg text-xs font-medium hover:bg-[#c4303c] disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save &amp; Continue
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
