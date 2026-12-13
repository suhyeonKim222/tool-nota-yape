import { formatDocumentNumber, nextDocumentSequence } from '../core/receipt.js';

export const STORAGE_KEY = 'nota_yape_v1';
export const HISTORY_LIMIT = 200;
export const STORAGE_FALLBACK_NOTICE =
  'No se pudo guardar en este navegador. Los cambios nuevos se perderán al cerrar o recargar esta pestaña.';

const VERSION = 1;

function emptyState() {
  return {
    version: VERSION,
    profile: {},
    catalog: [],
    counters: {},
    history: [],
    prefs: { templateId: 'clasico' },
  };
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function record(value, name) {
  if (!isRecord(value)) throw new TypeError(`${name} must be an object`);
  return value;
}

function readState(raw) {
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {
    return emptyState();
  }
  if (!isRecord(saved)) return emptyState();
  // Leave data written by an unsupported version intact.
  if (saved.version !== undefined && saved.version !== VERSION) return null;

  const state = emptyState();
  for (const key of ['profile', 'counters', 'prefs']) {
    if (isRecord(saved[key])) state[key] = { ...state[key], ...saved[key] };
  }
  if (Array.isArray(saved.catalog)) state.catalog = saved.catalog.filter(isRecord);
  if (Array.isArray(saved.history)) {
    state.history = saved.history.filter(isRecord).slice(0, HISTORY_LIMIT);
  }
  return state;
}

function replaceByKey(entries, key, entry) {
  return [entry, ...entries.filter((existing) => existing[key] !== entry[key])];
}

function counterKey(type, year) {
  // Use the core formatter to validate the type and year.
  formatDocumentNumber(type, year, 1);
  return `${type}:${year}`;
}

function readSequence(state, key) {
  const sequence = state.counters[key];
  return Number.isSafeInteger(sequence) && sequence >= 0 ? sequence : 0;
}

/**
 * Create a synchronous store. Omit the adapter to use browser localStorage.
 * Check notice after reads and writes to surface any switch to session memory.
 */
export function createStore(adapter) {
  let storage;
  let state = emptyState();
  try {
    storage = adapter === undefined ? globalThis.localStorage : adapter;
  } catch {
    storage = null;
  }

  function refresh() {
    if (!storage) return;
    try {
      const saved = readState(storage.getItem(STORAGE_KEY));
      if (saved) {
        state = saved;
        return;
      }
    } catch {
      // Retain the last readable snapshot when access is revoked.
    }
    storage = null;
  }

  function update(change) {
    refresh();
    const draft = { ...state };
    const result = change(draft);
    const json = JSON.stringify(draft);
    // Keep memory and disk on the same JSON representation and detach caller data.
    state = JSON.parse(json);

    if (storage) {
      try {
        storage.setItem(STORAGE_KEY, json);
      } catch {
        storage = null;
      }
    }
    return result;
  }

  function read(key) {
    refresh();
    return structuredClone(state[key]);
  }

  refresh();
  return {
    get notice() {
      return storage ? '' : STORAGE_FALLBACK_NOTICE;
    },
    getProfile: () => read('profile'),
    setProfile(profile) {
      update((draft) => { draft.profile = record(profile, 'Profile'); });
    },
    getCatalog: () => read('catalog'),
    saveProduct(product) {
      record(product, 'Product');
      if (typeof product.id !== 'string' || product.id.trim() === '') {
        throw new TypeError('Product ID must be a non-empty string');
      }
      update((draft) => { draft.catalog = replaceByKey(draft.catalog, 'id', product); });
    },
    removeProduct(id) {
      update((draft) => {
        draft.catalog = draft.catalog.filter((product) => product.id !== id);
      });
    },
    getHistory: () => read('history'),
    saveReceipt(receipt) {
      record(receipt, 'Receipt');
      const { type, date, sequence, number } = receipt;
      const year = Number(date?.slice(0, 4));
      if (number !== formatDocumentNumber(type, year, sequence)) {
        throw new RangeError('Receipt number does not match its type, year and sequence');
      }
      const key = counterKey(type, year);
      update((draft) => {
        draft.history = replaceByKey(draft.history, 'number', receipt).slice(0, HISTORY_LIMIT);
        draft.counters = { ...draft.counters, [key]: Math.max(readSequence(draft, key), sequence) };
      });
    },
    removeReceipt(number) {
      update((draft) => {
        draft.history = draft.history.filter((receipt) => receipt.number !== number);
      });
    },
    getSequence(type, year) {
      const key = counterKey(type, year);
      refresh();
      return readSequence(state, key);
    },
    incrementSequence(type, year) {
      const key = counterKey(type, year);
      return update((draft) => {
        const sequence = nextDocumentSequence(readSequence(draft, key));
        draft.counters = { ...draft.counters, [key]: sequence };
        return sequence;
      });
    },
    getPreferences: () => read('prefs'),
    setPreferences(preferences) {
      update((draft) => { draft.prefs = { ...draft.prefs, ...record(preferences, 'Preferences') }; });
    },
  };
}
