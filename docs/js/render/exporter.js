import { formatCurrency } from '../core/currencies.js';
import { DOCUMENT_TYPES, formatLatamDate } from '../core/receipt.js';

const PNG_TYPE = 'image/png';

/** Convert a document number or label into a portable PNG filename. */
export function sanitizeFilename(label) {
  const stem = String(label ?? '').trim().replace(/\.png$/i, '')
    .normalize('NFKD').replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/gi, '-').replace(/^-+/, '').slice(0, 80).replace(/-+$/, '');
  const reserved = /^(?:CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])$/i.test(stem);
  return `${!stem || reserved ? 'documento' : stem}.png`;
}

function receiptFilename(receipt) {
  return sanitizeFilename(receipt.number ?? `${DOCUMENT_TYPES[receipt.type].prefix}-borrador`);
}

function singleLine(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

/** Build a Spanish plain-text message from a normalized receipt. */
export function buildWhatsAppSummary(receipt) {
  const { seller, customer, items, totals, currency, decimals } = receipt;
  const { title, disclaimer } = DOCUMENT_TYPES[receipt.type];
  const money = amount => formatCurrency(amount, currency, { decimals });
  const sellerName = singleLine(seller.name);
  const customerName = singleLine(customer.name);
  const paymentMethod = singleLine(receipt.paymentMethod);
  const lines = [`${title} ${receipt.number ?? '(borrador)'}`];

  if (sellerName) lines.push(sellerName);
  lines.push(`Fecha: ${formatLatamDate(receipt.date)}`);
  if (customerName) lines.push(`Cliente: ${customerName}`);
  lines.push('');
  items.forEach((item, index) => {
    const name = singleLine(item.name) || 'Producto';
    lines.push(`• ${item.quantity} × ${name} — ${money(totals.lineTotals[index])}`);
  });
  lines.push('', `Subtotal: ${money(totals.subtotal)}`);
  if (totals.discountAmount) lines.push(`Descuento: −${money(totals.discountAmount)}`);
  if (receipt.taxMode !== 'none') {
    const taxLabel = receipt.taxMode === 'included' ? 'IGV incluido' : 'IGV';
    lines.push(`${taxLabel} (${receipt.taxRate} %): ${money(totals.taxAmount)}`);
  }
  if (totals.delivery) lines.push(`Delivery: ${money(totals.delivery)}`);
  lines.push(`Total: ${money(totals.total)}`);
  if (paymentMethod) lines.push(`Forma de pago: ${paymentMethod}`);
  lines.push('', disclaimer);
  return lines.join('\n');
}

/** Encode a rendered canvas. Prepare the blob before the share button is pressed. */
export function canvasToPngBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob?.size) resolve(blob);
      else reject(new Error('No se pudo generar la imagen PNG.'));
    }, PNG_TYPE);
  });
}

function downloadBlob(blob, filename) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  try {
    link.href = url;
    link.download = filename;
    link.hidden = true;
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    // Give the browser time to start reading the download URL after the click.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export async function downloadReceiptPng(canvas, receipt) {
  const filename = receiptFilename(receipt);
  downloadBlob(await canvasToPngBlob(canvas), filename);
}

/** Call directly from a user click. A download result includes text for a copy action. */
export async function shareReceipt(pngBlob, receipt) {
  const filename = receiptFilename(receipt);
  const text = buildWhatsAppSummary(receipt);
  const nav = globalThis.navigator;

  if (typeof nav?.share === 'function' && typeof nav.canShare === 'function' &&
      typeof globalThis.File === 'function') {
    try {
      const files = [new File([pngBlob], filename, { type: PNG_TYPE })];
      if (nav.canShare({ files })) {
        await nav.share({ files, title: DOCUMENT_TYPES[receipt.type].title, text });
        return { status: 'shared' };
      }
    } catch (error) {
      if (error?.name === 'AbortError') return { status: 'cancelled' };
    }
  }

  downloadBlob(pngBlob, filename);
  return { status: 'downloaded', text };
}

/** Fill the dedicated print container from the active receipt canvas and open print. */
export function printReceipt(canvas, printContainer) {
  const { ownerDocument } = printContainer;
  const snapshot = ownerDocument.createElement('canvas');
  snapshot.width = canvas.width;
  snapshot.height = canvas.height;
  const context = snapshot.getContext('2d');
  if (!context) throw new Error('No se pudo preparar el documento para imprimir.');
  context.drawImage(canvas, 0, 0);
  printContainer.replaceChildren(snapshot);
  ownerDocument.defaultView.print();
}
