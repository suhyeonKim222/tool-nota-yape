import { formatCurrency } from './core/currencies.js';
import { DOCUMENT_TYPES, formatDocumentNumber, nextDocumentSequence } from './core/receipt.js';
import { TEMPLATES } from './core/templates.js';
import { renderReceiptCanvas } from './render/canvas-renderer.js';
import { canvasToPngBlob, downloadReceiptPng, printReceipt, shareReceipt } from './render/exporter.js';
import { createStore, STORAGE_KEY } from './storage/store.js';
import { bindCatalogView } from './ui/catalog-view.js';
import { bindFormView } from './ui/form-view.js';
import { bindHistoryView } from './ui/history-view.js';

const find = id => document.getElementById(id);
const store = createStore();
const canvas = find('receipt-canvas');
const placeholder = find('preview-placeholder');
const exportStatus = find('export-status');
const storageNotice = find('storage-notice');
const share = find('share-receipt');
const download = find('download-png');
const print = find('print-pdf');
const save = find('save-receipt');
const copy = find('copy-summary');
let active;
let renderVersion = 0;
let catalogCurrency;
let summaryField;
let copyText = '';

function showStorageNotice() {
  storageNotice.textContent = store.notice;
  storageNotice.hidden = !store.notice;
}

const form = bindFormView({ store, onChange: refreshPreview, onStoreChange: showStorageNotice });
const catalog = bindCatalogView({
  store,
  getCurrency: () => form.currency,
  onAdd: item => {
    form.addItem(item).querySelector('[name=quantity]').focus();
  },
  onStoreChange: showStorageNotice,
});
catalogCurrency = form.currency;
const history = bindHistoryView({
  store,
  onLoad: form.loadHistory,
  onStoreChange: showStorageNotice,
});

function showExportStatus(message = '') {
  exportStatus.textContent = message;
  exportStatus.hidden = !message;
}

function setActions({ exports = false, saveReady = false } = {}) {
  share.disabled = true;
  download.disabled = print.disabled = !exports;
  save.disabled = !saveReady;
}

function showTotals(receipt) {
  const { totals = {}, currency = form.currency, decimals, taxMode = 'none' } = receipt ?? {};
  const money = amount => formatCurrency(amount ?? 0, currency, { decimals });
  find('receipt-subtotal').textContent = money(totals.subtotal);
  find('receipt-total').textContent = money(totals.total);
  find('receipt-discount').textContent = '−' + money(totals.discountAmount);
  find('receipt-tax').textContent = money(totals.taxAmount);
  find('receipt-delivery').textContent = money(totals.delivery);
  find('discount-total-row').hidden = !totals.discountAmount;
  find('tax-total-row').hidden = taxMode === 'none';
  find('delivery-total-row').hidden = !totals.delivery;
  find('tax-total-label').textContent = taxMode === 'included' ? 'IGV incluido' : 'IGV';
}

async function refreshPreview() {
  const version = ++renderVersion;
  active = undefined;
  copyText = '';
  copy.hidden = true;
  summaryField?.remove();
  summaryField = undefined;
  setActions();
  showExportStatus();
  showStorageNotice();
  if (catalogCurrency !== form.currency) {
    catalogCurrency = form.currency;
    catalog.refresh();
    showStorageNotice();
  }
  find('document-disclaimer').textContent = DOCUMENT_TYPES[form.type].disclaimer;

  let receipt;
  let hint = 'Agrega un producto o servicio para ver tu documento.';
  try {
    receipt = form.readReceipt();
  } catch {
    hint = 'Revisa la fecha, los productos y los montos para ver tu documento.';
  }
  showTotals(receipt);
  if (!receipt || form.uploading) {
    canvas.hidden = true;
    placeholder.hidden = false;
    placeholder.textContent = form.uploading ? 'Procesando imagen…' : hint;
    return;
  }

  if (canvas.hidden) placeholder.textContent = 'Preparando vista previa…';
  const template = TEMPLATES[receipt.templateId];
  let rendered;
  try {
    rendered = await renderReceiptCanvas(receipt, template);
  } catch {
    if (version !== renderVersion) return;
    canvas.hidden = true;
    placeholder.hidden = false;
    placeholder.textContent = 'No se pudo generar la vista previa. Revisa el logo y el QR.';
    return;
  }
  if (version !== renderVersion) return;

  canvas.width = rendered.width;
  canvas.height = rendered.height;
  canvas.getContext('2d').drawImage(rendered, 0, 0);
  canvas.hidden = false;
  placeholder.hidden = true;
  active = { receipt, canvas: rendered };
  if (template.previewOnly) return;

  setActions({ exports: true, saveReady: receipt.sequence === null });
  try {
    const png = await canvasToPngBlob(rendered);
    if (version !== renderVersion) return;
    active.png = png;
    share.disabled = false;
  } catch {
    if (version === renderVersion) showExportStatus('No se pudo preparar el PNG para compartir.');
  }
}

save.addEventListener('click', () => {
  const { receipt } = active;
  try {
    const year = Number(receipt.date.slice(0, 4));
    const sequence = nextDocumentSequence(store.getSequence(receipt.type, year));
    const number = formatDocumentNumber(receipt.type, year, sequence);
    store.saveReceipt({ ...receipt, sequence, number });
    history.refresh();
    form.markSaved(sequence);
    showExportStatus(`Documento ${number} guardado en el historial.`);
  } catch {
    showStorageNotice();
    showExportStatus('No se pudo guardar el documento.');
  }
});

download.addEventListener('click', async () => {
  const snapshot = active;
  try {
    await downloadReceiptPng(snapshot.canvas, snapshot.receipt);
    if (snapshot === active) showExportStatus('PNG listo para descargar.');
  } catch {
    if (snapshot === active) showExportStatus('No se pudo descargar el PNG.');
  }
});

share.addEventListener('click', async () => {
  const snapshot = active;
  share.disabled = true;
  try {
    const result = await shareReceipt(snapshot.png, snapshot.receipt);
    if (snapshot !== active) return;
    if (result.status === 'downloaded') {
      copyText = result.text;
      copy.hidden = false;
      showExportStatus('Se descargó el PNG. Copia el mensaje para enviarlo junto con la imagen.');
    } else {
      showExportStatus(result.status === 'shared' ? 'Documento compartido.' : '');
    }
  } catch {
    if (snapshot === active) showExportStatus('No se pudo compartir el documento.');
  } finally {
    if (snapshot === active) share.disabled = false;
  }
});

copy.addEventListener('click', async () => {
  const text = copyText;
  try {
    await navigator.clipboard.writeText(text);
    if (text === copyText) showExportStatus('Mensaje copiado.');
  } catch {
    if (text !== copyText) return;
    if (!summaryField) {
      summaryField = document.createElement('textarea');
      summaryField.readOnly = true;
      summaryField.rows = 4;
      summaryField.value = text;
      summaryField.setAttribute('aria-label', 'Mensaje para WhatsApp');
      exportStatus.after(summaryField);
    }
    summaryField.focus();
    summaryField.select();
    showExportStatus('Copia el texto seleccionado para pegarlo en WhatsApp.');
  }
});

print.addEventListener('click', () => {
  try {
    printReceipt(active.canvas, find('print-receipt'));
  } catch {
    showExportStatus('No se pudo preparar el documento para imprimir.');
  }
});

window.addEventListener('storage', event => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  catalog.refresh();
  history.refresh();
});

refreshPreview();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error => {
    console.warn('No se pudo activar el modo sin conexión.', error);
  });
}
