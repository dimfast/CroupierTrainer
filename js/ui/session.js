// In-memory hand-off between screens (settings → runner → results).
// Not persisted: reloading the runner sends the user back to settings.

export const store = {
  /** @type {{exercise, settings, session} | null} */
  activeRun: null,
  /** @type {{exercise, settings, records: Array, total: number} | null} */
  lastResults: null,
};
