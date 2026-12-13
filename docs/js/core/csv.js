import { getCurrency } from './currencies.js';
import { DOCUMENT_TYPES } from './receipt.js';

const HEADERS = [
  'Numero', 'Tipo', 'Fecha', 'Cliente', 'Moneda', 'Subtotal', 'Descuento',
  'IGV', 'Delivery', 'Total', 'MetodoPago', 'Estado',
];
const AMOUNT_FIELDS = ['subtotal', 'discountAmount', 'taxAmount', 'delivery', 'total'];
const FORMULA_PREFIX = /^[=+\-@\t\r\n]/;

function encodeCell(value) {
  let text = String(value ?? '');
  if (typeof value === 'string' &&
      (FORMULA_PREFIX.test(text) || FORMULA_PREFIX.test(text.trimStart()))) {
    text = `'${text}`;
  }
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function requireAmount(amount) {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError('Receipt amounts must be nonnegative safe integers');
  }
}

// Construct the decimal from its digits so even the largest safe minor-unit amount stays exact.
function formatAmount(amount, decimals) {
  requireAmount(amount);
  const digits = String(amount).padStart(decimals + 1, '0');
  return decimals === 0 ? digits : `${digits.slice(0, -decimals)}.${digits.slice(-decimals)}`;
}

function selectReceipts(receipts, { month, type, currency, paymentMethod, status } = {}) {
  if (month !== undefined &&
      (typeof month !== 'string' || month.length !== 7 || !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month))) {
    throw new RangeError('Expected a month in YYYY-MM format');
  }
  return receipts.filter((receipt) => (
    (month === undefined || receipt.date.slice(0, 7) === month) &&
    (type === undefined || receipt.type === type) &&
    (currency === undefined || receipt.currency === currency) &&
    (paymentMethod === undefined || receipt.paymentMethod === paymentMethod) &&
    (status === undefined || receipt.status === status)
  ));
}

/** Export normalized receipts in history order as an Excel-friendly CSV string. */
export function exportHistoryCsv(receipts, filters) {
  const rows = [HEADERS];
  for (const receipt of selectReceipts(receipts, filters)) {
    const { number, type, date, customer, currency, totals, paymentMethod, status } = receipt;
    const decimals = receipt.decimals ?? getCurrency(currency).decimals;
    rows.push([
      number, DOCUMENT_TYPES[type].title, date, customer.name, currency,
      ...AMOUNT_FIELDS.map((field) => formatAmount(totals[field], decimals)),
      paymentMethod, status,
    ]);
  }
  return `\uFEFF${rows.map((row) => row.map(encodeCell).join(',')).join('\r\n')}\r\n`;
}

/** Count and sum sales in a YYYY-MM month, grouped by currency and minor-unit precision. */
export function summarizeMonthlySales(receipts, month) {
  if (month === undefined) throw new RangeError('A summary month is required');
  const groups = new Map();
  for (const receipt of selectReceipts(receipts, { month, type: 'sale' })) {
    const { currency, totals } = receipt;
    const decimals = receipt.decimals ?? getCurrency(currency).decimals;
    const key = `${currency}:${decimals}`;
    if (!groups.has(key)) {
      groups.set(key, {
        currency, decimals, count: 0, subtotal: 0, discountAmount: 0,
        taxAmount: 0, delivery: 0, total: 0,
      });
    }
    const summary = groups.get(key);
    for (const field of AMOUNT_FIELDS) {
      const amount = totals[field];
      requireAmount(amount);
      const sum = summary[field] + amount;
      if (!Number.isSafeInteger(sum)) throw new RangeError('Monthly total exceeds the safe integer range');
      summary[field] = sum;
    }
    summary.count += 1;
  }
  return [...groups.values()];
}
