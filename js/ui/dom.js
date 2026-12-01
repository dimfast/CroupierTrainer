// Tiny DOM helpers.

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

// ---- Modal confirm (the app never uses window.confirm) ----

let open = null;

export function confirmDialog({ title, text, confirmLabel, cancelLabel }) {
  closeDialog();
  return new Promise((resolve) => {
    const cancelBtn = h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => closeDialog(false) }, cancelLabel);
    const confirmBtn = h('button', { class: 'btn btn-danger', type: 'button', onclick: () => closeDialog(true) }, confirmLabel);
    const backdrop = h('div', {
      class: 'modal-backdrop',
      onclick: (e) => { if (e.target === backdrop) closeDialog(false); },
    },
      h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
        h('h2', null, title),
        h('p', null, text),
        h('div', { class: 'modal-actions' }, cancelBtn, confirmBtn),
      ),
    );
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeDialog(false); }
    };
    document.addEventListener('keydown', onKey, true);
    open = { backdrop, onKey, resolve };
    document.body.append(backdrop);
    cancelBtn.focus();
  });
}

export function closeDialog(result = false) {
  if (!open) return;
  const { backdrop, onKey, resolve } = open;
  open = null;
  document.removeEventListener('keydown', onKey, true);
  backdrop.remove();
  resolve(result);
}

export const isDialogOpen = () => open !== null;
