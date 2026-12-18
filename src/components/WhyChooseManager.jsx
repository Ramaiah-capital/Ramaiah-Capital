import { useEffect, useMemo, useState } from 'react';
import {
  Plus, Edit3, Trash2, Save, X, AlertTriangle, CheckCircle2, AlertCircle, Sparkles,
} from 'lucide-react';
import { getWhyChoose, saveWhyChoose } from '../services/contentService';
import { takeSupabaseResults } from '../services/supabaseSync';
import { resolveLucideIcon, isValidLucideIcon } from '../utils/icon';

const emptyDraft = () => ({ title: '', text: '', icon: 'Star' });

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent bg-white';

export default function WhyChooseManager() {
  const [items, setItems] = useState(getWhyChoose);
  const [editingIndex, setEditingIndex] = useState(null); // null = Add mode, number = Edit mode
  const [draft, setDraft] = useState(emptyDraft);
  const [baseline, setBaseline] = useState(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [unsavedPrompt, setUnsavedPrompt] = useState(null); // { actionLabel, onDiscard, onSaveAndProceed }

  useEffect(() => {
    const refresh = () => setItems(getWhyChoose());
    window.addEventListener('contentUpdated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('contentUpdated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const isDirty = useMemo(
    () =>
      draft.title !== baseline.title ||
      draft.text !== baseline.text ||
      draft.icon !== baseline.icon,
    [draft, baseline]
  );

  const showFeedback = (text, type = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 4500);
  };

  const commitItems = async (nextItems, successMessage) => {
    setSaving(true);
    try {
      saveWhyChoose(nextItems);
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

  const loadAddMode = () => {
    const fresh = emptyDraft();
    setEditingIndex(null);
    setDraft(fresh);
    setBaseline(fresh);
  };

  const loadEditMode = (index) => {
    const target = items[index];
    if (!target) return;
    const next = {
      title: target.title || '',
      text: target.text || '',
      icon: target.icon || 'Star',
    };
    setEditingIndex(index);
    setDraft(next);
    setBaseline(next);
  };

  const handleSaveDraft = async (e) => {
    if (e) e.preventDefault();
    const cleaned = {
      title: draft.title.trim(),
      text: draft.text.trim(),
      icon: draft.icon.trim() || 'Star',
    };
    if (!cleaned.title || !cleaned.text) {
      showFeedback('Please enter both Title and Description.', 'error');
      return false;
    }

    let nextItems;
    if (editingIndex === null) {
      nextItems = [...items, cleaned];
      const ok = await commitItems(nextItems, 'Feature added and saved.');
      if (ok) loadAddMode();
      return ok;
    }

    nextItems = items.map((item, idx) => (idx === editingIndex ? cleaned : item));
    const ok = await commitItems(nextItems, 'Feature updated and saved.');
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
        const ok = await handleSaveDraft();
        if (ok) {
          setUnsavedPrompt(null);
          proceed();
        }
      },
    });
  };

  const handleDelete = async (index) => {
    const nextItems = items.filter((_, idx) => idx !== index);
    const ok = await commitItems(nextItems, 'Feature deleted.');
    if (ok) {
      if (editingIndex === index) {
        loadAddMode();
      } else if (editingIndex !== null && editingIndex > index) {
        setEditingIndex(editingIndex - 1);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Why Choose Us</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Use the main editor below to add a new feature or click Edit on any card to update it.
          </p>
        </div>
        {editingIndex !== null && (
          <button
            type="button"
            onClick={() => guardUnsaved('switch to adding a new feature', loadAddMode)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#fff5f6] text-[#e63847] border border-red-200 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add New Feature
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

      {/* Main Editor (Add / Edit) */}
      <form
        onSubmit={handleSaveDraft}
        className="rounded-xl border border-gray-200 bg-gray-50/70 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#e63847]" />
            <h3 className="font-semibold text-sm text-gray-900">
              {editingIndex === null
                ? 'Main Editor — Add New Feature'
                : `Main Editor — Editing Feature ${editingIndex + 1}${draft.title ? `: ${draft.title}` : ''}`}
            </h3>
          </div>
          {isDirty && (
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-medium">
              Unsaved changes
            </span>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Title *</label>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="e.g. Fast & Transparent Process"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Icon (Lucide name)</label>
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 shrink-0 rounded-lg border border-gray-200 bg-white flex items-center justify-center">
                {(() => {
                  const PreviewIcon = resolveLucideIcon(draft.icon);
                  return <PreviewIcon className="w-4 h-4 text-[#e63847]" />;
                })()}
              </div>
              <input
                type="text"
                value={draft.icon}
                onChange={(e) => setDraft((prev) => ({ ...prev, icon: e.target.value }))}
                placeholder="e.g. Users, Eye, Star, ShieldCheck"
                className={inputClass}
              />
            </div>
            {draft.icon.trim() && !isValidLucideIcon(draft.icon) && (
              <p className="mt-1 text-[11px] text-amber-700">
                Unknown icon name — website will safely fall back to the Star icon.
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Description *</label>
          <textarea
            rows={3}
            value={draft.text}
            onChange={(e) => setDraft((prev) => ({ ...prev, text: e.target.value }))}
            placeholder="Describe this highlight..."
            className={inputClass}
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          {(editingIndex !== null || isDirty) && (
            <button
              type="button"
              onClick={loadAddMode}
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
            <Save className="w-4 h-4" />
            {saving
              ? 'Saving...'
              : editingIndex === null
              ? 'Add & Save Feature'
              : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* Feature List (Collapsed Cards — Click Edit to expand into Main Editor) */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-semibold text-gray-800">
          Saved Features ({items.length})
        </h3>
        {items.length === 0 ? (
          <p className="text-sm text-gray-500 py-6 text-center border border-dashed border-gray-200 rounded-lg">
            No features yet. Use the main editor above to add one.
          </p>
        ) : (
          <div className="space-y-2.5">
            {items.map((item, idx) => {
              const isEditingThis = editingIndex === idx;
              return (
                <div
                  key={`${item.title}-${idx}`}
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
                          {item.title || `Feature ${idx + 1}`}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-600 text-[11px] font-medium">
                          {item.icon || 'Star'}
                        </span>
                        {isEditingThis && (
                          <span className="px-2 py-0.5 rounded bg-[#e63847] text-white text-[11px] font-medium">
                            Currently in Editor
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-gray-600 leading-relaxed line-clamp-2">
                        {item.text}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          if (isEditingThis) return;
                          guardUnsaved(`edit "${item.title || `Feature ${idx + 1}`}"`, () =>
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
                          guardUnsaved(`delete "${item.title || `Feature ${idx + 1}`}"`, () =>
                            handleDelete(idx)
                          )
                        }
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                        title="Delete feature"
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
