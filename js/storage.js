// localStorage wrapper. Storage can be unavailable (private mode, blocked
// site data), so every access is guarded and failures fall back to null.

const PREFIX = 'croupier-trainer:';

export function load(key) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // ignore: settings just won't be remembered
  }
}
