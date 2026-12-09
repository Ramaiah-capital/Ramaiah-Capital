import { useEffect, useMemo, useState } from 'react';
import {
  Plus, Edit3, Trash2, Save, X, AlertTriangle, CheckCircle2, AlertCircle,
  ChevronDown, ChevronRight, HelpCircle, Loader2,
} from 'lucide-react';
import { getFaq, saveFaq } from '../services/contentService';
import { takeSupabaseResults } from '../services/supabaseSync';
import { useAdminConfirm } from './AdminConfirmModal';

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent bg-white';

export default function FaqManager() {
  const [categories, setCategories] = useState(getFaq);
  const [expandedCatIdx, setExpandedCatIdx] = useState(null);
  const [editingTarget, setEditingTarget] = useState(null); // null = Add mode, { catIdx, itemIdx } = Edit mode
  const [draft, setDraft] = useState(() => ({
    category: getFaq()[0]?.category || 'General',
    q: '',
    a: '',
  }));
  const [baseline, setBaseline] = useState(() => ({
    category: getFaq()[0]?.category || 'General',
    q: '',
    a: '',
  }));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [unsavedPrompt, setUnsavedPrompt] = useState(null);
  const { confirm, confirmModal } = useAdminConfirm();

  useEffect(() => {
    const refresh = () => setCategories(getFaq());
    window.addEventListener('contentUpdated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('contentUpdated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const isDirty = useMemo(
    () =>
      draft.category !== baseline.category ||
      draft.q !== baseline.q ||
      draft.a !== baseline.a,
    [draft, baseline]
  );

  const showFeedback = (text, type = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 4500);
  };

  const commitFaq = async (nextCategories, successText) => {
    setSaving(true);
    try {
      saveFaq(nextCategories);
      const results = await takeSupabaseResults().catch(() => []);
      const failed = results.some((r) => r && r.ok === false);
      setCategories(nextCategories);
      if (failed) {
        showFeedback('Saved locally, but Supabase sync failed.', 'error');
        return false;
      }
      showFeedback(successText);
      return true;
    } finally {
      setSaving(false);
    }
  };

  const loadAddMode = (catName) => {
    const fresh = {
      category: catName || categories[0]?.category || 'General',
      q: '',
      a: '',
    };
    setEditingTarget(null);
    setDraft(fresh);
    setBaseline(fresh);
  };

  const loadEditMode = (catIdx, itemIdx) => {
    const cat = categories[catIdx];
    const item = cat?.items?.[itemIdx];
    if (!cat || !item) return;
    const next = {
      category: cat.category || 'General',
      q: item.q || '',
      a: item.a || '',
    };
    setEditingTarget({ catIdx, itemIdx });
    setExpandedCatIdx(catIdx);
    setDraft(next);
    setBaseline(next);
  };

  const handleSaveDraft = async (e, skipConfirm = false) => {
    if (e) e.preventDefault();
    const category = draft.category.trim();
    const q = draft.q.trim();
    const a = draft.a.trim();
    if (!category || !q || !a) {
      showFeedback('Please enter Category, Question, and Answer.', 'error');
      return false;
    }

    if (!skipConfirm) {
      const ok = await confirm({
        title: editingTarget ? 'Save FAQ Changes?' : 'Add New FAQ?',
        message: editingTarget
          ? `Save changes to "${q}"?`
          : `Add this FAQ under "${category}"?`,
        confirmLabel: editingTarget ? 'Save Changes' : 'Add & Save FAQ',
        tone: 'primary',
      });
      if (!ok) return false;
    }

    let next = categories.map((c) => ({ ...c, items: [...(c.items || [])] }));

    if (editingTarget) {
      const { catIdx, itemIdx } = editingTarget;
      const oldCat = next[catIdx];
      if (oldCat && oldCat.category === category) {
        oldCat.items[itemIdx] = { q, a };
      } else {
        if (oldCat) oldCat.items.splice(itemIdx, 1);
        const targetIdx = next.findIndex((c) => c.category.toLowerCase() === category.toLowerCase());
        if (targetIdx !== -1) {
          next[targetIdx].items.push({ q, a });
        } else {
          next.push({ category, items: [{ q, a }] });
        }
      }
      const saved = await commitFaq(next, 'FAQ updated and saved.');
      if (saved) {
        const cleaned = { category, q, a };
        setDraft(cleaned);
        setBaseline(cleaned);
      }
      return saved;
    }

    const targetIdx = next.findIndex((c) => c.category.toLowerCase() === category.toLowerCase());
    if (targetIdx !== -1) {
      next[targetIdx].items.push({ q, a });
    } else {
      next.push({ category, items: [{ q, a }] });
    }

    const saved = await commitFaq(next, 'FAQ added and saved.');
    if (saved) loadAddMode(category);
    return saved;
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

  const handleDeleteQuestion = async (catIdx, itemIdx) => {
    const item = categories[catIdx]?.items?.[itemIdx];
    const ok = await confirm({
      title: 'Delete FAQ Question?',
      message: `Delete "${item?.q || 'this question'}"?`,
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;

    const next = categories.map((c, idx) =>
      idx === catIdx
        ? { ...c, items: (c.items || []).filter((_, qi) => qi !== itemIdx) }
        : c
    );
    const saved = await commitFaq(next, 'FAQ question deleted.');
    if (saved && editingTarget?.catIdx === catIdx && editingTarget?.itemIdx === itemIdx) {
      loadAddMode();
    }
  };

  const handleDeleteCategory = async (catIdx) => {
    const cat = categories[catIdx];
    const ok = await confirm({
      title: 'Delete FAQ Category?',
      message: `Delete the entire "${cat?.category}" category and its ${(cat?.items || []).length} question(s)?`,
      confirmLabel: 'Delete Category',
      tone: 'danger',
    });
    if (!ok) return;

    const next = categories.filter((_, idx) => idx !== catIdx);
    const saved = await commitFaq(next, 'FAQ category deleted.');
    if (saved) {
      if (expandedCatIdx === catIdx) setExpandedCatIdx(null);
      if (editingTarget?.catIdx === catIdx) loadAddMode(next[0]?.category);
    }
  };

  const categoryNames = useMemo(
    () => Array.from(new Set(categories.map((c) => c.category).filter(Boolean))),
    [categories]
  );

  return (
    <div className="space-y-6">
      {confirmModal}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">FAQ</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Use the main editor below to add a question or click Edit on any FAQ inside a category.
          </p>
        </div>
        {editingTarget && (
          <button
            type="button"
            onClick={() => guardUnsaved('switch to adding a new FAQ', () => loadAddMode())}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#fff5f6] text-[#e63847] border border-red-200 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add New FAQ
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
        onSubmit={(e) => handleSaveDraft(e, false)}
        className="rounded-xl border border-gray-200 bg-gray-50/70 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#e63847]" />
            <h3 className="font-semibold text-sm text-gray-900">
              {editingTarget ? 'Main Editor — Editing FAQ' : 'Main Editor — Add New FAQ'}
            </h3>
          </div>
          {isDirty && (
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-medium">
              Unsaved changes
            </span>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Category *
          </label>
          <input
            type="text"
            list="faq-category-options"
            value={draft.category}
            onChange={(e) => setDraft((prev) => ({ ...prev, category: e.target.value }))}
            placeholder="Type a new category or choose existing..."
            className={inputClass}
          />
          <datalist id="faq-category-options">
            {categoryNames.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Question *</label>
          <input
            type="text"
            value={draft.q}
            onChange={(e) => setDraft((prev) => ({ ...prev, q: e.target.value }))}
            placeholder="Enter frequently asked question..."
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Answer *</label>
          <textarea
            rows={3}
            value={draft.a}
            onChange={(e) => setDraft((prev) => ({ ...prev, a: e.target.value }))}
            placeholder="Enter the answer..."
            className={inputClass}
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          {(editingTarget || isDirty) && (
            <button
              type="button"
              onClick={() => loadAddMode()}
              className="px-4 py-2 border border-gray-300 text-gray-700 bg-white rounded-lg text-sm hover:bg-gray-100 transition-colors"
            >
              {editingTarget ? 'Cancel Edit' : 'Clear'}
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#e63847] text-white rounded-lg text-sm font-medium hover:bg-[#c4303c] disabled:opacity-60 transition-colors"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : editingTarget ? 'Save Changes' : 'Add & Save FAQ'}
          </button>
        </div>
      </form>

      {/* Collapsed Categories & Questions */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-semibold text-gray-800">
          FAQ Categories ({categories.length})
        </h3>
        {categories.length === 0 ? (
          <p className="text-sm text-gray-500 py-6 text-center border border-dashed border-gray-200 rounded-lg">
            No FAQ categories yet. Use the main editor above to add one.
          </p>
        ) : (
          <div className="space-y-2.5">
            {categories.map((cat, ci) => {
              const isOpen = expandedCatIdx === ci;
              const qList = cat.items || [];
              return (
                <div key={`${cat.category}-${ci}`} className="rounded-lg border border-gray-200 bg-white overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 bg-gray-50">
                    <button
                      type="button"
                      onClick={() => setExpandedCatIdx(isOpen ? null : ci)}
                      className="flex items-center gap-2 text-left min-w-0 flex-1"
                    >
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-gray-500 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-gray-500 shrink-0" />
                      )}
                      <span className="font-semibold text-sm text-gray-900 truncate">{cat.category}</span>
                      <span className="px-2 py-0.5 rounded-full bg-gray-200/80 text-gray-700 text-[11px] font-medium shrink-0">
                        {qList.length} Q&amp;A
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => guardUnsaved(`delete category "${cat.category}"`, () => handleDeleteCategory(ci))}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors shrink-0"
                      title="Delete category"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {isOpen && (
                    <div className="p-3 space-y-2 border-t border-gray-200">
                      {qList.length === 0 ? (
                        <p className="text-xs text-gray-500 py-2 text-center">No questions in this category.</p>
                      ) : (
                        qList.map((item, qi) => {
                          const isEditingThis =
                            editingTarget?.catIdx === ci && editingTarget?.itemIdx === qi;
                          return (
                            <div
                              key={qi}
                              className={`rounded-lg border p-3 flex items-start justify-between gap-3 ${
                                isEditingThis
                                  ? 'border-[#e63847] bg-[#fff5f6]/60'
                                  : 'border-gray-200 bg-white'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-gray-900">{item.q || 'Untitled Question'}</p>
                                <p className="mt-1 text-xs text-gray-600 line-clamp-2">{item.a}</p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isEditingThis) return;
                                    guardUnsaved(`edit "${item.q || 'this FAQ'}"`, () =>
                                      loadEditMode(ci, qi)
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
                                    guardUnsaved(`delete "${item.q || 'this FAQ'}"`, () =>
                                      handleDeleteQuestion(ci, qi)
                                    )
                                  }
                                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                                  title="Delete question"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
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
                You have unsaved edits in the main FAQ editor. If you {unsavedPrompt.actionLabel} now without saving, your current changes will be lost.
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
