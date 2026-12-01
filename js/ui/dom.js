// Tiny DOM helpers, modal and segmented control.

export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : String(c));
  }
}

// ---- Modal (bottom sheet on phones). Only one is open at a time. ----

let open = null;

export function openModal(content, { label, className = '', onClose } = {}) {
  closeModal();
  const backdrop = h('div', {
    class: 'modal-backdrop',
    onclick: (e) => { if (e.target === backdrop) closeModal(); },
  }, h('div', { class: `modal ${className}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': label }, content));
  const onKey = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); closeModal(); }
  };
  document.addEventListener('keydown', onKey, true);
  open = { backdrop, onKey, onClose };
  document.body.append(backdrop);
  return closeModal;
}

export function closeModal() {
  if (!open) return;
  const { backdrop, onKey, onClose } = open;
  open = null;
  document.removeEventListener('keydown', onKey, true);
  backdrop.remove();
  onClose?.();
}

export const isDialogOpen = () => open !== null;

/** Resolves true on confirm, false on cancel / backdrop / Escape / closeModal(). */
export function confirmDialog({ title, text, confirmLabel, cancelLabel }) {
  return new Promise((resolve) => {
    let result = false;
    const cancelBtn = h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => closeModal() }, cancelLabel);
    const confirmBtn = h('button', {
      class: 'btn btn-danger', type: 'button',
      onclick: () => { result = true; closeModal(); },
    }, confirmLabel);
    openModal([
      h('h2', null, title),
      h('p', null, text),
      h('div', { class: 'modal-actions' }, cancelBtn, confirmBtn),
    ], { label: title, onClose: () => resolve(result) });
    cancelBtn.focus();
  });
}

// ---- Segmented control ----

export function segmented({ label, options, get, set }) {
  const buttons = options.map((o) =>
    h('button', { class: 'seg', type: 'button', role: 'radio', onclick: () => set(o.value) }, o.label));
  return {
    el: h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': label }, buttons),
    update() {
      buttons.forEach((b, i) => b.setAttribute('aria-checked', String(options[i].value === get())));
    },
  };
}
