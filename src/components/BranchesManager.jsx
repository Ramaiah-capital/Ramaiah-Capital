import { useEffect, useState } from 'react';
import {
  MapPin, Plus, Edit3, Trash2, Upload, X,
  Image as ImageIcon, Building2, Loader2,
} from 'lucide-react';
import { getBranches, saveBranches } from '../services/contentService';
import { uploadImage } from '../services/storageService';
import { takeSupabaseResults } from '../services/supabaseSync';
import { useAdminConfirm } from './AdminConfirmModal';

const emptyForm = () => ({ name: '', address: '', jioTag: '', image: '' });

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent';

export default function BranchesManager() {
  const [branches, setBranches] = useState(getBranches);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const { confirm, confirmModal } = useAdminConfirm();

  useEffect(() => {
    const refresh = () => setBranches(getBranches());
    window.addEventListener('contentUpdated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('contentUpdated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const showMessage = (text, isError = false) => {
    setMessage({ text, isError });
    setTimeout(() => setMessage(null), 4000);
  };

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const commit = async (next) => {
    setSaving(true);
    try {
      const result = saveBranches(next);
      const dbResults = await takeSupabaseResults().catch(() => []);
      const dbFailed = dbResults.some((r) => r && r.ok === false);
      if ((result && result.ok === false) || dbFailed) {
        showMessage('Could not save branches. Check your Supabase connection.', true);
        return false;
      }
      setBranches(next);
      return true;
    } finally {
      setSaving(false);
    }
  };

  const handleImage = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImageBusy(true);
    try {
      const url = await uploadImage(file);
      setField('image', url);
      showMessage('Image added');
    } catch (error) {
      showMessage(error?.message || 'Could not add that image.', true);
    } finally {
      setImageBusy(false);
      event.target.value = '';
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const name = form.name.trim();
    const address = form.address.trim();
    const jioTag = form.jioTag.trim();

    if (!name || !address || !jioTag) {
      showMessage('Branch name, address and Jio tag are required.', true);
      return;
    }

    const existing = branches.find((b) => b.id === editingId);
    const branch = {
      ...form,
      id: editingId || `branch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      address,
      jioTag,
      createdAt: existing?.createdAt || new Date().toISOString(),
    };

    const confirmed = await confirm({
      title: editingId ? 'Save Branch Changes?' : 'Add New Branch?',
      message: editingId
        ? `Save updates to "${name}"?`
        : `Add "${name}" to the Branches list?`,
      confirmLabel: editingId ? 'Save Branch' : 'Add Branch',
      tone: 'primary',
    });
    if (!confirmed) return;

    const next = editingId
      ? branches.map((b) => (b.id === editingId ? branch : b))
      : [...branches, branch];

    if (await commit(next)) {
      setForm(emptyForm());
      setEditingId(null);
      showMessage(editingId ? 'Branch updated' : 'Branch added');
    }
  };

  const handleEdit = (branch) => {
    setForm({ name: branch.name, address: branch.address, jioTag: branch.jioTag, image: branch.image || '' });
    setEditingId(branch.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (branch) => {
    const confirmed = await confirm({
      title: 'Delete Branch?',
      message: `Are you sure you want to delete the branch "${branch.name}"?`,
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!confirmed) return;
    if (await commit(branches.filter((b) => b.id !== branch.id))) {
      if (editingId === branch.id) {
        setForm(emptyForm());
        setEditingId(null);
      }
      showMessage('Branch deleted');
    }
  };

  return (
    <div className="space-y-6">
      {confirmModal}
      <div>
        <h2 className="text-xl font-bold text-gray-900">Branches</h2>
        <p className="mt-1 text-sm text-gray-500">
          Add branches with their name, address and Jio tag. The image is optional. Changes are saved automatically.
        </p>
      </div>

      {message && (
        <div className={`rounded-lg border px-4 py-2 text-sm ${
          message.isError
            ? 'bg-red-50 border-red-200 text-red-700'
            : 'bg-green-50 border-green-200 text-green-700'
        }`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-gray-200 bg-white p-5">
        <h3 className="text-base font-semibold text-gray-800">
          {editingId ? 'Edit Branch' : 'Add New Branch'}
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Branch Name <span className="text-red-500">*</span>
            </label>
            <input
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
              placeholder="e.g. Bengaluru - RMV Extension"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Jio Tag <span className="text-red-500">*</span>
            </label>
            <input
              value={form.jioTag}
              onChange={(e) => setField('jioTag', e.target.value)}
              placeholder="e.g. Jio Partner Point"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Address <span className="text-red-500">*</span>
          </label>
          <textarea
            rows={3}
            value={form.address}
            onChange={(e) => setField('address', e.target.value)}
            placeholder="Full branch address"
            className={inputClass}
          />
        </div>

        <div className="border-t border-gray-200 pt-4">
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <ImageIcon className="w-4 h-4 text-gray-400" /> Branch Image (optional)
          </label>
          {form.image && (
            <div className="relative mb-3 w-full max-w-xs">
              <img src={form.image} alt="Branch preview" className="w-full rounded-lg border border-gray-200 object-cover" />
              <button
                type="button"
                onClick={() => setField('image', '')}
                aria-label="Remove image"
                className="absolute top-2 right-2 rounded-full bg-white/90 p-1 text-red-500 shadow"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          <label className={`inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium ${
            imageBusy ? 'text-gray-400 cursor-wait' : 'text-gray-700 cursor-pointer hover:bg-gray-50'
          }`}>
            <Upload className="w-4 h-4" /> {imageBusy ? 'Optimizing image…' : 'Upload Image'}
            <input type="file" accept="image/*" className="hidden" onChange={handleImage} disabled={imageBusy} />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#e63847] text-white text-sm font-semibold hover:bg-[#c4303c] disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            {saving ? 'Saving...' : editingId ? 'Update Branch' : 'Add Branch'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => { setForm(emptyForm()); setEditingId(null); }}
              className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div>
        <h3 className="text-base font-semibold text-gray-800 mb-3">
          All Branches <span className="text-sm font-normal text-gray-400">({branches.length})</span>
        </h3>
        {branches.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-8 text-center text-sm text-gray-500">
            No branches added yet. Use the form above to add your first branch.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {branches.map((branch) => (
              <div key={branch.id} className="rounded-lg border border-gray-200 bg-white p-4 space-y-3">
                <div className="flex items-start gap-3">
                  {branch.image ? (
                    <img src={branch.image} alt={branch.name} className="h-16 w-16 shrink-0 rounded-lg object-cover border border-gray-200" />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-400">
                      <Building2 className="w-6 h-6" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-semibold text-sm text-gray-900 truncate">{branch.name}</h4>
                      <div className="flex shrink-0 gap-1">
                        <button
                          onClick={() => handleEdit(branch)}
                          title="Edit branch"
                          className="p-1.5 rounded-md text-gray-500 hover:bg-[#fff5f6] hover:text-[#e63847]"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(branch)}
                          title="Delete branch"
                          className="p-1.5 rounded-md text-red-500 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#fff5f6] px-2 py-0.5 text-[11px] font-semibold text-[#e63847]">
                      <MapPin className="w-3 h-3" /> {branch.jioTag}
                    </span>
                  </div>
                </div>
                <p className="text-sm leading-6 text-gray-600 whitespace-pre-line">{branch.address}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
