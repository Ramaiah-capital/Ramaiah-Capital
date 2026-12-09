import { useEffect, useRef, useState } from 'react';
import {
  GripVertical, Plus, Edit3, Trash2, ExternalLink, Eye, EyeOff,
  X, Save, Upload, AlignLeft, FileText, Loader2
} from 'lucide-react';
import { createNavSection, emptySectionContent, saveNavbar } from '../services/contentService';
import { deletePdf, getPdfUrl, savePdfBlob } from '../services/pdfStorage';
import { uploadImage } from '../services/storageService';
import { takeSupabaseResults } from '../services/supabaseSync';
import { useAdminConfirm } from './AdminConfirmModal';

const slugify = (value) => String(value).toLowerCase().trim()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'new-section';

const uniqueSectionPath = (base, items, excludeId) => {
  let slug = base;
  let counter = 1;
  while (items.some(i => i.id !== excludeId &&
    (i.to === `/section/${slug}` || i.slug === slug))) {
    slug = `${base}-${counter++}`;
  }
  return { to: `/section/${slug}`, slug };
};

const MAX_PDF_BYTES = 5 * 1024 * 1024;

const validatePdf = (file) => {
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name || '')) {
    throw new Error('Please choose a PDF file.');
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new Error('PDF is too large. Please use a file under 5 MB.');
  }
};

const reorder = (list, from, to) => {
  if (!Array.isArray(list) || from === to || from < 0 || to < 0 || to >= list.length) return list;
  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
};

export default function NavbarSectionManager({ navbarData, onChange, onSave }) {
  const items = Array.isArray(navbarData.items) ? navbarData.items : [];
  const parentLabel = (item) => {
    if (!item.parent) return '';
    const parent = items.find(i => i.id === item.parent || i.to === item.parent);
    return parent?.label || item.parent;
  };
  const [dragIndex, setDragIndex] = useState(null);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  const [imageBusy, setImageBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [savingNavbar, setSavingNavbar] = useState(false);
  const [savingSection, setSavingSection] = useState(false);
  const [draggedBlock, setDraggedBlock] = useState(null);
  const [draggedList, setDraggedList] = useState(null);
  const [deletedPdfIds, setDeletedPdfIds] = useState([]);
  const isFirstRender = useRef(true);
  const { confirm, confirmModal } = useAdminConfirm();

  const showMessage = (text) => {
    setMessage(text);
    setTimeout(() => setMessage(''), 4000);
  };

  const closeEditor = () => {
    setEditing(null);
    setDeletedPdfIds([]);
  };

  // Persist every navbar change immediately: adding, editing, deleting,
  // reordering, hiding, or changing the top bar text. Previously changes only
  // lived in React state until a separate button was pressed, so sections
  // vanished on refresh and their pages reported "Section not found".
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const result = saveNavbar(navbarData);
    if (result && result.ok === false) {
      showMessage('Could not save the section. Check your Supabase connection.');
    }
  }, [navbarData]);

  // onChange is React's setState for the whole navbar object, so functional
  // updates here always work on the latest value.
  const updateItems = (updater) => {
    onChange(prev => ({
      ...prev,
      items: typeof updater === 'function'
        ? updater(Array.isArray(prev.items) ? prev.items : [])
        : updater,
    }));
  };

  const handleAdd = () => {
    const item = createNavSection('New Section');
    const path = uniqueSectionPath('new-section', items, item.id);
    const newItem = { ...item, ...path };
    updateItems(current => [...current, newItem]);
    setDeletedPdfIds([]);
    setEditing({ ...newItem, content: { ...emptySectionContent() } });
  };

  const handleDelete = async (item) => {
    const confirmed = await confirm({
      title: 'Delete Navbar Section?',
      message: `Delete "${item.label}" from the navbar? Its page content will be removed too.`,
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!confirmed) return;
    updateItems(current => current.filter(i => i.id !== item.id));
    if (editing && editing.id === item.id) closeEditor();
    showMessage('Section deleted');
  };

  const handleToggle = (id) => {
    updateItems(current => current.map(i =>
      i.id === id ? { ...i, visible: i.visible === false } : i
    ));
  };

  const handleDragStart = (e, index) => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === index) return;
    updateItems(current => {
      if (dragIndex >= current.length || index >= current.length) return current;
      const next = [...current];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(index, 0, moved);
      return next;
    });
    setDragIndex(index);
  };

  const handleDragEnd = () => setDragIndex(null);

  const openPage = (item) => {
    const url = `${window.location.origin}${window.location.pathname}#${item.to}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleSaveSection = async () => {
    if (!editing) return;
    const label = (editing.label || '').trim();
    if (!label) {
      showMessage('Please enter a section name');
      return;
    }
    setSavingSection(true);
    try {
      const draft = { ...editing, label };
      updateItems(current => {
        let final = draft;
        if (!draft.dropdown && String(draft.to || '').startsWith('/section/')) {
          const path = uniqueSectionPath(slugify(label), current, draft.id);
          final = { ...draft, ...path };
        }
        return current.map(i => (i.id === draft.id ? final : i));
      });
      deletedPdfIds.forEach(id => deletePdf(id).catch(() => {}));
      await takeSupabaseResults().catch(() => []);
      closeEditor();
      showMessage('Section saved');
    } finally {
      setSavingSection(false);
    }
  };

  // ── editor draft helpers ─────────────────────────────────────────────────
  const setContent = (patch) => setEditing(d => ({
    ...d, content: { ...emptySectionContent(), ...(d.content || {}), ...patch },
  }));

  const setList = (key, index, value) => setEditing(d => {
    const list = [...((d.content || {})[key] || [])];
    list[index] = value;
    return { ...d, content: { ...emptySectionContent(), ...(d.content || {}), [key]: list } };
  });

  const addToList = (key) => setEditing(d => {
    const entry = key === 'documents'
      ? { id: crypto.randomUUID?.() || String(Date.now()), name: '', dataUrl: '', fileName: '' }
      : '';
    return {
      ...d,
      content: {
        ...emptySectionContent(),
        ...(d.content || {}),
        [key]: [...((d.content || {})[key] || []), entry],
      },
    };
  });

  const removeFromList = (key, index) => setEditing(d => ({
    ...d,
    content: {
      ...emptySectionContent(),
      ...(d.content || {}),
      [key]: ((d.content || {})[key] || []).filter((_, i) => i !== index),
    },
  }));

  const moveBlock = (from, to) => setEditing(d => {
    const content = d.content || {};
    const order = reorder(
      content.order?.length ? content.order : emptySectionContent().order,
      from,
      to
    );
    return { ...d, content: { ...emptySectionContent(), ...content, order } };
  });

  const moveListItem = (key, from, to) => setEditing(d => {
    const content = d.content || {};
    const list = reorder(content[key] || [], from, to);
    return { ...d, content: { ...emptySectionContent(), ...content, [key]: list } };
  });

  const handleEditorImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageBusy(true);
    try {
      // Images are resized, then uploaded to Supabase Storage. Only the public
      // URL is saved in the navbar content.
      const url = await uploadImage(file);
      setContent({ image: url });
      showMessage('Image added');
    } catch (error) {
      showMessage(error?.message || 'Could not add that image.');
    } finally {
      setImageBusy(false);
      e.target.value = '';
    }
  };

  const handleEditorPdf = async (e, index) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfBusy(true);
    try {
      validatePdf(file);
      const currentDocs = editing?.content?.documents || [];
      const previous = currentDocs[index] || {};
      // PDFs are uploaded to Supabase Storage; only the storage path is kept
      // with the section content.
      const pdfId = await savePdfBlob(file, previous.pdfId || null, previous.name || file.name);
      setEditing(d => {
        const content = { ...emptySectionContent(), ...(d.content || {}) };
        const docs = [...(content.documents || [])];
        const old = docs[index] || {};
        docs[index] = {
          id: old.id || crypto.randomUUID?.() || String(Date.now()),
          name: old.name || (file.name || '').replace(/\.pdf$/i, ''),
          fileName: file.name,
          size: file.size,
          pdfId,
          dataUrl: '',
        };
        return { ...d, content: { ...content, documents: docs } };
      });
      showMessage('PDF added');
    } catch (error) {
      showMessage(error?.message || 'Could not add that PDF.');
    } finally {
      setPdfBusy(false);
      e.target.value = '';
    }
  };

  const openPdf = async (doc) => {
    try {
      const url = doc?.pdfId ? await getPdfUrl(doc.pdfId) : doc?.dataUrl;
      if (!url) {
        showMessage('Upload a PDF for this document first.');
        return;
      }
      const popup = window.open(url, '_blank', 'noopener,noreferrer');
      if (doc?.pdfId && popup) {
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
      if (!popup) showMessage('Allow pop-ups to open this PDF.');
    } catch (error) {
      showMessage('Could not open that PDF.');
    }
  };

  const handleRemoveDocument = (index) => {
    const doc = (editing?.content?.documents || [])[index];
    // Wait until Save Section before deleting, so Cancel can safely restore it.
    if (doc?.pdfId) setDeletedPdfIds(prev => [...prev, doc.pdfId]);
    removeFromList('documents', index);
  };

  const editorContent = editing?.content || emptySectionContent();
  const contentOrder = Array.isArray(editorContent.order) && editorContent.order.length
    ? editorContent.order
    : emptySectionContent().order;

  const listDragProps = (key, index) => ({
    draggable: true,
    onDragStart: (e) => {
      e.stopPropagation();
      setDraggedList({ key, index });
      e.dataTransfer.effectAllowed = 'move';
    },
    onDragOver: (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!draggedList || draggedList.key !== key || draggedList.index === index) return;
      moveListItem(key, draggedList.index, index);
      setDraggedList({ key, index });
    },
    onDragEnd: (e) => {
      e.stopPropagation();
      setDraggedList(null);
    },
  });

  const blockTitles = {
    heading: 'Heading',
    subheading: 'Sub-heading',
    paragraphs: 'Paragraphs',
    bullets: 'Bullet Points',
    documents: 'Documents / PDFs',
    image: 'Image',
  };

  const renderBlock = (type, index) => {
    const block = (children) => (
      <div
        key={type}
        draggable
        onDragStart={(e) => {
          setDraggedBlock(index);
          e.dataTransfer.effectAllowed = 'move';
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (draggedBlock === null || draggedBlock === index) return;
          moveBlock(draggedBlock, index);
          setDraggedBlock(index);
        }}
        onDragEnd={() => setDraggedBlock(null)}
        className={`rounded-lg border p-3 ${
          draggedBlock === index
            ? 'border-[#e63847] bg-[#fff5f6]'
            : 'border-gray-200 bg-gray-50/60'
        }`}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
            <GripVertical className="h-4 w-4 cursor-grab text-gray-400" />
            {blockTitles[type] || type}
          </div>
          <span className="text-[10px] text-gray-400">drag to reorder</span>
        </div>
        {children}
      </div>
    );

    if (type === 'heading') {
      return block(
        <Field label="Heading text" value={editorContent.heading}
          onChange={e => setContent({ heading: e.target.value })}
          placeholder="Main heading for this page" />
      );
    }

    if (type === 'subheading') {
      return block(
        <Field label="Sub-heading text" value={editorContent.subheading}
          onChange={e => setContent({ subheading: e.target.value })}
          placeholder="Short line below the heading" />
      );
    }

    if (type === 'paragraphs') {
      return block(
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs text-gray-500">Drag paragraphs to change their order.</span>
            <button onClick={() => addToList('paragraphs')}
              className="text-xs font-semibold text-[#e63847] hover:text-[#c4303c]">+ Add paragraph</button>
          </div>
          <div className="space-y-2">
            {(editorContent.paragraphs || []).map((p, i) => (
              <div key={i} {...listDragProps('paragraphs', i)}
                className={`flex gap-2 rounded-md border p-1.5 ${
                  draggedList?.key === 'paragraphs' && draggedList.index === i
                    ? 'border-[#e63847] bg-white'
                    : 'border-transparent bg-white'
                }`}>
                <GripVertical className="mt-2 h-4 w-4 cursor-grab text-gray-400 shrink-0" />
                <textarea rows={3} value={p} onChange={e => setList('paragraphs', i, e.target.value)}
                  placeholder="Write a paragraph..."
                  className="flex-1 px-2 py-1.5 border border-gray-300 rounded-lg text-sm" />
                <button onClick={() => removeFromList('paragraphs', i)} aria-label="Remove paragraph"
                  className="p-2 h-fit text-red-500 hover:bg-red-50 rounded-md">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {(editorContent.paragraphs || []).length === 0 && (
              <p className="text-xs text-gray-400">No paragraphs yet.</p>
            )}
          </div>
        </div>
      );
    }

    if (type === 'bullets') {
      return block(
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs text-gray-500">Drag bullet points to change their order.</span>
            <button onClick={() => addToList('bullets')}
              className="text-xs font-semibold text-[#e63847] hover:text-[#c4303c]">+ Add bullet point</button>
          </div>
          <div className="space-y-2">
            {(editorContent.bullets || []).map((b, i) => (
              <div key={i} {...listDragProps('bullets', i)}
                className={`flex gap-2 rounded-md border p-1.5 ${
                  draggedList?.key === 'bullets' && draggedList.index === i
                    ? 'border-[#e63847] bg-white'
                    : 'border-transparent bg-white'
                }`}>
                <GripVertical className="mt-2 h-4 w-4 cursor-grab text-gray-400 shrink-0" />
                <input value={b} onChange={e => setList('bullets', i, e.target.value)}
                  placeholder="Bullet point..."
                  className="flex-1 px-2 py-1.5 border border-gray-300 rounded-lg text-sm" />
                <button onClick={() => removeFromList('bullets', i)} aria-label="Remove bullet point"
                  className="p-2 text-red-500 hover:bg-red-50 rounded-md">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {(editorContent.bullets || []).length === 0 && (
              <p className="text-xs text-gray-400">No bullet points yet.</p>
            )}
          </div>
        </div>
      );
    }

    if (type === 'documents') {
      return block(
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-gray-500">
              Name on the left, PDF button on the right. Drag to reorder. Max 5 MB each.
            </span>
            <button onClick={() => addToList('documents')}
              className="text-xs font-semibold text-[#e63847] hover:text-[#c4303c]">+ Add document</button>
          </div>
          <div className="space-y-2">
            {(editorContent.documents || []).map((doc, i) => (
              <div key={doc.id || i} {...listDragProps('documents', i)}
                className={`flex flex-wrap items-center gap-2 rounded-md border p-2 ${
                  draggedList?.key === 'documents' && draggedList.index === i
                    ? 'border-[#e63847] bg-white'
                    : 'border-gray-200 bg-white'
                }`}>
                <GripVertical className="h-4 w-4 cursor-grab text-gray-400 shrink-0" />
                <input
                  value={doc.name || ''}
                  onChange={e => setList('documents', i, { ...doc, name: e.target.value })}
                  placeholder="Document name"
                  className="min-w-[140px] flex-1 px-2 py-1.5 border border-gray-300 rounded-lg text-sm"
                />
                <label className={`inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-medium ${
                  pdfBusy ? 'text-gray-400 cursor-wait' : 'text-gray-700 cursor-pointer hover:bg-gray-50'
                }`}>
                  <Upload className="h-3.5 w-3.5" />
                  {pdfBusy ? 'Saving…' : doc.pdfId || doc.dataUrl ? 'Replace PDF' : 'Upload PDF'}
                  <input type="file" accept="application/pdf,.pdf" className="hidden"
                    onChange={e => handleEditorPdf(e, i)} disabled={pdfBusy} />
                </label>
                <button onClick={() => openPdf(doc)} title="Open PDF"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 bg-[#fff5f6] text-xs font-semibold text-[#e63847] hover:bg-red-100">
                  <FileText className="h-3.5 w-3.5" /> PDF
                  <ExternalLink className="h-3 w-3" />
                </button>
                <button onClick={() => handleRemoveDocument(i)} aria-label="Remove document"
                  className="p-1.5 text-red-500 hover:bg-red-50 rounded-md">
                  <Trash2 className="h-4 w-4" />
                </button>
                {doc.fileName && (
                  <p className="w-full pl-6 text-[11px] text-gray-400">
                    {doc.fileName}
                    {doc.size ? ` • ${(doc.size / 1024 / 1024).toFixed(1)} MB` : ''}
                  </p>
                )}
              </div>
            ))}
            {(editorContent.documents || []).length === 0 && (
              <p className="text-xs text-gray-400">No documents yet. Add one to upload a PDF.</p>
            )}
          </div>
        </div>
      );
    }

    if (type === 'image') {
      return block(
        <div>
          {editorContent.image && (
            <div className="relative mb-3 w-full max-w-xs">
              <img src={editorContent.image} alt="Section preview" className="w-full rounded-lg border border-gray-200 object-cover" />
              <button onClick={() => setContent({ image: '' })} aria-label="Remove image"
                className="absolute top-2 right-2 rounded-full bg-white/90 p-1 text-red-500 shadow">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          <label className={`inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 ${
            imageBusy ? 'text-gray-400 cursor-wait' : 'text-gray-700 cursor-pointer'
          }`}>
            <Upload className="w-4 h-4" /> {imageBusy ? 'Optimizing image…' : 'Upload Image'}
            <input type="file" accept="image/*" className="hidden" onChange={handleEditorImage} disabled={imageBusy} />
          </label>
          <div className="mt-3">
            <Field label="Image Caption" value={editorContent.imageCaption}
              onChange={e => setContent({ imageCaption: e.target.value })} placeholder="Optional caption" />
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="space-y-6">
      {confirmModal}
      {/* ── Navbar settings ── */}
      <div>
        <SectionHeading>Navbar Settings</SectionHeading>
        <div className="grid gap-4">
          <Field label="Top Bar Text" value={navbarData.topBarText}
            onChange={e => onChange(prev => ({ ...prev, topBarText: e.target.value }))} />
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Contact Button Text" value={navbarData.applyBtnText}
              onChange={e => onChange(prev => ({ ...prev, applyBtnText: e.target.value }))} />
            <Field label="Contact Button Link" value={navbarData.applyBtnLink}
              onChange={e => onChange(prev => ({ ...prev, applyBtnLink: e.target.value }))} />
          </div>
        </div>
      </div>

      {/* ── Sections manager ── */}
      <div className="border-t border-gray-200 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <SectionHeading>Navbar Sections</SectionHeading>
            <p className="text-sm text-gray-500 mt-1">
              Changes save automatically. Drag to reorder — new sections appear just before the footer.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                setSavingNavbar(true);
                try {
                  await onSave();
                  showMessage('Navbar saved');
                } finally {
                  setSavingNavbar(false);
                }
              }}
              disabled={savingNavbar}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#e63847] text-white rounded-lg text-sm font-semibold hover:bg-[#c4303c] disabled:opacity-60"
            >
              {savingNavbar ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {savingNavbar ? 'Saving...' : 'Save Navbar'}
            </button>
            <button
              onClick={handleAdd}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#fff5f6] text-[#e63847] border border-red-200 rounded-lg text-sm font-semibold hover:bg-red-100"
            >
              <Plus className="w-4 h-4" /> Add New Section
            </button>
          </div>
        </div>

        {message && (
          <div className={`mb-4 rounded-lg border px-4 py-2 text-sm ${
            message.startsWith('Could not')
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-green-50 border-green-200 text-green-700'
          }`}>
            {message}
          </div>
        )}

        <div className="space-y-2">
          {items.map((item, index) => (
            <div
              key={item.id || item.to}
              draggable
              onDragStart={(e) => handleDragStart(e, index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragEnd={handleDragEnd}
              className={`flex items-center gap-3 rounded-lg border bg-white px-3 py-2.5 transition-colors ${
                item.parent ? 'ml-6 border-dashed' : ''
              } ${
                dragIndex === index ? 'border-[#e63847] bg-[#fff5f6]' : 'border-gray-200 hover:border-red-200'
              }`}
            >
              <GripVertical className="w-4 h-4 text-gray-400 cursor-grab shrink-0" />
              <span className="text-xs font-semibold text-gray-400 w-5 shrink-0">
                {item.parent ? '↳' : index + 1}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-sm text-gray-800 truncate">{item.label}</span>
                  {item.parent && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#fff5f6] text-[#e63847]">
                      in {parentLabel(item)} dropdown
                    </span>
                  )}
                  {item.visible === false && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-500">Hidden</span>
                  )}
                </div>
                <div className="text-xs text-gray-500 truncate">{item.to}</div>
              </div>
              <button onClick={() => openPage(item)} title="Open this page" aria-label="Open this page"
                className="p-2 rounded-md text-gray-500 hover:bg-blue-50 hover:text-blue-600">
                <ExternalLink className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setDeletedPdfIds([]);
                  setEditing({ ...item, content: { ...emptySectionContent(), ...(item.content || {}) } });
                }}
                title="Edit section" aria-label="Edit section"
                className="p-2 rounded-md text-gray-500 hover:bg-[#fff5f6] hover:text-[#e63847]"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button onClick={() => handleToggle(item.id)} title={item.visible === false ? 'Show in navbar' : 'Hide from navbar'}
                aria-label="Toggle visibility"
                className="p-2 rounded-md text-gray-500 hover:bg-gray-100">
                {item.visible === false ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button onClick={() => handleDelete(item)} title="Delete section" aria-label="Delete section"
                className="p-2 rounded-md text-red-500 hover:bg-red-50">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}

          {/* Footer marker — new sections are inserted above this line */}
          <div className="flex items-center gap-3 rounded-lg border border-dashed border-gray-300 bg-gray-50 px-3 py-3">
            <span className="text-xs font-semibold text-gray-400 w-5 shrink-0">↓</span>
            <div className="flex-1">
              <div className="font-medium text-sm text-gray-600">Footer</div>
              <div className="text-xs text-gray-400">Fixed at the end of the website — new sections are added above it.</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── section editor modal ── */}
      {editing && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {items.some(i => i.id === editing.id) ? 'Edit Section' : 'New Section'}
              </h3>
              <button onClick={closeEditor} aria-label="Close editor" className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-5 py-5 space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Section Name (navbar label)" value={editing.label}
                  onChange={e => setEditing(d => ({ ...d, label: e.target.value }))} />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Page Link</label>
                  <input
                    value={editing.to || ''}
                    disabled={!!editing.dropdown}
                    onChange={e => setEditing(d => ({ ...d, to: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50 disabled:bg-gray-100 disabled:text-gray-500"
                  />
                  {editing.dropdown && (
                    <p className="mt-1 text-xs text-gray-500">Built-in menu — link is fixed.</p>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={editing.visible !== false}
                  onChange={e => setEditing(d => ({ ...d, visible: e.target.checked }))}
                  className="h-4 w-4 rounded border-gray-300 text-[#e63847]" />
                {editing.parent
                  ? `Show this link in the ${parentLabel(editing)} dropdown`
                  : 'Show this section in the navbar'}
              </label>

              <div className="border-t border-gray-200 pt-5 space-y-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                  <AlignLeft className="w-4 h-4 text-[#e63847]" /> Section Content
                </p>
                <p className="text-xs text-gray-500">
                  Drag any block to change where it appears on the public page. Drag items inside
                  paragraphs, bullets and documents to reorder those too.
                </p>
                {contentOrder.map(renderBlock)}
                {contentOrder.filter(type => !blockTitles[type]).length > 0 && (
                  <p className="text-xs text-[#e63847]">
                    Some saved content blocks are not recognised and are not shown here.
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-gray-200 px-5 py-4">
              <button onClick={closeEditor}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100">
                Cancel
              </button>
              <button
                onClick={handleSaveSection}
                disabled={savingSection}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#e63847] text-white text-sm font-semibold hover:bg-[#c4303c] disabled:opacity-60"
              >
                {savingSection ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {savingSection ? 'Saving...' : 'Save Section'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const SectionHeading = ({ children }) => (
  <h2 className="text-xl font-bold text-gray-900">{children}</h2>
);

const Field = ({ label, value, onChange, placeholder = '' }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
    <input value={value ?? ''} onChange={onChange} placeholder={placeholder}
      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#e63847] focus:border-transparent" />
  </div>
);
