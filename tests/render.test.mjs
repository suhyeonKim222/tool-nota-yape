import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeReceipt } from '../docs/js/core/receipt.js';
import { TEMPLATES } from '../docs/js/core/templates.js';
import { computeReceiptLayout, wrapText } from '../docs/js/render/canvas-renderer.js';
import { buildWhatsAppSummary, sanitizeFilename } from '../docs/js/render/exporter.js';

const SALE_FOOTER = 'Documento no tributario — Nota de Venta interna (no válido como comprobante SUNAT)';
const QUOTE_FOOTER = 'Cotización referencial — Documento no tributario';
const PRIVACY_FOOTER = 'Tus ventas, logo y código QR se guardan solo en tu dispositivo.';

function makeReceipt(overrides = {}) {
  return normalizeReceipt({
    date: '2026-07-09',
    sequence: 7,
    seller: { name: 'Bodega Demo' },
    items: [{ name: 'Pan', quantity: 2, unitPrice: 10 }],
    ...overrides,
  });
}

test('wrapText fits whole words, normalizes spaces, and preserves paragraph breaks', () => {
  assert.deepEqual(wrapText(' pan\t con  palta\r\n\r\n café ', 40, 10), [
    'pan con', 'palta', '', 'café',
  ]);
  assert.deepEqual(wrapText('mmm', 17.4, 10), ['mmm']);
  assert.deepEqual(wrapText('', 40, 10), ['']);
});

test('wrapText breaks oversized words without splitting Unicode code points', () => {
  assert.deepEqual(wrapText('abcdef', 18, 10), ['abc', 'def']);
  assert.deepEqual(wrapText('🍞🍞🍞', 20, 10), ['🍞🍞', '🍞']);
});

test('layout reserves extra height for wrapped rows and keeps the footer inside the canvas', () => {
  const items = [
    { name: 'Pan', quantity: 2, unitPrice: 10 },
    { name: 'Café', quantity: 1, unitPrice: 5 },
  ];
  const compact = computeReceiptLayout(makeReceipt({ items }));
  const expanded = computeReceiptLayout(makeReceipt({
    items: [{ ...items[0], name: 'Pan\nintegral' }, items[1]],
  }));

  assert.equal(compact.width, 540);
  assert.equal(compact.scale, 2);
  assert.equal(compact.width * compact.scale, 1080);
  assert.deepEqual(expanded.rows.map(row => row.lines), [['Pan', 'integral'], ['Café']]);
  const growth = expanded.rows[0].height - compact.rows[0].height;
  assert.ok(growth > 0);
  assert.equal(expanded.rows[0].top, compact.rows[0].top);
  assert.equal(expanded.rows[1].top - compact.rows[1].top, growth);
  assert.equal(expanded.height - compact.height, growth);

  const footer = expanded.texts.filter(run => run.align === 'center');
  assert.equal(footer.map(run => run.value).join(' '), `${SALE_FOOTER} ${PRIVACY_FOOTER}`);
  assert.ok(footer.every(run => run.x === expanded.width / 2 && run.top + run.size < expanded.height));
});

test('layout reserves space for optional seller media and centers the payment QR', () => {
  const sale = makeReceipt({ paymentMethod: 'PLIN' });
  const plain = computeReceiptLayout(sale);
  const withMedia = computeReceiptLayout({
    ...sale,
    seller: { ...sale.seller, logoDataUrl: 'data:image/png;base64,ZGVtbw==', qrDataUrl: './assets/sample-qr.svg' },
  });

  assert.equal(plain.logo, null);
  assert.equal(plain.qr, null);
  assert.ok(withMedia.height > plain.height);
  const header = withMedia.texts.find(run => run.value === sale.seller.name);
  assert.ok(header.x + header.width <= withMedia.logo.x);
  assert.ok(withMedia.rows[0].top > withMedia.logo.y + withMedia.logo.size);

  const { qr, boxes, texts } = withMedia;
  assert.equal(qr.size, 192);
  assert.equal(qr.x + qr.size / 2, withMedia.width / 2);
  const card = boxes.find(box => box.fill === TEMPLATES.clasico.palette.paymentBackground);
  assert.ok(card.x < qr.x && qr.x + qr.size < card.x + card.width);
  assert.ok(card.y < qr.y && qr.y + qr.size < card.y + card.height);
  assert.deepEqual(texts.filter(run => /^(Yape|Plin)$/.test(run.value)).map(run => run.value), ['Plin']);
});

test('layout applies template descriptors, including premium preview badges', () => {
  const quote = makeReceipt({ type: 'quote', templateId: 'moderno' });
  const modern = computeReceiptLayout(quote);
  const classic = computeReceiptLayout(quote, TEMPLATES.clasico);
  assert.deepEqual(modern, computeReceiptLayout(quote, TEMPLATES.moderno));
  assert.equal(classic.boxes[0].radius, 0);
  assert.ok(modern.boxes[0].radius > 0);
  assert.ok(modern.rows[0].height > classic.rows[0].height);
  assert.ok(modern.boxes.some(box => box.fill === TEMPLATES.moderno.palette.accent));
  assert.equal(modern.texts.find(run => run.value === 'Cotización').color, TEMPLATES.moderno.palette.accentText);
  assert.ok(modern.texts.some(run => run.value === QUOTE_FOOTER));
  assert.ok(!modern.texts.some(run => run.value === 'Vista previa Pro'));

  for (const id of ['boutique-rosa', 'gourmet-oscuro']) {
    const preview = computeReceiptLayout(quote, id);
    const { palette, badgeText } = TEMPLATES[id];
    assert.equal(preview.background, palette.background, id);
    assert.equal(preview.boxes[0].stroke, palette.border, id);
    assert.equal(preview.texts.find(run => run.value === badgeText).color, palette.accentText, id);
  }
});

test('sanitizeFilename creates a portable PNG name from document numbers and seller labels', () => {
  assert.equal(sanitizeFilename('NV-2026-0007'), 'NV-2026-0007.png');
  assert.equal(sanitizeFilename('  ../Cotización: Niño / Café.PNG  '), 'Cotizacion-Nino-Cafe.png');
  assert.equal(sanitizeFilename(`${'a'.repeat(79)} / b`), `${'a'.repeat(79)}.png`);
});

test('sanitizeFilename falls back for empty and reserved names', () => {
  for (const label of [undefined, '.../🍞', 'Con.PNG', 'lpt1']) {
    assert.equal(sanitizeFilename(label), 'documento.png', String(label));
  }
});

test('WhatsApp sale summary formats the document, items, adjustments, and payment in Spanish', () => {
  const sale = makeReceipt({
    seller: { name: 'Bodega\n Demo' },
    customer: { name: 'Cliente\t Demo' },
    items: [{ name: 'Pan\r\n integral', quantity: 2, unitPrice: 10 }, { quantity: 1, unitPrice: 5 }],
    discount: { type: 'fixed', value: 5 },
    taxMode: 'excluded',
    delivery: 3,
    paymentMethod: 'Yape\n / Plin',
  });

  assert.equal(buildWhatsAppSummary(sale).replace(/\u00a0/g, ' '), [
    'Nota de Venta NV-2026-0007',
    'Bodega Demo',
    'Fecha: 09/07/2026',
    'Cliente: Cliente Demo',
    '',
    '• 2 × Pan integral — S/ 20.00',
    '• 1 × Producto — S/ 5.00',
    '',
    'Subtotal: S/ 25.00',
    'Descuento: −S/ 5.00',
    'IGV (18 %): S/ 3.60',
    'Delivery: S/ 3.00',
    'Total: S/ 26.60',
    'Forma de pago: Yape / Plin',
    '',
    SALE_FOOTER,
  ].join('\n'));
});

test('WhatsApp draft quote uses whole COP amounts and omits empty details', () => {
  const quote = makeReceipt({
    type: 'quote', sequence: null, currency: 'COP', seller: {},
    items: [{ name: 'Pan', quantity: 2, unitPrice: 617 }],
  });

  assert.equal(buildWhatsAppSummary(quote).replace(/\$[ \u00a0]*/g, '$'), [
    'Cotización (borrador)',
    'Fecha: 09/07/2026',
    '',
    '• 2 × Pan — $1.234',
    '',
    'Subtotal: $1.234',
    'Total: $1.234',
    '',
    QUOTE_FOOTER,
  ].join('\n'));
});

test('WhatsApp summary labels included IGV without increasing the total', () => {
  const sale = makeReceipt({
    taxMode: 'included',
    items: [{ name: 'Pan', quantity: 1, unitPrice: 11.8 }],
  });
  assert.deepEqual(buildWhatsAppSummary(sale).split('\n')
    .filter(line => /^(IGV|Total)/.test(line)).map(line => line.replace(/\u00a0/g, ' ')), [
    'IGV incluido (18 %): S/ 1.80',
    'Total: S/ 11.80',
  ]);
});
