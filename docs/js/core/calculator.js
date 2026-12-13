import { DEFAULT_CURRENCY, toMinorUnits } from './currencies.js';

function requireRecord(value, field) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${field} must be an object`);
  }
}

function safeAmount(value) {
  if (value > Number.MAX_SAFE_INTEGER) {
    throw new RangeError('Calculated amount exceeds the safe integer range');
  }
  return Number(value);
}

// All operands are nonnegative. Keep intermediate products exact and round ties up.
function roundedRatio(amount, numerator, denominator) {
  return safeAmount((BigInt(amount) * numerator + denominator / 2n) / denominator);
}

function percentage(value, maximum) {
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new TypeError('Expected a percentage');
  }
  const text = String(value).trim().replace(',', '.');
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) {
    throw new TypeError('Percentage must be a nonnegative decimal');
  }
  const [whole, fraction = ''] = text.split('.');
  const scale = 10n ** BigInt(fraction.length);
  const numerator = BigInt(whole + fraction);
  if (numerator > BigInt(maximum) * scale) {
    throw new RangeError(`Percentage cannot exceed ${maximum}%`);
  }
  return { numerator, denominator: 100n * scale };
}

/**
 * Pass items with positive integer quantity and major-unit unitPrice.
 * Delivery and fixed discount.value also use major units. Percent discount.value
 * and taxRate use percentage points (18 means 18%). All outputs use minor units.
 */
export function calculateTotals(input) {
  requireRecord(input, 'Input');
  const {
    items, currency = DEFAULT_CURRENCY, decimals, delivery = 0,
    discount = { type: 'none' }, taxMode = 'none', taxRate = 18,
  } = input;
  if (typeof currency !== 'string') throw new TypeError('Expected a currency code');
  if (!Array.isArray(items) || items.length === 0) {
    throw new TypeError('Expected a nonempty array of items');
  }
  requireRecord(discount, 'Discount');
  if (!['none', 'fixed', 'percent'].includes(discount.type)) {
    throw new RangeError('Invalid discount type');
  }
  if (!['none', 'included', 'excluded'].includes(taxMode)) {
    throw new RangeError('Invalid tax mode');
  }

  function money(value) {
    // Reject negatives even when they would round to zero.
    if ((typeof value === 'string' && value.trim().startsWith('-')) ||
        (typeof value === 'number' && value < 0)) {
      throw new RangeError('Amounts must be nonnegative');
    }
    return toMinorUnits(value, currency, { decimals });
  }

  const deliveryAmount = money(delivery);
  const rate = percentage(taxRate, 30);
  const lineTotals = [];
  let subtotal = 0;
  for (const item of items) {
    requireRecord(item, 'Item');
    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
      throw new RangeError('Quantity must be a positive safe integer');
    }
    const lineTotal = safeAmount(money(item.unitPrice) * item.quantity);
    lineTotals.push(lineTotal);
    subtotal = safeAmount(subtotal + lineTotal);
  }

  let discountAmount = 0;
  if (discount.type === 'fixed') {
    discountAmount = Math.min(subtotal, money(discount.value));
  } else if (discount.type === 'percent') {
    const percent = percentage(discount.value, 100);
    discountAmount = roundedRatio(subtotal, percent.numerator, percent.denominator);
  } else if (discount.value !== undefined && money(discount.value) !== 0) {
    throw new RangeError('Discount must be zero when disabled');
  }

  const discountedSubtotal = subtotal - discountAmount;
  let taxBase = discountedSubtotal;
  let taxAmount = 0;
  if (taxMode === 'included') {
    taxBase = roundedRatio(discountedSubtotal, rate.denominator, rate.denominator + rate.numerator);
    taxAmount = discountedSubtotal - taxBase;
  } else if (taxMode === 'excluded') {
    taxAmount = roundedRatio(taxBase, rate.numerator, rate.denominator);
  }

  const total = safeAmount(taxBase + taxAmount + deliveryAmount);
  return {
    lineTotals, subtotal, discountAmount, discountedSubtotal,
    taxBase, taxAmount, delivery: deliveryAmount, total,
  };
}
