export const DEFAULT_CURRENCY = 'PEN';

export const CURRENCIES = Object.freeze({
  PEN: Object.freeze({ code: 'PEN', symbol: 'S/', locale: 'es-PE', decimals: 2 }),
  USD: Object.freeze({ code: 'USD', symbol: 'US$', locale: 'es-PE', decimals: 2 }),
  COP: Object.freeze({ code: 'COP', symbol: '$', locale: 'es-CO', decimals: 0 }),
  MXN: Object.freeze({ code: 'MXN', symbol: '$', locale: 'es-MX', decimals: 2 }),
});

export function getCurrency(code = DEFAULT_CURRENCY) {
  if (!Object.hasOwn(CURRENCIES, code)) {
    throw new RangeError(`Unsupported currency: ${code}`);
  }
  return CURRENCIES[code];
}

function getDecimals(currency, decimals = currency.decimals) {
  if (decimals !== 0 && decimals !== 2) {
    throw new RangeError('Currency precision must be 0 or 2 decimal places');
  }
  return decimals;
}

function requireMinorUnits(amount) {
  if (!Number.isSafeInteger(amount)) {
    throw new RangeError('Minor units must be a safe integer');
  }
}

/** Convert an ungrouped decimal amount to minor units, rounding ties away from zero. */
export function toMinorUnits(amount, code = DEFAULT_CURRENCY, { decimals } = {}) {
  const precision = getDecimals(getCurrency(code), decimals);
  let decimal;
  if (typeof amount === 'number' && Number.isFinite(amount)) {
    decimal = String(amount);
  } else if (typeof amount === 'string' && /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(amount.trim())) {
    decimal = amount.trim().replace(',', '.');
  } else {
    throw new TypeError('Amount must be a finite number or an ungrouped decimal string');
  }

  // Scale the decimal digits before rounding, including numbers written in exponential notation.
  const negative = decimal.startsWith('-');
  const [mantissa, exponent = '0'] = decimal.replace(/^[+-]/, '').split('e');
  const [whole, fraction = ''] = mantissa.split('.');
  const digits = (whole + fraction).replace(/^0+/, '');
  const integerLength = digits.length + Number(exponent) - fraction.length + precision;
  if (digits.length === 0 || integerLength < 0) return 0;
  if (integerLength > String(Number.MAX_SAFE_INTEGER).length) {
    throw new RangeError('Amount exceeds the safe integer range in minor units');
  }

  const integerDigits = digits.slice(0, integerLength).padEnd(integerLength, '0');
  const roundUp = Number(digits[integerLength]) >= 5;
  const magnitude = Number(integerDigits) + Number(roundUp);
  requireMinorUnits(magnitude);
  return negative && magnitude !== 0 ? -magnitude : magnitude;
}

/** Return the major-unit number for an amount stored in minor units. */
export function fromMinorUnits(amount, code = DEFAULT_CURRENCY, { decimals } = {}) {
  const precision = getDecimals(getCurrency(code), decimals);
  requireMinorUnits(amount);
  return amount / 10 ** precision;
}

/** Format integer minor units using the currency locale unless a locale is supplied. */
export function formatCurrency(amount, code = DEFAULT_CURRENCY, { locale, decimals } = {}) {
  const currency = getCurrency(code);
  const precision = getDecimals(currency, decimals);
  requireMinorUnits(amount);

  const formatter = new Intl.NumberFormat(locale ?? currency.locale, {
    style: 'currency',
    currency: currency.code,
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  });

  // Keep the fraction separate so formatting even the largest safe amounts preserves every cent.
  const scale = 10n ** BigInt(precision);
  const whole = BigInt(amount) / scale;
  const parts = formatter.formatToParts(amount < 0 && whole === 0n ? -0 : whole);
  const remainder = BigInt(Math.abs(amount)) % scale;
  const fraction = precision === 0 ? '' : new Intl.NumberFormat(locale ?? currency.locale, {
    minimumIntegerDigits: precision,
    useGrouping: false,
  }).format(remainder);

  return parts.map(({ type, value }) => {
    if (type === 'fraction') return fraction;
    if (type === 'currency' && code === DEFAULT_CURRENCY) return currency.symbol;
    return value;
  }).join('');
}
