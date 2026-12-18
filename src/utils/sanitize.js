/**
 * Small allow-list sanitiser for admin-authored rich text.
 * The admin editor stores HTML from contentEditable, so only a safe subset is
 * allowed when the careers page renders it.
 */

const ALLOWED_TAGS = new Set([
  'P', 'DIV', 'SPAN', 'BR', 'B', 'STRONG', 'I', 'EM', 'U',
  'UL', 'OL', 'LI', 'A', 'H2', 'H3', 'H4', 'BLOCKQUOTE', 'FONT',
]);

const ALLOWED_ATTRS = {
  A: ['href', 'target', 'rel'],
  FONT: ['color', 'size', 'face'],
};

const GLOBAL_ATTRS = ['style'];

const ALLOWED_STYLES = new Set([
  'text-align', 'font-size', 'color', 'font-weight', 'font-style',
  'text-decoration', 'margin-left', 'padding-left', 'line-height',
]);

export const escapeHtml = (value = '') => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const UNSAFE_CSS_VALUE = /url\s*\(|expression\s*\(|@import|javascript:|vbscript:|behavior\s*:/i;

const safeStyle = (value = '') => value
  .split(';')
  .map(rule => {
    const [rawName, ...rest] = rule.split(':');
    const name = rawName.trim().toLowerCase();
    const val = rest.join(':').trim();
    if (!name || !val || !ALLOWED_STYLES.has(name) || UNSAFE_CSS_VALUE.test(val)) return '';
    return `${name}: ${val}`;
  })
  .filter(Boolean)
  .join('; ');

export const sanitizeHtml = (html = '') => {
  if (!html || typeof window === 'undefined' || typeof DOMParser === 'undefined') return '';

  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstChild;
  if (!root) return '';

  const walk = (node) => {
    [...node.childNodes].forEach(child => {
      if (child.nodeType === 3) return; // text node

      if (child.nodeType !== 1) {
        child.remove();
        return;
      }

      if (!ALLOWED_TAGS.has(child.tagName)) {
        const children = [...child.childNodes];
        child.replaceWith(...children);
        children.forEach(walk);
        return;
      }

      [...child.attributes].forEach(attr => {
        const name = attr.name.toLowerCase();
        const allowed = GLOBAL_ATTRS.includes(name)
          || (ALLOWED_ATTRS[child.tagName] || []).includes(name);

        if (!allowed) {
          child.removeAttribute(attr.name);
          return;
        }

        if (name === 'style') {
          const cleaned = safeStyle(attr.value);
          if (cleaned) child.setAttribute('style', cleaned);
          else child.removeAttribute('style');
          return;
        }

        if (name === 'href') {
          const href = attr.value.trim();
          if (!/^(https?:|mailto:|#|\/|tel:)/i.test(href)) {
            child.removeAttribute('href');
            return;
          }
          child.setAttribute('href', href);
          child.setAttribute('target', '_blank');
          child.setAttribute('rel', 'noreferrer noopener');
        }
      });

      walk(child);
    });
  };

  walk(root);
  return root.innerHTML;
};
