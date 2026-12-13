import { formatCurrency } from '../core/currencies.js';
import { DOCUMENT_TYPES, formatLatamDate } from '../core/receipt.js';
import { TEMPLATES } from '../core/templates.js';

const WIDTH = 540;
const SCALE = 2;
const LEFT = 32;
const RIGHT = WIDTH - LEFT;
const CONTENT = RIGHT - LEFT;
const PRIVACY = 'Tus ventas, logo y código QR se guardan solo en tu dispositivo.';

// Estimate glyph advances without a browser. Canvas uses the same line breaks
// and caps each run at its column width even when system fonts differ.
export function wrapText(text, width, size) {
  const lines = [];
  for (const paragraph of text.split(/\r\n?|\n/)) {
    let line = '';
    let used = 0;
    for (const word of paragraph.trim().split(/\s+/)) {
      const letters = Array.from(word);
      const advances = letters.map(c => size * (
        /[ilI.,'!|]/.test(c) ? 0.32 : /[a-záéíóúñü0-9]/.test(c) ? 0.58 : 1
      ));
      const gap = size * 0.33;
      if (line && used + gap + advances.reduce((a, b) => a + b, 0) > width) {
        lines.push(line);
        line = '';
        used = 0;
      }
      if (line) {
        line += ' ';
        used += gap;
      }
      letters.forEach((letter, i) => {
        if (line && used + advances[i] > width) {
          lines.push(line);
          line = '';
          used = 0;
        }
        line += letter;
        used += advances[i];
      });
    }
    lines.push(line);
  }
  return lines;
}

/** Plan a normalized receipt in logical pixels. No canvas or image decoding required. */
export function computeReceiptLayout(receipt, template = receipt.templateId) {
  const skin = typeof template === 'string' ? TEMPLATES[template] : template;
  const { palette: p, headerStyle, borderStyle, badgeText } = skin;
  const band = headerStyle === 'accent-band';
  const radius = borderStyle === 'rounded' ? 16 : 0;
  const { seller, customer, totals, currency, decimals } = receipt;
  const doc = DOCUMENT_TYPES[receipt.type];
  const money = amount => formatCurrency(amount, currency, { decimals });
  const boxes = [];
  const texts = [];
  const rows = [];
  let y = 32;

  function text(value, x, top, width, size, color = p.text, bold = false, align = 'left') {
    texts.push({ value, x, top, width, size, color, bold, align });
  }
  function block(value, size, color = p.text, bold = false, width = CONTENT, center = false) {
    if (!value) return;
    for (const line of wrapText(String(value), width, size)) {
      text(line, center ? WIDTH / 2 : LEFT, y, width, size, color, bold, center ? 'center' : 'left');
      y += size + 6;
    }
  }
  function rule() {
    boxes.push({ x: LEFT, y, width: CONTENT, height: 1, fill: p.border });
    y++;
  }

  const headerColor = band ? p.accentText : p.text;
  const logo = seller.logoDataUrl ? { x: RIGHT - 76, y, size: 76 } : null;
  const headerWidth = CONTENT - (logo ? 92 : 0);
  block(seller.name, 24, headerColor, true, headerWidth);
  block(seller.phone, 15, headerColor, false, headerWidth);
  block(seller.address, 15, headerColor, false, headerWidth);
  block(doc.title, 21, headerColor, true, headerWidth);
  if (skin.previewOnly) block(badgeText, 15, headerColor, true, headerWidth);
  if (logo) y = Math.max(y, logo.y + logo.size);
  y += 14;
  if (band) boxes.push({ x: 12, y: 12, width: WIDTH - 24, height: y - 12, radius, fill: p.accent });
  else rule();

  y += 16;
  text(receipt.number ?? 'Borrador', LEFT, y, 320, 17, p.text, true);
  text(formatLatamDate(receipt.date), RIGHT, y, 140, 16, p.muted, false, 'right');
  y += 28;
  if (customer.name) block(`Cliente: ${customer.name}`, 16);
  if (receipt.status) block(`Estado: ${receipt.status}`, 16);
  y += 12;
  text('Detalle', LEFT, y, 280, 15, p.muted, true);
  text('Importe', RIGHT, y, 180, 15, p.muted, true, 'right');
  y += 23;
  rule();

  const padding = band ? 14 : 8;
  receipt.items.forEach((item, index) => {
    const top = y;
    y += padding;
    const lines = wrapText(item.name || 'Producto', 286, 18);
    const amount = totals.lineTotals[index];
    text(money(amount), RIGHT, y, 174, 18, p.text, true, 'right');
    for (const line of lines) {
      text(line, LEFT, y, 286, 18, p.text, true);
      y += 23;
    }
    text(`${item.quantity} × ${money(amount / item.quantity)}`, LEFT, y, CONTENT, 16, p.muted);
    y += 20 + padding;
    rows.push({ top, height: y - top, lines });
    rule();
  });

  function summary(label, value, total = false) {
    const size = total ? 24 : 17;
    text(label, LEFT, y, 210, size, p.text, total);
    text(value, RIGHT, y, 250, size, total ? p.accent : p.text, true, 'right');
    y += size + 10;
  }
  y += 16;
  summary('Subtotal', money(totals.subtotal));
  if (totals.discountAmount) summary('Descuento', '−' + money(totals.discountAmount));
  if (receipt.taxMode !== 'none') {
    const label = receipt.taxMode === 'included' ? 'IGV incluido' : 'IGV';
    summary(`${label} (${receipt.taxRate} %)`, money(totals.taxAmount));
  }
  if (totals.delivery) summary('Delivery', money(totals.delivery));
  y += 4;
  summary('Total', money(totals.total), true);
  if (receipt.paymentMethod) block(`Forma de pago: ${receipt.paymentMethod}`, 16);
  if (receipt.notes) {
    y += 10;
    block(receipt.notes, 16);
  }

  let qr = null;
  if (seller.qrDataUrl) {
    y += 14;
    boxes.push({ x: LEFT, y, width: CONTENT, height: 284, radius, fill: p.paymentBackground });
    const methods = ['Yape', 'Plin'].filter(method => receipt.paymentMethod.toLowerCase().includes(method.toLowerCase()));
    if (!methods.length) methods.push('Yape', 'Plin');
    methods.forEach((method, index) => {
      const x = WIDTH / 2 + (index - methods.length / 2) * 96 + 4;
      boxes.push({ x, y: y + 12, width: 88, height: 30, radius: radius / 2, fill: p[method.toLowerCase()] });
      text(method, x + 44, y + 19, 80, 16, method === 'Yape' ? '#fff' : '#111', true, 'center');
    });
    qr = { x: WIDTH / 2 - 96, y: y + 66, size: 192 };
    boxes.push({ x: qr.x - 14, y: qr.y - 14, width: 220, height: 220, fill: '#fff' });
    y += 284;
  }

  y += 18;
  rule();
  y += 16;
  block(doc.disclaimer, 15, p.text, true, CONTENT, true);
  y += 5;
  block(PRIVACY, 14, p.muted, false, CONTENT, true);
  const height = y + 26;
  boxes.unshift({ x: 12, y: 12, width: WIDTH - 24, height: height - 24, radius, stroke: p.border });
  return { width: WIDTH, height, scale: SCALE, background: p.background, boxes, texts, rows, logo, qr };
}

async function decodeImage(source) {
  if (!source) return null;
  if (!/^data:image\/(png|webp|jpeg);base64,/i.test(source) && source !== './assets/sample-qr.svg') {
    throw new TypeError('Imagen local no válida.');
  }
  const image = new Image();
  image.src = source;
  await image.decode();
  return image;
}

function drawImage(ctx, image, slot, smooth) {
  const ratio = slot.size / Math.max(image.naturalWidth, image.naturalHeight);
  const width = Math.round(image.naturalWidth * ratio);
  const height = Math.round(image.naturalHeight * ratio);
  ctx.imageSmoothingEnabled = smooth;
  ctx.drawImage(image, slot.x + (slot.size - width) / 2, slot.y + (slot.size - height) / 2, width, height);
}

/** Return a PNG-ready canvas. Seller images use compressed logoDataUrl and qrDataUrl fields. */
export async function renderReceiptCanvas(receipt, template, canvas = document.createElement('canvas')) {
  const plan = computeReceiptLayout(receipt, template);
  const [logo, qr] = await Promise.all([
    decodeImage(receipt.seller.logoDataUrl), decodeImage(receipt.seller.qrDataUrl),
  ]);
  canvas.width = plan.width * plan.scale;
  canvas.height = plan.height * plan.scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo generar el documento.');
  ctx.scale(plan.scale, plan.scale);
  ctx.fillStyle = plan.background;
  ctx.fillRect(0, 0, plan.width, plan.height);
  for (const box of plan.boxes) {
    ctx.beginPath();
    if (box.radius) ctx.roundRect(box.x, box.y, box.width, box.height, box.radius);
    else ctx.rect(box.x, box.y, box.width, box.height);
    if (box.fill) {
      ctx.fillStyle = box.fill;
      ctx.fill();
    } else {
      ctx.strokeStyle = box.stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.textBaseline = 'top';
  for (const run of plan.texts) {
    ctx.font = `${run.bold ? 700 : 400} ${run.size}px Arial, sans-serif`;
    ctx.fillStyle = run.color;
    ctx.textAlign = run.align;
    ctx.fillText(run.value, run.x, run.top, run.width);
  }
  if (logo) drawImage(ctx, logo, plan.logo, true);
  if (qr) drawImage(ctx, qr, plan.qr, false);
  return canvas;
}
