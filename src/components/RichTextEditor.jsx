import { useEffect, useRef } from 'react';
import {
  Bold, Italic, Underline, List, ListOrdered, AlignLeft, AlignCenter,
  AlignRight, Undo2, Redo2, Link2, Eraser,
} from 'lucide-react';

const ToolButton = ({ title, onClick, children }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    className="rounded p-1.5 text-gray-600 hover:bg-[#fff5f6] hover:text-[#e63847] transition-colors"
  >
    {children}
  </button>
);

export default function RichTextEditor({
  label = 'Description',
  value = '',
  onChange,
  placeholder = 'Type the job description here…',
  minHeight = 220,
}) {
  const editorRef = useRef(null);

  useEffect(() => {
    const el = editorRef.current;
    if (el && document.activeElement !== el && el.innerHTML !== value) {
      el.innerHTML = value || '';
    }
  }, [value]);

  const emit = () => onChange?.(editorRef.current?.innerHTML || '');

  const command = (name, argument = null) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand('styleWithCSS', false, true);
    document.execCommand(name, false, argument);
    emit();
  };

  const addLink = () => {
    const url = window.prompt('Enter the link URL');
    if (url) command('createLink', url);
  };

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <div className="overflow-hidden rounded-lg border border-gray-300 bg-white focus-within:border-[#e63847] focus-within:ring-2 focus-within:ring-red-100">
        <div className="flex flex-wrap items-center gap-0.5 border-b border-gray-200 bg-gray-50 px-2 py-1.5">
          <ToolButton title="Bold" onClick={() => command('bold')}><Bold className="h-4 w-4" /></ToolButton>
          <ToolButton title="Italic" onClick={() => command('italic')}><Italic className="h-4 w-4" /></ToolButton>
          <ToolButton title="Underline" onClick={() => command('underline')}><Underline className="h-4 w-4" /></ToolButton>
          <span className="mx-1 h-5 w-px bg-gray-200" />
          <ToolButton title="Bullet list" onClick={() => command('insertUnorderedList')}><List className="h-4 w-4" /></ToolButton>
          <ToolButton title="Numbered list" onClick={() => command('insertOrderedList')}><ListOrdered className="h-4 w-4" /></ToolButton>
          <span className="mx-1 h-5 w-px bg-gray-200" />
          <ToolButton title="Align left" onClick={() => command('justifyLeft')}><AlignLeft className="h-4 w-4" /></ToolButton>
          <ToolButton title="Align centre" onClick={() => command('justifyCenter')}><AlignCenter className="h-4 w-4" /></ToolButton>
          <ToolButton title="Align right" onClick={() => command('justifyRight')}><AlignRight className="h-4 w-4" /></ToolButton>
          <span className="mx-1 h-5 w-px bg-gray-200" />
          <select
            aria-label="Font size"
            defaultValue=""
            onMouseDown={(e) => e.stopPropagation()}
            onChange={(e) => {
              if (e.target.value) command('fontSize', e.target.value);
              e.target.value = '';
            }}
            className="rounded border border-gray-200 bg-white px-1.5 py-1 text-xs text-gray-700"
          >
            <option value="" disabled>Size</option>
            <option value="2">Small</option>
            <option value="3">Normal</option>
            <option value="4">Large</option>
            <option value="5">Larger</option>
            <option value="6">Heading</option>
          </select>
          <input
            type="color"
            aria-label="Text colour"
            title="Text colour"
            defaultValue="#171717"
            onMouseDown={(e) => e.stopPropagation()}
            onChange={(e) => command('foreColor', e.target.value)}
            className="ml-1 h-7 w-7 cursor-pointer rounded border border-gray-200 bg-white p-0.5"
          />
          <ToolButton title="Insert link" onClick={addLink}><Link2 className="h-4 w-4" /></ToolButton>
          <span className="mx-1 h-5 w-px bg-gray-200" />
          <ToolButton title="Undo" onClick={() => command('undo')}><Undo2 className="h-4 w-4" /></ToolButton>
          <ToolButton title="Redo" onClick={() => command('redo')}><Redo2 className="h-4 w-4" /></ToolButton>
          <ToolButton title="Clear formatting" onClick={() => command('removeFormat')}><Eraser className="h-4 w-4" /></ToolButton>
        </div>
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          data-placeholder={placeholder}
          onInput={emit}
          onBlur={emit}
          style={{ minHeight }}
          className="rc-rich-text px-3.5 py-2.5 text-sm text-gray-700 focus:outline-none"
        />
      </div>
    </div>
  );
}
