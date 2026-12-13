import { calculateTotals } from './calculator.js';
import { DEFAULT_CURRENCY, getCurrency } from './currencies.js';

export const SALE_DISCLAIMER =
  'Documento no tributario — Nota de Venta interna (no válido como comprobante SUNAT)';
export const QUOTE_DISCLAIMER = 'Cotización referencial — Documento no tributario';

export const DOCUMENT_TYPES = Object.freeze({
  sale: Object.freeze({ prefix: 'NV', title: 'Nota de Venta', disclaimer: SALE_DISCLAIMER }),
  quote: Object.freeze({ prefix: 'COT', title: 'Cotización', disclaimer: QUOTE_DISCLAIMER }),
});

const limaDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Lima', era: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
});

function getDocumentType(type) {
  if (typeof type !== 'string' || !Object.hasOwn(DOCUMENT_TYPES, type)) {
    throw new RangeError('Invalid document type');
  }
  return DOCUMENT_TYPES[type];
}

function requireYear(year) {
  if (!Number.isInteger(year) || year < 1000 || year > 9999) {
    throw new RangeError('Year must be a four-digit integer');
  }
}

function normalizeDate(value) {
  if (value instanceof Date && Number.isFinite(value.getTime())) {
    const parts = limaDateFormatter.formatToParts(value);
    const fields = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
    if (fields.era !== 'AD') throw new RangeError('Year must be a four-digit integer');
    value = [fields.year, fields.month, fields.day].join('-');
  }
  if (typeof value !== 'string' || value.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new RangeError('Expected a calendar date in YYYY-MM-DD format or a valid Date');
  }

  const [year, month, day] = value.split('-').map(Number);
  requireYear(year);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new RangeError('Invalid calendar date');
  }
  return value;
}

/** Format a calendar date as DD/MM/YYYY. Date objects use the Lima calendar day. */
export function formatLatamDate(value) {
  return normalizeDate(value).split('-').reverse().join('/');
}

export function formatDocumentNumber(type, year, sequence) {
  const { prefix } = getDocumentType(type);
  requireYear(year);
  if (!Number.isSafeInteger(sequence) || sequence < 1) {
    throw new RangeError('Sequence must be a positive safe integer');
  }
  return `${prefix}-${year}-${String(sequence).padStart(4, '0')}`;
}

/** Advance the caller's last issued sequence for this document type and year. */
export function nextDocumentSequence(lastSequence = 0) {
  if (!Number.isSafeInteger(lastSequence) || lastSequence < 0 ||
      lastSequence >= Number.MAX_SAFE_INTEGER) {
    throw new RangeError('Cannot advance the document sequence');
  }
  return lastSequence + 1;
}

function copyParty(value, field) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${field} must be an object`);
  }
  return { ...value };
}

function trimText(value, field) {
  if (typeof value !== 'string') throw new TypeError(`${field} must be text`);
  return value.trim();
}

/**
 * Normalize a sales note or quote from calculator inputs and document details.
 * Pass the issue date explicitly. Omit sequence for a draft with no number.
 * Price inputs remain in major units so saved documents can be edited again.
 */
export function normalizeReceipt(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Receipt must be an object');
  }
  const {
    type = 'sale', date, sequence = null, currency = DEFAULT_CURRENCY, decimals,
    seller = {}, customer = {}, items, discount = { type: 'none' },
    delivery = 0, taxMode = 'none', taxRate = 18,
    paymentMethod = '', status = '', notes = '', templateId = 'clasico',
  } = input;
  const { title, disclaimer } = getDocumentType(type);
  const issueDate = normalizeDate(date);
  const year = Number(issueDate.slice(0, 4));
  const number = sequence === null ? null : formatDocumentNumber(type, year, sequence);
  const totals = calculateTotals({ items, currency, decimals, discount, delivery, taxMode, taxRate });

  return {
    type, title, disclaimer, date: issueDate, number, sequence, currency,
    decimals: decimals ?? getCurrency(currency).decimals,
    seller: copyParty(seller, 'Seller'),
    customer: copyParty(customer, 'Customer'),
    items: items.map((item) => ({ ...item, name: trimText(item.name ?? '', 'Item name') })),
    discount: { ...discount },
    delivery, taxMode, taxRate, templateId, totals,
    paymentMethod: trimText(paymentMethod, 'Payment method'),
    status: trimText(status, 'Status'),
    notes: trimText(notes, 'Notes'),
  };
}
