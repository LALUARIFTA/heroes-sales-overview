import { appData, uiState } from '../data/store.js';
import { CATEGORIES } from '../data/constants.js';
import { escapeHTML, formatCurrency, formatDate, formatNumber, getCategoryMeta, getStatusBadge } from '../lib/format.js';
import { actions, renderIcons } from '../lib/ui.js';

function sortIcon(tableKey, col) {
  const st = uiState.tables[tableKey];
  if (st.sortBy !== col) return `<i data-lucide="chevrons-up-down" class="w-3 h-3 text-slate-300 inline ml-1"></i>`;
  return st.sortDir === 'asc'
    ? `<i data-lucide="chevron-up" class="w-3.5 h-3.5 text-primary-600 inline ml-1"></i>`
    : `<i data-lucide="chevron-down" class="w-3.5 h-3.5 text-primary-600 inline ml-1"></i>`;
}

export function setTableSort(tableKey, col) {
  const st = uiState.tables[tableKey];
  if (st.sortBy === col) {
    st.sortDir = st.sortDir === 'asc' ? 'desc' : 'asc';
  } else {
    st.sortBy = col;
    st.sortDir = 'asc';
  }
  refreshActiveTable(tableKey);
}

export function setTableSearch(tableKey, input) {
  const { value, selectionStart, selectionEnd } = input;
  uiState.tables[tableKey].search = value;
  uiState.tables[tableKey].page = 1;
  refreshActiveTable(tableKey);

  const nextInput = document.querySelector(`[data-table-search="${tableKey}"]`);
  nextInput.focus({ preventScroll: true });
  nextInput.setSelectionRange(selectionStart, selectionEnd);
}

export function setTableFilter(tableKey, field, val) {
  uiState.tables[tableKey][field] = val;
  uiState.tables[tableKey].page = 1;
  refreshActiveTable(tableKey);
}

export function setTablePage(tableKey, page) {
  uiState.tables[tableKey].page = page;
  refreshActiveTable(tableKey);
}

export function setTablePerPage(tableKey, perPage) {
  uiState.tables[tableKey].perPage = Number(perPage) || 5;
  uiState.tables[tableKey].page = 1;
  refreshActiveTable(tableKey);
}

export function resetTableFilters(tableKey, renderOverview) {
  const st = uiState.tables[tableKey];
  st.search = '';
  st.status = 'All';
  if ('category' in st) st.category = 'All';
  st.page = 1;
  if (tableKey === 'overviewOrders') {
    uiState.activeDayFilter = null;
    uiState.activeCategoryFilter = null;
    renderOverview();
    return;
  }
  refreshActiveTable(tableKey);
}

export function toggleRowSelection(tableKey, id) {
  const set = uiState.tables[tableKey].selected;
  if (set.has(id)) set.delete(id); else set.add(id);
  refreshActiveTable(tableKey);
}

export function toggleSelectAllPage(tableKey, idsStr) {
  const ids = idsStr ? idsStr.split(',') : [];
  const set = uiState.tables[tableKey].selected;
  const allSelected = ids.length > 0 && ids.every(id => set.has(id));
  if (allSelected) {
    ids.forEach(id => set.delete(id));
  } else {
    ids.forEach(id => set.add(id));
  }
  refreshActiveTable(tableKey);
}

function refreshActiveTable(tableKey) {
  if (tableKey === 'overviewOrders') renderOrdersTable('overview-orders-table-mount', 'overviewOrders', true);
  else if (tableKey === 'orders') renderOrdersTable('orders-main-table-mount', 'orders', false);
  else if (tableKey === 'products') renderProductsTable();
  else if (tableKey === 'customers') renderCustomersTable();
  else if (tableKey === 'campaigns') renderCampaignsTable();
  renderIcons();
}

function renderPaginationBar(tableKey, totalItems, startIdx, endIdx, totalPages, currentPage, perPage) {
  const pageBtns = [];
  for (let i = 1; i <= totalPages; i++) {
    pageBtns.push(`
      <button data-click="${actions(['setTablePage', tableKey, i])}" class="w-8 h-8 rounded-full text-[12px] font-semibold transition-all ${i === currentPage ? 'bg-primary-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'}">${i}</button>
    `);
  }
  return `
    <div class="px-5 py-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/40">
      <div class="flex items-center gap-3 text-[12px] text-slate-500">
        <span>Menampilkan <b class="text-slate-800">${totalItems ? startIdx + 1 : 0}–${Math.min(endIdx, totalItems)}</b> dari <b class="text-slate-800">${totalItems}</b> data</span>
        <select data-change="${actions(['setTablePerPage', tableKey])}" class="bg-white border border-slate-200 rounded-lg px-2 py-1 text-[11.5px] text-slate-700 focus:outline-none focus:border-primary-400">
          ${[5, 6, 10, 20].map(n => `<option value="${n}" ${perPage === n ? 'selected' : ''}>${n} / hal</option>`).join('')}
        </select>
      </div>
      <div class="flex items-center gap-1">
        <button data-click="${actions(['setTablePage', tableKey, Math.max(1, currentPage - 1)])}" ${currentPage <= 1 ? 'disabled' : ''} class="px-3 py-1.5 rounded-full text-[12px] font-medium border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed">Prev</button>
        ${pageBtns.join('')}
        <button data-click="${actions(['setTablePage', tableKey, Math.min(totalPages, currentPage + 1)])}" ${currentPage >= totalPages ? 'disabled' : ''} class="px-3 py-1.5 rounded-full text-[12px] font-medium border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed">Next</button>
      </div>
    </div>
  `;
}

/* --- ORDERS TABLE --- */
export function renderOrdersTable(mountId, tableKey, applyOverviewCrossFilter) {
  const mount = document.getElementById(mountId);
  if (!mount) return;
  const st = uiState.tables[tableKey];
  const q = st.search.trim().toLowerCase();

  let rows = appData.orders.filter(o => {
    if (applyOverviewCrossFilter && uiState.activeDayFilter && o.day !== uiState.activeDayFilter) return false;
    if (applyOverviewCrossFilter && uiState.activeCategoryFilter && o.category !== uiState.activeCategoryFilter) return false;
    if (st.status !== 'All' && o.status !== st.status) return false;
    if (st.category !== 'All' && o.category !== st.category) return false;
    if (q && !(o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q) || o.product.toLowerCase().includes(q) || o.category.toLowerCase().includes(q))) return false;
    return true;
  });

  rows.sort((a, b) => {
    const va = a[st.sortBy], vb = b[st.sortBy];
    const cmp = typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb));
    return st.sortDir === 'asc' ? cmp : -cmp;
  });

  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / st.perPage));
  if (st.page > totalPages) st.page = totalPages;
  const startIdx = (st.page - 1) * st.perPage;
  const endIdx = startIdx + st.perPage;
  const pageRows = rows.slice(startIdx, endIdx);
  const pageIds = pageRows.map(r => r.id);
  const allChecked = pageIds.length > 0 && pageIds.every(id => st.selected.has(id));
  const selectedCount = st.selected.size;

  mount.innerHTML = `
    <!-- Toolbar -->
    <div class="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-white">
      <div class="flex flex-wrap items-center gap-2.5 flex-1">
        <div class="relative min-w-[200px] flex-1 max-w-[280px]">
          <i data-lucide="search" class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
          <input type="text" value="${escapeHTML(st.search)}" data-input="${actions(['setTableSearch', tableKey])}" data-table-search="${tableKey}" aria-label="Filter table" placeholder="Search ID, customer, product..." class="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-slate-50 border border-slate-200/80 rounded-full focus:outline-none focus:bg-white focus:border-primary-400" />
        </div>
        <select data-change="${actions(['setTableFilter', tableKey, 'status'])}" class="px-3 py-1.5 text-[12.5px] bg-slate-50 border border-slate-200/80 rounded-full text-slate-700 focus:outline-none focus:border-primary-400">
          <option value="All" ${st.status === 'All' ? 'selected' : ''}>All Statuses</option>
          ${['Completed', 'Processing', 'Refund', 'Failed'].map(s => `<option value="${s}" ${st.status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
        <select data-change="${actions(['setTableFilter', tableKey, 'category'])}" class="px-3 py-1.5 text-[12.5px] bg-slate-50 border border-slate-200/80 rounded-full text-slate-700 focus:outline-none focus:border-primary-400">
          <option value="All" ${st.category === 'All' ? 'selected' : ''}>All Categories</option>
          ${CATEGORIES.map(c => `<option value="${c.id}" ${st.category === c.id ? 'selected' : ''}>${c.id}</option>`).join('')}
        </select>
      </div>

      ${selectedCount > 0 ? `
        <div class="flex items-center gap-2 bg-primary-50 border border-primary-200/80 px-3 py-1.5 rounded-full">
          <span class="text-[12px] font-semibold text-primary-700">${selectedCount} selected</span>
          <button data-click="${actions(['bulkUpdateOrdersStatus', tableKey, 'Completed'])}" class="text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white hover:bg-emerald-700">Mark Completed</button>
          <button data-click="${actions(['bulkDeleteEntities', 'orders', tableKey])}" class="text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full bg-rose-600 text-white hover:bg-rose-700">Delete</button>
        </div>
      ` : ''}
    </div>

    <!-- Horizontal Scrollable Table -->
    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse min-w-[820px]">
        <thead>
          <tr class="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <th class="py-3 pl-5 pr-2 w-10">
              <input aria-label="Select all orders on this page" type="checkbox" ${allChecked ? 'checked' : ''} data-change="${actions(['toggleSelectAllPage', tableKey, pageIds.join(',')])}" class="rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer" />
            </th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', tableKey, 'id'])}" class="w-full text-inherit text-left">Order ID ${sortIcon(tableKey, 'id')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', tableKey, 'customer'])}" class="w-full text-inherit text-left">Customer ${sortIcon(tableKey, 'customer')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', tableKey, 'product'])}" class="w-full text-inherit text-left">Product & Category ${sortIcon(tableKey, 'product')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', tableKey, 'date'])}" class="w-full text-inherit text-left">Date ${sortIcon(tableKey, 'date')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', tableKey, 'amount'])}" class="w-full text-inherit text-left">Amount ${sortIcon(tableKey, 'amount')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', tableKey, 'status'])}" class="w-full text-inherit text-left">Status ${sortIcon(tableKey, 'status')}</button></th>
            <th class="py-3 pl-3 pr-5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 text-[13px]">
          ${pageRows.length ? pageRows.map(o => {
            const cat = getCategoryMeta(o.category);
            return `
              <tr class="hover:bg-primary-50/25 transition-colors group">
                <td class="py-3 pl-5 pr-2">
                  <input aria-label="Select order ${escapeHTML(o.id)}" type="checkbox" ${st.selected.has(o.id) ? 'checked' : ''} data-change="${actions(['toggleRowSelection', tableKey, o.id])}" class="rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer" />
                </td>
                <td class="py-3 px-3 font-semibold text-primary-600 cursor-pointer hover:underline" data-click="${actions(['openDetailDrawer', 'order', o.id])}">${escapeHTML(o.id)}</td>
                <td class="py-3 px-3">
                  <div class="flex items-center gap-2.5">
                    <img src="${escapeHTML(o.avatar)}" data-avatar-name="${escapeHTML(o.customer)}" data-avatar-color="#4F46E5" alt="" loading="lazy" class="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-slate-200" />
                    <div class="min-w-0">
                      <div class="font-semibold text-slate-800 truncate">${escapeHTML(o.customer)}</div>
                      <div class="text-[11px] text-slate-400 truncate">${escapeHTML(o.email)}</div>
                    </div>
                  </div>
                </td>
                <td class="py-3 px-3">
                  <div class="font-medium text-slate-800">${escapeHTML(o.product)}</div>
                  <span class="inline-flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                    <span class="w-1.5 h-1.5 rounded-full" style="background:${cat.color}"></span>
                    ${escapeHTML(o.category)} · ${escapeHTML(o.day)}
                  </span>
                </td>
                <td class="py-3 px-3 text-slate-500 text-[12.5px]">${formatDate(o.date)}</td>
                <td class="py-3 px-3 font-display font-bold text-slate-900">${formatCurrency(o.amount)}</td>
                <td class="py-3 px-3">
                  <button data-click="${actions(['quickCycleOrderStatus', o.id])}" title="Click to toggle status" class="px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold border transition-transform active:scale-95 ${getStatusBadge(o.status)}">
                    ${escapeHTML(o.status)}
                  </button>
                </td>
                <td class="py-3 pl-3 pr-5 text-right">
                  <div class="inline-flex items-center gap-1">
                    <button aria-label="View details for order ${escapeHTML(o.id)}" data-click="${actions(['openDetailDrawer', 'order', o.id])}" data-tooltip="View detail" class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-primary-600 hover:bg-primary-50 transition-colors">
                      <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                    </button>
                    <button aria-label="Edit order ${escapeHTML(o.id)}" data-click="${actions(['openOrderFormModal', o.id])}" data-tooltip="Edit order" class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors">
                      <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                    </button>
                    <button aria-label="Delete order ${escapeHTML(o.id)}" data-click="${actions(['confirmDeleteEntity', 'orders', o.id, o.id])}" data-tooltip="Delete" class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors">
                      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>
                  </div>
                </td>
              </tr>
            `;
          }).join('') : renderEmptyTableRow(8, tableKey)}
        </tbody>
      </table>
    </div>

    ${renderPaginationBar(tableKey, totalItems, startIdx, endIdx, totalPages, st.page, st.perPage)}
  `;
}

/* --- PRODUCTS TABLE --- */
export function renderProductsTable() {
  const mount = document.getElementById('products-table-mount');
  if (!mount) return;
  const tableKey = 'products';
  const st = uiState.tables[tableKey];
  const q = st.search.trim().toLowerCase();

  const getStockStatus = (stock) => Number(stock) === 0 ? 'Out of Stock' : (Number(stock) <= 12 ? 'Low Stock' : 'In Stock');

  let rows = appData.products.filter(p => {
    const sStatus = getStockStatus(p.stock);
    if (st.status !== 'All' && sStatus !== st.status) return false;
    if (st.category !== 'All' && p.category !== st.category) return false;
    if (q && !(p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))) return false;
    return true;
  });

  rows.sort((a, b) => {
    const va = a[st.sortBy], vb = b[st.sortBy];
    const cmp = typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb));
    return st.sortDir === 'asc' ? cmp : -cmp;
  });

  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / st.perPage));
  if (st.page > totalPages) st.page = totalPages;
  const startIdx = (st.page - 1) * st.perPage;
  const endIdx = startIdx + st.perPage;
  const pageRows = rows.slice(startIdx, endIdx);
  const pageIds = pageRows.map(r => r.id);
  const allChecked = pageIds.length > 0 && pageIds.every(id => st.selected.has(id));
  const selectedCount = st.selected.size;

  mount.innerHTML = `
    <div class="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100">
      <div class="flex flex-wrap items-center gap-2.5 flex-1">
        <div class="relative min-w-[200px] flex-1 max-w-[280px]">
          <i data-lucide="search" class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
          <input type="text" value="${escapeHTML(st.search)}" data-input="${actions(['setTableSearch', 'products'])}" data-table-search="products" aria-label="Filter table" placeholder="Search SKU or product name..." class="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-slate-50 border border-slate-200/80 rounded-full focus:outline-none focus:bg-white focus:border-primary-400" />
        </div>
        <select data-change="${actions(['setTableFilter', 'products', 'status'])}" class="px-3 py-1.5 text-[12.5px] bg-slate-50 border border-slate-200/80 rounded-full text-slate-700 focus:outline-none">
          <option value="All" ${st.status === 'All' ? 'selected' : ''}>All Stock States</option>
          ${['In Stock', 'Low Stock', 'Out of Stock'].map(s => `<option value="${s}" ${st.status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
        <select data-change="${actions(['setTableFilter', 'products', 'category'])}" class="px-3 py-1.5 text-[12.5px] bg-slate-50 border border-slate-200/80 rounded-full text-slate-700 focus:outline-none">
          <option value="All" ${st.category === 'All' ? 'selected' : ''}>All Categories</option>
          ${CATEGORIES.map(c => `<option value="${c.id}" ${st.category === c.id ? 'selected' : ''}>${c.id}</option>`).join('')}
        </select>
      </div>

      ${selectedCount > 0 ? `
        <div class="flex items-center gap-2 bg-primary-50 border border-primary-200/80 px-3 py-1.5 rounded-full">
          <span class="text-[12px] font-semibold text-primary-700">${selectedCount} selected</span>
          <button data-click="${actions(['bulkRestockProducts'])}" class="text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white hover:bg-emerald-700">+25 Restock</button>
          <button data-click="${actions(['bulkDeleteEntities', 'products', 'products'])}" class="text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full bg-rose-600 text-white hover:bg-rose-700">Delete</button>
        </div>
      ` : ''}
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse min-w-[820px]">
        <thead>
          <tr class="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <th class="py-3 pl-5 pr-2 w-10">
              <input aria-label="Select all products on this page" type="checkbox" ${allChecked ? 'checked' : ''} data-change="${actions(['toggleSelectAllPage', 'products', pageIds.join(',')])}" class="rounded border-slate-300 text-primary-600 cursor-pointer" />
            </th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', 'products', 'name'])}" class="w-full text-inherit text-left">Product ${sortIcon('products', 'name')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', 'products', 'category'])}" class="w-full text-inherit text-left">Category ${sortIcon('products', 'category')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', 'products', 'price'])}" class="w-full text-inherit text-left">Price ${sortIcon('products', 'price')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', 'products', 'stock'])}" class="w-full text-inherit text-left">Inventory ${sortIcon('products', 'stock')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', 'products', 'sales'])}" class="w-full text-inherit text-left">Units Sold ${sortIcon('products', 'sales')}</button></th>
            <th class="py-3 pl-3 pr-5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 text-[13px]">
          ${pageRows.length ? pageRows.map(p => {
            const sStatus = getStockStatus(p.stock);
            const cat = getCategoryMeta(p.category);
            return `
              <tr class="hover:bg-primary-50/25 transition-colors">
                <td class="py-3 pl-5 pr-2">
                  <input aria-label="Select product ${escapeHTML(p.name)}" type="checkbox" ${st.selected.has(p.id) ? 'checked' : ''} data-change="${actions(['toggleRowSelection', 'products', p.id])}" class="rounded border-slate-300 text-primary-600 cursor-pointer" />
                </td>
                <td class="py-3 px-3">
                  <div class="flex items-center gap-3 cursor-pointer" data-click="${actions(['openDetailDrawer', 'product', p.id])}">
                    <img src="${escapeHTML(p.image)}" data-avatar-name="${escapeHTML(p.name)}" data-avatar-color="#4F46E5" alt="" loading="lazy" class="w-10 h-10 rounded-xl object-cover border border-slate-200/80 shrink-0" />
                    <div class="min-w-0">
                      <div class="font-semibold text-slate-800 hover:text-primary-600 truncate">${escapeHTML(p.name)}</div>
                      <div class="text-[11px] text-slate-400">${escapeHTML(p.sku)} · ★ ${p.rating}</div>
                    </div>
                  </div>
                </td>
                <td class="py-3 px-3">
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-medium" style="background:${cat.bg};color:${cat.color}">
                    <span class="w-1.5 h-1.5 rounded-full" style="background:${cat.color}"></span>
                    ${escapeHTML(p.category)}
                  </span>
                </td>
                <td class="py-3 px-3 font-display font-bold text-slate-900">${formatCurrency(p.price)}</td>
                <td class="py-3 px-3">
                  <div class="flex items-center gap-2">
                    <span class="font-semibold text-slate-700 w-7">${p.stock}</span>
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusBadge(sStatus)}">${sStatus}</span>
                  </div>
                </td>
                <td class="py-3 px-3 text-slate-600 font-medium">${formatNumber(p.sales)}</td>
                <td class="py-3 pl-3 pr-5 text-right">
                  <div class="inline-flex items-center gap-1">
                    <button aria-label="View details for product ${escapeHTML(p.name)}" data-click="${actions(['openDetailDrawer', 'product', p.id])}" data-tooltip="View detail" class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-primary-600 hover:bg-primary-50">
                      <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                    </button>
                    <button aria-label="Edit product ${escapeHTML(p.name)}" data-click="${actions(['openProductFormModal', p.id])}" data-tooltip="Edit product" class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-amber-600 hover:bg-amber-50">
                      <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                    </button>
                    <button aria-label="Delete product ${escapeHTML(p.name)}" data-click="${actions(['confirmDeleteEntity', 'products', p.id, p.name])}" data-tooltip="Delete" class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50">
                      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>
                  </div>
                </td>
              </tr>
            `;
          }).join('') : renderEmptyTableRow(7, 'products')}
        </tbody>
      </table>
    </div>

    ${renderPaginationBar('products', totalItems, startIdx, endIdx, totalPages, st.page, st.perPage)}
  `;
}

/* --- CUSTOMERS TABLE --- */
export function renderCustomersTable() {
  const mount = document.getElementById('customers-table-mount');
  if (!mount) return;
  const tableKey = 'customers';
  const st = uiState.tables[tableKey];
  const q = st.search.trim().toLowerCase();

  let rows = appData.customers.filter(c => {
    if (st.status !== 'All' && c.tier !== st.status) return false;
    if (q && !(c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.location.toLowerCase().includes(q))) return false;
    return true;
  });

  rows.sort((a, b) => {
    const va = a[st.sortBy], vb = b[st.sortBy];
    const cmp = typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb));
    return st.sortDir === 'asc' ? cmp : -cmp;
  });

  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / st.perPage));
  if (st.page > totalPages) st.page = totalPages;
  const startIdx = (st.page - 1) * st.perPage;
  const endIdx = startIdx + st.perPage;
  const pageRows = rows.slice(startIdx, endIdx);
  const pageIds = pageRows.map(r => r.id);
  const allChecked = pageIds.length > 0 && pageIds.every(id => st.selected.has(id));
  const selectedCount = st.selected.size;

  mount.innerHTML = `
    <div class="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100">
      <div class="flex flex-wrap items-center gap-2.5 flex-1">
        <div class="relative min-w-[200px] flex-1 max-w-[280px]">
          <i data-lucide="search" class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
          <input type="text" value="${escapeHTML(st.search)}" data-input="${actions(['setTableSearch', 'customers'])}" data-table-search="customers" aria-label="Filter table" placeholder="Search name, email, city..." class="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-slate-50 border border-slate-200/80 rounded-full focus:outline-none focus:bg-white focus:border-primary-400" />
        </div>
        <select data-change="${actions(['setTableFilter', 'customers', 'status'])}" class="px-3 py-1.5 text-[12.5px] bg-slate-50 border border-slate-200/80 rounded-full text-slate-700 focus:outline-none">
          <option value="All" ${st.status === 'All' ? 'selected' : ''}>All Tiers</option>
          ${['VIP', 'Returning', 'New'].map(t => `<option value="${t}" ${st.status === t ? 'selected' : ''}>${t}</option>`).join('')}
        </select>
      </div>
      ${selectedCount > 0 ? `
        <div class="flex items-center gap-2 bg-primary-50 border border-primary-200/80 px-3 py-1.5 rounded-full">
          <span class="text-[12px] font-semibold text-primary-700">${selectedCount} selected</span>
          <button data-click="${actions(['bulkDeleteEntities', 'customers', 'customers'])}" class="text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full bg-rose-600 text-white hover:bg-rose-700">Delete</button>
        </div>
      ` : ''}
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse min-w-[780px]">
        <thead>
          <tr class="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <th class="py-3 pl-5 pr-2 w-10">
              <input aria-label="Select all customers on this page" type="checkbox" ${allChecked ? 'checked' : ''} data-change="${actions(['toggleSelectAllPage', 'customers', pageIds.join(',')])}" class="rounded border-slate-300 text-primary-600 cursor-pointer" />
            </th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', 'customers', 'name'])}" class="w-full text-inherit text-left">Customer ${sortIcon('customers', 'name')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', 'customers', 'location'])}" class="w-full text-inherit text-left">Location ${sortIcon('customers', 'location')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', 'customers', 'ordersCount'])}" class="w-full text-inherit text-left">Orders ${sortIcon('customers', 'ordersCount')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', 'customers', 'spent'])}" class="w-full text-inherit text-left">Lifetime Spent ${sortIcon('customers', 'spent')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', 'customers', 'tier'])}" class="w-full text-inherit text-left">Tier ${sortIcon('customers', 'tier')}</button></th>
            <th class="py-3 pl-3 pr-5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 text-[13px]">
          ${pageRows.length ? pageRows.map(c => `
            <tr class="hover:bg-primary-50/25 transition-colors">
              <td class="py-3 pl-5 pr-2">
                <input aria-label="Select customer ${escapeHTML(c.name)}" type="checkbox" ${st.selected.has(c.id) ? 'checked' : ''} data-change="${actions(['toggleRowSelection', 'customers', c.id])}" class="rounded border-slate-300 text-primary-600 cursor-pointer" />
              </td>
              <td class="py-3 px-3">
                <div class="flex items-center gap-2.5 cursor-pointer" data-click="${actions(['openDetailDrawer', 'customer', c.id])}">
                  <img src="${escapeHTML(c.avatar)}" data-avatar-name="${escapeHTML(c.name)}" data-avatar-color="#6366F1" alt="" loading="lazy" class="w-9 h-9 rounded-full object-cover ring-1 ring-slate-200 shrink-0" />
                  <div class="min-w-0">
                    <div class="font-semibold text-slate-800 hover:text-primary-600 truncate">${escapeHTML(c.name)}</div>
                    <div class="text-[11px] text-slate-400 truncate">${escapeHTML(c.email)}</div>
                  </div>
                </div>
              </td>
              <td class="py-3 px-3 text-slate-600">${escapeHTML(c.location)}</td>
              <td class="py-3 px-3 font-semibold text-slate-700">${c.ordersCount}</td>
              <td class="py-3 px-3 font-display font-bold text-slate-900">${formatCurrency(c.spent)}</td>
              <td class="py-3 px-3">
                <span class="px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold border ${getStatusBadge(c.tier)}">${escapeHTML(c.tier)}</span>
              </td>
              <td class="py-3 pl-3 pr-5 text-right">
                <div class="inline-flex items-center gap-1">
                  <button aria-label="View profile for ${escapeHTML(c.name)}" data-click="${actions(['openDetailDrawer', 'customer', c.id])}" data-tooltip="View profile" class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-primary-600 hover:bg-primary-50">
                    <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                  </button>
                  <button aria-label="Edit customer ${escapeHTML(c.name)}" data-click="${actions(['openCustomerFormModal', c.id])}" data-tooltip="Edit" class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-amber-600 hover:bg-amber-50">
                    <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                  </button>
                  <button aria-label="Delete customer ${escapeHTML(c.name)}" data-click="${actions(['confirmDeleteEntity', 'customers', c.id, c.name])}" data-tooltip="Delete" class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </td>
            </tr>
          `).join('') : renderEmptyTableRow(7, 'customers')}
        </tbody>
      </table>
    </div>

    ${renderPaginationBar('customers', totalItems, startIdx, endIdx, totalPages, st.page, st.perPage)}
  `;
}

/* --- ANALYTICS CAMPAIGNS TABLE --- */
export function renderCampaignsTable() {
  const mount = document.getElementById('campaigns-table-mount');
  if (!mount) return;
  const tableKey = 'campaigns';
  const st = uiState.tables[tableKey];
  const q = st.search.trim().toLowerCase();

  let rows = appData.campaigns.filter(c => {
    if (st.status !== 'All' && c.status !== st.status) return false;
    if (q && !(c.channel.toLowerCase().includes(q) || c.campaign.toLowerCase().includes(q))) return false;
    return true;
  });

  rows.sort((a, b) => {
    const va = a[st.sortBy], vb = b[st.sortBy];
    const cmp = typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb));
    return st.sortDir === 'asc' ? cmp : -cmp;
  });

  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / st.perPage));
  if (st.page > totalPages) st.page = totalPages;
  const startIdx = (st.page - 1) * st.perPage;
  const endIdx = startIdx + st.perPage;
  const pageRows = rows.slice(startIdx, endIdx);
  const pageIds = pageRows.map(r => r.id);
  const allChecked = pageIds.length > 0 && pageIds.every(id => st.selected.has(id));
  const selectedCount = st.selected.size;

  mount.innerHTML = `
    <div class="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100">
      <div class="flex flex-wrap items-center gap-2.5 flex-1">
        <div class="relative min-w-[200px] flex-1 max-w-[280px]">
          <i data-lucide="search" class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"></i>
          <input type="text" value="${escapeHTML(st.search)}" data-input="${actions(['setTableSearch', 'campaigns'])}" data-table-search="campaigns" aria-label="Filter table" placeholder="Search channel or campaign..." class="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-slate-50 border border-slate-200/80 rounded-full focus:outline-none focus:bg-white focus:border-primary-400" />
        </div>
        <select data-change="${actions(['setTableFilter', 'campaigns', 'status'])}" class="px-3 py-1.5 text-[12.5px] bg-slate-50 border border-slate-200/80 rounded-full text-slate-700 focus:outline-none">
          <option value="All" ${st.status === 'All' ? 'selected' : ''}>All States</option>
          <option value="Active" ${st.status === 'Active' ? 'selected' : ''}>Active</option>
          <option value="Paused" ${st.status === 'Paused' ? 'selected' : ''}>Paused</option>
        </select>
      </div>
      ${selectedCount > 0 ? `
        <div class="flex items-center gap-2 bg-primary-50 border border-primary-200/80 px-3 py-1.5 rounded-full">
          <span class="text-[12px] font-semibold text-primary-700">${selectedCount} selected</span>
          <button data-click="${actions(['bulkDeleteEntities', 'campaigns', 'campaigns'])}" class="text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full bg-rose-600 text-white hover:bg-rose-700">Delete</button>
        </div>
      ` : ''}
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse min-w-[760px]">
        <thead>
          <tr class="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <th class="py-3 pl-5 pr-2 w-10">
              <input aria-label="Select all campaigns on this page" type="checkbox" ${allChecked ? 'checked' : ''} data-change="${actions(['toggleSelectAllPage', 'campaigns', pageIds.join(',')])}" class="rounded border-slate-300 text-primary-600 cursor-pointer" />
            </th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', 'campaigns', 'channel'])}" class="w-full text-inherit text-left">Channel & Campaign ${sortIcon('campaigns', 'channel')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', 'campaigns', 'visits'])}" class="w-full text-inherit text-left">Visits ${sortIcon('campaigns', 'visits')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', 'campaigns', 'conversions'])}" class="w-full text-inherit text-left">Conversions ${sortIcon('campaigns', 'conversions')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', 'campaigns', 'revenue'])}" class="w-full text-inherit text-left">Revenue ${sortIcon('campaigns', 'revenue')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', 'campaigns', 'roas'])}" class="w-full text-inherit text-left">ROAS ${sortIcon('campaigns', 'roas')}</button></th>
            <th class="py-3 px-3 sortable" scope="col"><button type="button" data-click="${actions(['setTableSort', 'campaigns', 'status'])}" class="w-full text-inherit text-left">Status ${sortIcon('campaigns', 'status')}</button></th>
            <th class="py-3 pl-3 pr-5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 text-[13px]">
          ${pageRows.length ? pageRows.map(c => `
            <tr class="hover:bg-primary-50/25 transition-colors">
              <td class="py-3 pl-5 pr-2">
                <input aria-label="Select campaign ${escapeHTML(c.campaign)}" type="checkbox" ${st.selected.has(c.id) ? 'checked' : ''} data-change="${actions(['toggleRowSelection', 'campaigns', c.id])}" class="rounded border-slate-300 text-primary-600 cursor-pointer" />
              </td>
              <td class="py-3 px-3">
                <div class="font-semibold text-slate-800">${escapeHTML(c.campaign)}</div>
                <div class="text-[11px] text-slate-400">${escapeHTML(c.channel)}</div>
              </td>
              <td class="py-3 px-3 text-slate-600">${formatNumber(c.visits)}</td>
              <td class="py-3 px-3 font-medium text-slate-700">${formatNumber(c.conversions)}</td>
              <td class="py-3 px-3 font-display font-bold text-slate-900">${formatCurrency(c.revenue)}</td>
              <td class="py-3 px-3 font-semibold text-primary-600">${Number(c.roas).toFixed(1)}x</td>
              <td class="py-3 px-3">
                <button data-click="${actions(['toggleCampaignStatus', c.id])}" class="px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold border ${getStatusBadge(c.status)}">${escapeHTML(c.status)}</button>
              </td>
              <td class="py-3 pl-3 pr-5 text-right">
                <div class="inline-flex items-center gap-1">
                  <button aria-label="Edit campaign ${escapeHTML(c.campaign)}" data-click="${actions(['openCampaignFormModal', c.id])}" data-tooltip="Edit" class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-amber-600 hover:bg-amber-50">
                    <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                  </button>
                  <button aria-label="Delete campaign ${escapeHTML(c.campaign)}" data-click="${actions(['confirmDeleteEntity', 'campaigns', c.id, c.campaign])}" data-tooltip="Delete" class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </td>
            </tr>
          `).join('') : renderEmptyTableRow(8, 'campaigns')}
        </tbody>
      </table>
    </div>

    ${renderPaginationBar('campaigns', totalItems, startIdx, endIdx, totalPages, st.page, st.perPage)}
  `;
}

function renderEmptyTableRow(colspan, tableKey) {
  return `
    <tr>
      <td colspan="${colspan}" class="py-12 text-center">
        <div class="inline-flex flex-col items-center gap-2 max-w-xs mx-auto">
          <div class="w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
            <i data-lucide="search-x" class="w-5 h-5"></i>
          </div>
          <p class="text-[13.5px] font-semibold text-slate-700">No matching records found</p>
          <p class="text-[12px] text-slate-400">Try adjusting your search keywords or active filters.</p>
          <button data-click="${actions(['resetTableFilters', tableKey])}" class="mt-1 px-4 py-1.5 rounded-full bg-primary-50 text-primary-700 hover:bg-primary-100 text-[12px] font-semibold transition-colors">Reset Filter</button>
        </div>
      </td>
    </tr>
  `;
}
