import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateTotals } from '../docs/js/core/calculator.js';
import { exportHistoryCsv } from '../docs/js/core/csv.js';
import { formatCurrency, fromMinorUnits, getCurrency, toMinorUnits } from '../docs/js/core/currencies.js';
import {
  formatDocumentNumber, formatLatamDate, nextDocumentSequence, normalizeReceipt,
} from '../docs/js/core/receipt.js';
import { TEMPLATES, validateLocalLicenseKey } from '../docs/js/core/templates.js';

test('currencies default to PEN and convert using the configured precision', () => {
  assert.equal(getCurrency().code, 'PEN');
  assert.equal(getCurrency().symbol, 'S/');
  for (const [currency, minor, major] of [
    ['PEN', 124, 1.24], ['USD', 124, 1.24], ['COP', 1, 1], ['MXN', 124, 1.24],
  ]) {
    assert.equal(toMinorUnits('1,235', currency), minor, currency);
    assert.equal(fromMinorUnits(minor, currency), major, currency);
  }
  assert.equal(toMinorUnits('1.235', 'COP', { decimals: 2 }), 124);
  assert.equal(toMinorUnits('-1.005'), -101);
  assert.throws(() => toMinorUnits('1,234.56'), TypeError);
  assert.throws(() => getCurrency('EUR'), RangeError);
});

test('currency formatting preserves the sol symbol and COP uses no decimal places', () => {
  assert.match(formatCurrency(101), /^S\/\s*1\.01$/);
  assert.match(formatCurrency(1234, 'COP'), /^\$\s*1\.234$/);
});

test('calculator rounds unit prices to minor units before multiplying and summing', () => {
  const totals = calculateTotals({
    items: [
      { quantity: 1, unitPrice: 0.1 },
      { quantity: 1, unitPrice: 0.2 },
      { quantity: 3, unitPrice: '19.99' },
      { quantity: 2, unitPrice: '1.005' },
    ],
  });
  assert.deepEqual(totals.lineTotals, [10, 20, 5997, 202]);
  assert.equal(totals.subtotal, 6229);
  assert.equal(totals.total, 6229);
});

test('calculator clamps fixed discounts and supports a 100% discount without discounting delivery', () => {
  for (const discount of [{ type: 'fixed', value: 12 }, { type: 'percent', value: 100 }]) {
    const totals = calculateTotals({
      items: [{ quantity: 1, unitPrice: 10 }], discount, delivery: 2.5, taxMode: 'excluded',
    });
    assert.equal(totals.discountAmount, 1000, discount.type);
    assert.equal(totals.discountedSubtotal, 0, discount.type);
    assert.equal(totals.taxAmount, 0, discount.type);
    assert.equal(totals.total, 250, discount.type);
  }
});

test('percentage discounts round half a minor unit up', () => {
  const totals = calculateTotals({
    items: [{ quantity: 1, unitPrice: '0.05' }], discount: { type: 'percent', value: 10 },
  });
  assert.equal(totals.discountAmount, 1);
  assert.equal(totals.total, 4);
});

test('IGV modes use the discounted subtotal and exclude delivery from the tax calculation', () => {
  const input = {
    items: [{ quantity: 1, unitPrice: '1.30' }],
    discount: { type: 'fixed', value: '0.05' },
    delivery: '0.42',
  };
  for (const [taxMode, taxBase, taxAmount, total] of [
    ['none', 125, 0, 167],
    ['included', 106, 19, 167],
    ['excluded', 125, 23, 190],
  ]) {
    assert.deepEqual(calculateTotals({ ...input, taxMode }), {
      lineTotals: [130], subtotal: 130, discountAmount: 5, discountedSubtotal: 125,
      taxBase, taxAmount, delivery: 42, total,
    }, taxMode);
  }
});

test('calculator rejects negative amounts, invalid quantities and rates outside their limits', () => {
  const input = { items: [{ quantity: 1, unitPrice: 1 }] };
  for (const overrides of [
    { items: [{ quantity: 1, unitPrice: '-0.001' }] },
    { items: [{ quantity: 1.5, unitPrice: 1 }] },
    { delivery: -1 },
    { discount: { type: 'fixed', value: -1 } },
    { discount: { type: 'percent', value: 101 } },
    { taxMode: 'excluded', taxRate: 31 },
  ]) {
    assert.throws(() => calculateTotals({ ...input, ...overrides }), RangeError, JSON.stringify(overrides));
  }
});

test('receipt numbers use the document prefix and keep growing beyond four digits', () => {
  const first = nextDocumentSequence();
  assert.equal(formatDocumentNumber('sale', 2026, first), 'NV-2026-0001');
  assert.equal(formatDocumentNumber('sale', 2026, nextDocumentSequence(first)), 'NV-2026-0002');
  assert.equal(formatDocumentNumber('quote', 2026, first), 'COT-2026-0001');
  assert.equal(formatDocumentNumber('quote', 2027, first), 'COT-2027-0001');
  assert.equal(formatDocumentNumber('sale', 2026, nextDocumentSequence(9999)), 'NV-2026-10000');
  assert.throws(() => formatDocumentNumber('sale', 2026, 0), RangeError);
  assert.throws(() => nextDocumentSequence(Number.MAX_SAFE_INTEGER), RangeError);
});

test('receipt numbering uses the Lima calendar year and leaves drafts unnumbered', () => {
  const input = {
    type: 'quote', date: new Date('2027-01-01T02:00:00Z'), items: [{ quantity: 1, unitPrice: 1 }],
  };
  const receipt = normalizeReceipt({ ...input, sequence: 1 });
  assert.equal(receipt.number, 'COT-2026-0001');
  assert.equal(formatLatamDate(input.date), '31/12/2026');
  assert.equal(receipt.disclaimer, 'Cotización referencial — Documento no tributario');
  assert.equal(normalizeReceipt(input).number, null);
});

test('template registry exposes two free designs and two Pro previews with render tokens', () => {
  assert.deepEqual(Object.values(TEMPLATES).filter(({ tier }) => tier === 'free').map(({ id }) => id), [
    'clasico', 'moderno',
  ]);
  assert.deepEqual(Object.values(TEMPLATES).filter(({ tier }) => tier === 'pro').map(({ id }) => id), [
    'boutique-rosa', 'gourmet-oscuro',
  ]);
  for (const [id, template] of Object.entries(TEMPLATES)) {
    assert.equal(template.id, id);
    assert.equal(template.previewOnly === true, template.tier === 'pro');
    assert.match(template.palette.accent, /^#[0-9a-f]{6}$/i);
    assert.ok(template.headerStyle && template.borderStyle && template.badgeText, id);
  }
});

test('offline license hook validates the provisional format and checksum', () => {
  // Synthetic all-zero serial with its independently computed FNV-1a checksum.
  const fixture = 'NY-PRO-V1-00000000-728011E3';
  assert.equal(validateLocalLicenseKey(fixture), true);
  assert.equal(validateLocalLicenseKey(`  ${fixture.toLowerCase()}  `), true);
  assert.equal(validateLocalLicenseKey(fixture.replace('V1', 'V2')), false);
  assert.equal(validateLocalLicenseKey(fixture.replace(/3$/, '2')), false);
  assert.equal(validateLocalLicenseKey(null), false);
});

test('CSV export prefixes dangerous customer cells and preserves ordinary text', () => {
  for (const [name, expectedCell] of [
    ['=1+1', "'=1+1"],
    ['+1+1', "'+1+1"],
    ['-1+1', "'-1+1"],
    ['@SUM(A1)', "'@SUM(A1)"],
    ['  =1+1', "'  =1+1"],
    ['\tExample', "'\tExample"],
    ['\rExample', '"\'\rExample"'],
    ['\nExample', '"\'\nExample"'],
    ['Example - Demo', 'Example - Demo'],
  ]) {
    const receipt = normalizeReceipt({
      date: '2026-12-13', sequence: 1, customer: { name }, items: [{ quantity: 1, unitPrice: 1 }],
    });
    const csv = exportHistoryCsv([receipt]);
    assert.ok(csv.endsWith(`\r\nNV-2026-0001,Nota de Venta,2026-12-13,${expectedCell},PEN,1.00,0.00,0.00,0.00,1.00,,\r\n`),
      JSON.stringify(name));
  }
});

test('CSV export emits a UTF-8 BOM and escapes commas, quotes and embedded line breaks', () => {
  const receipt = normalizeReceipt({
    type: 'quote', date: '2026-12-13', sequence: 1,
    customer: { name: '="Café, Demo"\r\nSecond line' },
    items: [{ quantity: 1, unitPrice: 1 }],
  });
  assert.equal(exportHistoryCsv([receipt]),
    '\uFEFFNumero,Tipo,Fecha,Cliente,Moneda,Subtotal,Descuento,IGV,Delivery,Total,MetodoPago,Estado\r\n' +
    'COT-2026-0001,Cotización,2026-12-13,"\'=""Café, Demo""\r\nSecond line",PEN,1.00,0.00,0.00,0.00,1.00,,\r\n');
});
