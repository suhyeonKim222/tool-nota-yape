import { formatCurrency, toMinorUnits } from '../core/currencies.js';

export function bindCatalogView({ store, getCurrency, onAdd, onStoreChange }) {
  const form = document.querySelector('#catalog-form');
  const list = document.querySelector('#catalog-items');
  const empty = document.querySelector('#catalog-empty');
  const nameField = form.elements.namedItem('name');
  const priceField = form.elements.namedItem('unitPrice');
  const saveButton = document.querySelector('#save-product');

  function refresh() {
    const activeCurrency = getCurrency();
    const rows = [];
    for (const product of store.getCatalog()) {
      const currency = product.currency ?? activeCurrency;
      let price;
      try {
        price = formatCurrency(toMinorUnits(product.unitPrice, currency), currency);
      } catch {
        continue;
      }
      const row = document.createElement('li');
      const label = document.createElement('span');
      label.textContent = `${product.name} — ${price} (${currency})`;
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'button-secondary';
      add.textContent = 'Agregar';
      add.setAttribute('aria-label', `Agregar ${product.name} al documento`);
      add.disabled = currency !== activeCurrency;
      if (add.disabled) add.title = 'Selecciona la moneda del producto en el documento.';
      add.addEventListener('click', () => onAdd(product));
      row.append(label, add);
      rows.push(row);
    }
    list.replaceChildren(...rows);
    list.hidden = !rows.length;
    empty.hidden = !!rows.length;
    saveButton.textContent = `Guardar producto en ${activeCurrency}`;
  }

  function saveProduct(event) {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const currency = getCurrency();
    const name = nameField.value.trim();
    const unitPrice = priceField.value.trim();
    if (!name) {
      nameField.setCustomValidity('Escribe el nombre del producto.');
      nameField.reportValidity();
      return;
    }
    try {
      if (unitPrice.startsWith('-')) throw new RangeError('Negative price');
      toMinorUnits(unitPrice, currency);
    } catch {
      priceField.setCustomValidity('Ingresa un precio válido mayor o igual a cero.');
      priceField.reportValidity();
      return;
    }

    const id = globalThis.crypto.randomUUID?.() ??
      Array.from(globalThis.crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16).padStart(8, '0')).join('');
    store.saveProduct({ id, name, unitPrice, currency });
    form.reset();
    refresh();
    onStoreChange();
    nameField.focus();
  }

  form.addEventListener('submit', saveProduct);
  for (const field of [nameField, priceField]) {
    field.addEventListener('input', () => field.setCustomValidity(''));
  }
  refresh();
  return { refresh };
}
