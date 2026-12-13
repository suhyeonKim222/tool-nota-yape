import { formatCurrency } from '../core/currencies.js';
import { exportHistoryCsv } from '../core/csv.js';
import { formatLatamDate, normalizeReceipt } from '../core/receipt.js';
import { todayInLima } from './form-view.js';

function downloadCsv(csv, month) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  link.href = url;
  link.download = `ventas-${month}.csv`;
  link.hidden = true;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function bindHistoryView({ store, onLoad, onStoreChange }) {
  const month = document.querySelector('#history-month');
  const clear = document.querySelector('#clear-history-filter');
  const exportCsv = document.querySelector('#export-csv');
  const list = document.querySelector('#history-items');
  const empty = document.querySelector('#history-empty');
  let receipts = [];
  let exportMonth;

  function refresh() {
    receipts = [];
    const rows = [];
    for (const saved of store.getHistory()) {
      let receipt;
      try {
        receipt = normalizeReceipt(saved);
        if (!receipt.number) continue;
      } catch {
        continue;
      }
      receipts.push(receipt);
      if (month.value && !receipt.date.startsWith(month.value + '-')) continue;

      const row = document.createElement('li');
      const label = document.createElement('span');
      const total = formatCurrency(receipt.totals.total, receipt.currency, { decimals: receipt.decimals });
      label.textContent = [receipt.number, formatLatamDate(receipt.date), receipt.customer.name, total]
        .filter(Boolean).join(' · ');
      const load = document.createElement('button');
      load.type = 'button';
      load.className = 'button-secondary';
      load.textContent = 'Cargar';
      load.setAttribute('aria-label', `Cargar ${receipt.number}`);
      load.addEventListener('click', () => onLoad(receipt));
      row.append(label, load);
      rows.push(row);
    }
    list.replaceChildren(...rows);
    list.hidden = !rows.length;
    empty.hidden = !!rows.length;
    empty.textContent = month.value
      ? 'No tienes documentos guardados para este mes.'
      : 'Aún no tienes documentos guardados.';
    clear.disabled = !month.value;
    exportMonth = month.value || todayInLima().slice(0, 7);
    exportCsv.textContent = `Exportar ventas a CSV (${exportMonth})`;
    exportCsv.disabled = !receipts.some(receipt =>
      receipt.type === 'sale' && receipt.date.startsWith(exportMonth + '-'));
    onStoreChange();
  }

  month.addEventListener('input', refresh);
  clear.addEventListener('click', () => {
    month.value = '';
    refresh();
  });
  exportCsv.addEventListener('click', () => {
    refresh();
    if (!exportCsv.disabled) {
      downloadCsv(exportHistoryCsv(receipts, { month: exportMonth, type: 'sale' }), exportMonth);
    }
  });

  refresh();
  return { refresh };
}
