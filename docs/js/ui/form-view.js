import { formatLatamDate, normalizeReceipt } from '../core/receipt.js';
import { TEMPLATES } from '../core/templates.js';
import { compressLogo, compressQr } from '../storage/image-compress.js';

const PROFILE_FIELDS = {
  sellerName: 'name', sellerPhone: 'phone', sellerAddress: 'address', paymentMethod: 'paymentMethod',
};
const DEMO_QR = './assets/sample-qr.svg';

export function todayInLima() {
  return formatLatamDate(new Date()).split('/').reverse().join('-');
}

export function bindFormView({ store, onChange, onStoreChange }) {
  const form = document.querySelector('#receipt-form');
  const field = name => form.elements.namedItem(name);
  const items = document.querySelector('#receipt-items');
  const rowTemplate = items.firstElementChild.cloneNode(true);
  const status = document.querySelector('#form-status');
  const template = field('templateId');
  const media = [
    { input: field('logo'), key: 'logoDataUrl', remove: document.querySelector('#remove-logo'), compress: compressLogo },
    { input: field('paymentQr'), key: 'qrDataUrl', remove: document.querySelector('#remove-qr'), compress: compressQr },
  ];
  let images = {};
  let issued;
  let historicalPrecision;
  let temporarySeller = false;

  function showStatus(message = '') {
    status.textContent = message;
    status.hidden = !message;
  }

  function edit() {
    issued = undefined;
    onChange();
  }

  function makeRow({ name = '', quantity = 1, unitPrice = '' } = {}) {
    const row = rowTemplate.cloneNode(true);
    row.querySelector('[name=itemName]').value = name;
    row.querySelector('[name=quantity]').value = quantity;
    row.querySelector('[name=unitPrice]').value = unitPrice;
    return row;
  }

  function addItem(item) {
    const firstRow = items.firstElementChild;
    const row = makeRow(item);
    if (item && items.children.length === 1 && !firstRow.querySelector('[name=itemName]').value.trim() &&
        !firstRow.querySelector('[name=unitPrice]').value.trim()) {
      firstRow.replaceWith(row);
    } else {
      items.append(row);
    }
    edit();
    return row;
  }

  function setSeller(seller = {}, paymentMethod = '') {
    for (const [name, key] of Object.entries(PROFILE_FIELDS)) {
      field(name).value = name === 'paymentMethod' ? paymentMethod : seller[key] ?? '';
    }
    images = {};
    for (const entry of media) {
      images[entry.key] = seller[entry.key] ?? '';
      entry.remove.hidden = !images[entry.key];
      entry.input.value = '';
      entry.pending = undefined;
    }
  }

  function setTemplate(id) {
    template.value = Object.hasOwn(TEMPLATES, id) ? id : 'clasico';
  }

  function load(receipt) {
    temporarySeller = true;
    issued = receipt.sequence == null ? undefined : receipt.sequence;
    historicalPrecision = { currency: receipt.currency, decimals: receipt.decimals };
    for (const name of ['type', 'date', 'currency', 'taxMode', 'taxRate', 'delivery', 'status', 'notes']) {
      field(name).value = receipt[name];
    }
    field('customerName').value = receipt.customer.name ?? '';
    field('discountType').value = receipt.discount.type;
    field('discountValue').value = receipt.discount.value ?? 0;
    setSeller(receipt.seller, receipt.paymentMethod);
    setTemplate(receipt.templateId);
    items.replaceChildren(...receipt.items.map(makeRow));
    onChange();
  }

  function readReceipt() {
    const type = field('type').value;
    const currency = field('currency').value;
    const lines = Array.from(items.children, row => ({
      name: row.querySelector('[name=itemName]').value.trim(),
      quantity: row.querySelector('[name=quantity]').valueAsNumber,
      unitPrice: row.querySelector('[name=unitPrice]').value.trim(),
    }));
    if (lines.every(item => !item.name && !item.unitPrice)) return null;
    if (lines.some(item => !item.name || !item.unitPrice)) throw new Error('Incomplete item');
    const discountType = field('discountType').value;
    const taxMode = field('taxMode').value;
    return normalizeReceipt({
      type, currency, date: field('date').value, sequence: issued,
      decimals: historicalPrecision?.currency === currency ? historicalPrecision.decimals : undefined,
      seller: {
        name: field('sellerName').value.trim(),
        phone: field('sellerPhone').value.trim(),
        address: field('sellerAddress').value.trim(),
        ...images,
      },
      customer: { name: field('customerName').value.trim() },
      items: lines,
      discount: { type: discountType, value: discountType === 'none' ? 0 : field('discountValue').value.trim() || 0 },
      delivery: field('delivery').value.trim() || 0,
      taxMode,
      taxRate: taxMode === 'none' ? 18 : field('taxRate').value || 18,
      status: field('status').value,
      notes: field('notes').value,
      paymentMethod: field('paymentMethod').value,
      templateId: template.value,
    });
  }

  function persistProfileField(key, value) {
    if (!temporarySeller) store.setProfile({ ...store.getProfile(), [key]: value });
  }

  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', event => {
    if (event.target.type === 'file') return;
    edit();
  });
  form.addEventListener('change', event => {
    const key = PROFILE_FIELDS[event.target.name];
    if (!Object.hasOwn(PROFILE_FIELDS, event.target.name)) return;
    persistProfileField(key, event.target.value.trim());
    onStoreChange();
  });
  template.addEventListener('change', () => {
    store.setPreferences({ templateId: template.value });
    onChange();
  });

  document.querySelector('#add-item').addEventListener('click', () => {
    addItem().querySelector('[name=itemName]').focus();
  });
  items.addEventListener('click', event => {
    const button = event.target.closest('.remove-item');
    if (!button) return;
    button.closest('.item-row').remove();
    if (!items.children.length) items.append(makeRow());
    edit();
  });

  for (const entry of media) {
    const { input, key, remove, compress } = entry;
    function setImage(value) {
      images[key] = value;
      remove.hidden = !value;
      persistProfileField(key, value);
      edit();
    }
    input.addEventListener('change', async () => {
      const file = input.files[0];
      if (!file) return;
      const request = Symbol();
      entry.pending = request;
      showStatus('Procesando imagen…');
      onChange();
      try {
        const dataUrl = await compress(file);
        if (entry.pending !== request) return;
        setImage(dataUrl);
        showStatus(key === 'qrDataUrl' && !field('paymentMethod').value
          ? 'QR listo. Puedes indicar si es de Yape o Plin.'
          : 'Imagen lista.');
      } catch (error) {
        if (entry.pending === request) showStatus(error.message);
      } finally {
        if (entry.pending === request) {
          entry.pending = undefined;
          input.value = '';
          onChange();
        }
      }
    });
    remove.addEventListener('click', () => {
      entry.pending = undefined;
      input.value = '';
      setImage('');
      showStatus();
    });
  }

  document.querySelector('#load-demo').addEventListener('click', () => {
    load({
      type: 'sale', date: todayInLima(), currency: 'PEN', taxMode: 'none', taxRate: 18,
      delivery: 5, status: 'Pendiente', notes: 'Ejemplo de venta. QR de demostración.',
      customer: { name: 'Cliente de ejemplo' }, discount: { type: 'none' },
      seller: { name: 'Bodega de ejemplo', qrDataUrl: DEMO_QR },
      templateId: 'moderno', paymentMethod: 'Yape',
      items: [
        { name: 'Caja de alfajores', quantity: 2, unitPrice: '15.00' },
        { name: 'Brownie de chocolate', quantity: 1, unitPrice: '8.50' },
      ],
    });
    showStatus('Ejemplo cargado.');
  });

  const profile = store.getProfile();
  setSeller(profile, profile.paymentMethod);
  field('date').value = todayInLima();
  setTemplate(store.getPreferences().templateId);

  return {
    readReceipt,
    loadHistory(receipt) {
      load(receipt);
      showStatus('Documento cargado. Si editas sus datos, podrás guardarlo como un documento nuevo.');
      field('type').focus();
    },
    addItem,
    get type() { return field('type').value; },
    get currency() { return field('currency').value; },
    get uploading() { return media.some(entry => entry.pending); },
    markSaved(sequence) {
      issued = sequence;
      onChange();
    },
  };
}
