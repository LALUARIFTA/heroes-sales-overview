import './styles/dashboard.css';
import { appData, uiState, saveData, resetData } from './data/store.js';
import { CATEGORIES, DAYS } from './data/constants.js';
import { destroyAllCharts, resizeCharts } from './dashboard/charts.js';
import { computeDashboardStats } from './dashboard/metrics.js';
import {
  renderAnalyticsPage, renderAttentionRow, renderCustomersPage, renderOrdersPage,
  renderOverviewPage, renderProductsPage,
} from './dashboard/views.js';
import {
  resetTableFilters, setTableFilter, setTablePage, setTablePerPage, setTableSearch,
  setTableSort, toggleRowSelection, toggleSelectAllPage,
} from './dashboard/tables.js';
import { escapeHTML, formatCurrency, formatDate, formatNumber, getStatusBadge, makeFallbackAvatar } from './lib/format.js';
import { actions, installAvatarFallbacks, renderIcons, showToast } from './lib/ui.js';

function navigateTo(page, presetFilter = null) {
  uiState.currentPage = page;
  closeAllDropdowns();
  toggleMobileSidebar(false);

  if (presetFilter) {
    if (page === 'products' && presetFilter.stockStatus) {
      uiState.tables.products.status = presetFilter.stockStatus;
      uiState.tables.products.page = 1;
    }
    if (page === 'orders' && presetFilter.orderStatus) {
      uiState.tables.orders.status = presetFilter.orderStatus;
      uiState.tables.orders.page = 1;
    }
  }

  const titles = {
    overview: 'Sales overview',
    orders: 'Orders management',
    analytics: 'Store analytics',
    customers: 'Customers directory',
    products: 'Products & inventory'
  };
  const titleEl = document.getElementById('topbar-title');
  if (titleEl) titleEl.textContent = titles[page] || 'Sales overview';

  // Update active nav styling (1:1 Floating White Pill on Active)
  document.querySelectorAll('#sidebar-nav .nav-item').forEach(btn => {
    const isActive = btn.dataset.nav === page;
    btn.setAttribute('aria-current', isActive ? 'page' : 'false');
    if (isActive) {
      btn.classList.add('bg-white', 'text-slate-900', 'font-semibold', 'shadow-pill');
      btn.classList.remove('text-slate-500', 'hover:bg-white/60', 'hover:text-slate-900');
    } else {
      btn.classList.remove('bg-white', 'text-slate-900', 'font-semibold', 'shadow-pill');
      btn.classList.add('text-slate-500', 'hover:bg-white/60', 'hover:text-slate-900');
    }
  });

  const scrollEl = document.getElementById('main-scroll-container');
  if (scrollEl) scrollEl.scrollTo({ top: 0, behavior: 'smooth' });

  renderCurrentPage();
  updateSidebarBadges();
}

function updateSidebarBadges() {
  const oEl = document.getElementById('nav-badge-orders');
  const cEl = document.getElementById('nav-badge-customers');
  const pEl = document.getElementById('nav-badge-products');
  if (oEl) oEl.textContent = appData.orders.length;
  if (cEl) cEl.textContent = appData.customers.length;
  if (pEl) pEl.textContent = appData.products.length;
}

function toggleSidebarCollapse() {
  uiState.sidebarCollapsed = !uiState.sidebarCollapsed;
  const sb = document.getElementById('sidebar');
  if (sb) sb.classList.toggle('collapsed', uiState.sidebarCollapsed);
  setTimeout(resizeCharts, 280);
}

function toggleMobileSidebar(show) {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('mobile-sidebar-backdrop');
  const menu = document.getElementById('mobile-menu-btn');
  const wasOpen = menu.getAttribute('aria-expanded') === 'true';
  sidebar.classList.toggle('-translate-x-full', !show);
  sidebar.classList.toggle('is-mobile-open', show);
  backdrop.classList.toggle('hidden', !show);
  menu.setAttribute('aria-expanded', String(show));
  if (show) sidebar.querySelector('[aria-label="Close menu"]').focus();
  else if (wasOpen && sidebar.contains(document.activeElement)) menu.focus();
}

function toggleDropdown(id) {
  const target = document.getElementById(id);
  if (!target) return;
  const isHidden = target.classList.contains('hidden');
  closeAllDropdowns();
  if (isHidden) {
    target.classList.remove('hidden');
    document.querySelectorAll(`[aria-controls="${id}"]`).forEach(button => button.setAttribute('aria-expanded', 'true'));
    if (id === 'notif-dropdown') renderNotifications();
  }
}

function closeAllDropdowns() {
  document.querySelectorAll('.dropdown-panel').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('[aria-controls$="-dropdown"][aria-expanded="true"]').forEach(button => button.setAttribute('aria-expanded', 'false'));
}

function setGlobalPeriod(period) {
  uiState.globalPeriod = period;
  const lbl = document.getElementById('global-period-label');
  if (lbl) lbl.textContent = period;
  closeAllDropdowns();
  renderCurrentPage();
  showToast(`Reporting period updated to ${period}`, 'info');
}

function setMetricsPeriod(period) {
  uiState.metricsPeriod = period;
  renderCurrentPage();
}

function setRevenueRange(range) {
  uiState.revenueRange = range;
  closeAllDropdowns();
  renderCurrentPage();
}

function renderNotifications() {
  const unread = appData.notifications.filter(n => !n.read).length;
  const badge = document.getElementById('notif-count-badge');
  const panelPill = document.getElementById('notif-panel-pill');
  if (badge) {
    badge.textContent = unread > 0 ? `+${unread}` : '0';
    badge.className = unread > 0
      ? 'px-2 py-0.5 rounded-full bg-primary-50 text-primary-600 text-[11px] font-bold border border-primary-100 hover:bg-primary-100 transition-colors'
      : 'px-2 py-0.5 rounded-full bg-slate-100 text-slate-400 text-[11px] font-semibold border border-slate-200 transition-colors';
  }
  if (panelPill) panelPill.textContent = `${unread} new`;

  const listEl = document.getElementById('notif-list');
  if (!listEl) return;
  if (!appData.notifications.length) {
    listEl.innerHTML = `<div class="p-6 text-center text-xs text-slate-400">No notifications yet.</div>`;
    return;
  }

  const dotColors = { indigo: 'bg-primary-500', rose: 'bg-rose-500', emerald: 'bg-emerald-500', amber: 'bg-amber-500' };
  listEl.innerHTML = appData.notifications.map(n => `
    <button data-click="${actions(['toggleNotificationRead', n.id])}" class="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-3 ${n.read ? 'opacity-60' : 'bg-primary-50/25'}">
      <span class="w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.read ? 'bg-slate-300' : (dotColors[n.type] || 'bg-primary-500')}"></span>
      <div class="min-w-0 flex-1">
        <div class="flex items-center justify-between gap-2">
          <p class="text-[12.5px] font-semibold text-slate-800 truncate">${escapeHTML(n.title)}</p>
          <span class="text-[10.5px] text-slate-400 shrink-0">${escapeHTML(n.time)}</span>
        </div>
        <p class="text-[11.5px] text-slate-500 mt-0.5 leading-snug">${escapeHTML(n.desc)}</p>
      </div>
    </button>
  `).join('');
}

function toggleNotificationRead(id) {
  const item = appData.notifications.find(n => n.id === id);
  if (item) {
    item.read = !item.read;
    saveData();
    renderNotifications();
  }
}

function markAllNotificationsRead() {
  appData.notifications.forEach(n => n.read = true);
  saveData();
  renderNotifications();
  showToast('All notifications marked as read', 'success');
}

function handleGlobalSearch(query) {
  const q = (query || '').trim().toLowerCase();
  const box = document.getElementById('global-search-results');
  const clearBtn = document.getElementById('global-search-clear');
  if (clearBtn) clearBtn.classList.toggle('hidden', !q);
  if (!box) return;
  if (!q) {
    box.classList.add('hidden');
    return;
  }

  const matchedProducts = appData.products.filter(p => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)).slice(0, 4);
  const matchedOrders = appData.orders.filter(o => o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q) || o.product.toLowerCase().includes(q)).slice(0, 3);
  const matchedCustomers = appData.customers.filter(c => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)).slice(0, 3);

  const total = matchedProducts.length + matchedOrders.length + matchedCustomers.length;
  if (total === 0) {
    box.innerHTML = `<div class="p-5 text-center text-xs text-slate-400">No matches found for "<b>${escapeHTML(query)}</b>"</div>`;
    box.classList.remove('hidden');
    return;
  }

  let html = '';
  if (matchedProducts.length) {
    html += `<div class="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Products</div>`;
    html += matchedProducts.map(p => `
      <button data-click="${actions(['openDetailDrawer', 'product',p.id], ['clearGlobalSearch'])}" class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 text-left">
        <img src="${escapeHTML(p.image)}" data-avatar-name="${escapeHTML(p.name)}" data-avatar-color="#4F46E5" alt="" loading="lazy" class="w-8 h-8 rounded-lg object-cover shrink-0"/>
        <div class="min-w-0 flex-1">
          <div class="text-[12.5px] font-semibold text-slate-800 truncate">${escapeHTML(p.name)}</div>
          <div class="text-[11px] text-slate-400">${escapeHTML(p.sku)} · ${escapeHTML(p.category)}</div>
        </div>
        <span class="text-[12px] font-semibold text-primary-600">${formatCurrency(p.price)}</span>
      </button>
    `).join('');
  }
  if (matchedOrders.length) {
    html += `<div class="px-2.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Orders</div>`;
    html += matchedOrders.map(o => `
      <button data-click="${actions(['openDetailDrawer', 'order',o.id], ['clearGlobalSearch'])}" class="w-full flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-slate-50 text-left">
        <div class="min-w-0">
          <div class="text-[12.5px] font-semibold text-slate-800">${escapeHTML(o.id)} · ${escapeHTML(o.customer)}</div>
          <div class="text-[11px] text-slate-400 truncate">${escapeHTML(o.product)}</div>
        </div>
        <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full border ${getStatusBadge(o.status)}">${escapeHTML(o.status)}</span>
      </button>
    `).join('');
  }
  if (matchedCustomers.length) {
    html += `<div class="px-2.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Customers</div>`;
    html += matchedCustomers.map(c => `
      <button data-click="${actions(['openDetailDrawer', 'customer',c.id], ['clearGlobalSearch'])}" class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 text-left">
        <img src="${escapeHTML(c.avatar)}" data-avatar-name="${escapeHTML(c.name)}" data-avatar-color="#6366F1" alt="" loading="lazy" class="w-7 h-7 rounded-full object-cover shrink-0"/>
        <div class="min-w-0 flex-1">
          <div class="text-[12.5px] font-semibold text-slate-800 truncate">${escapeHTML(c.name)}</div>
          <div class="text-[11px] text-slate-400 truncate">${escapeHTML(c.email)}</div>
        </div>
        <span class="text-[11.5px] font-medium text-slate-600">${formatCurrency(c.spent)}</span>
      </button>
    `).join('');
  }

  box.innerHTML = html;
  box.classList.remove('hidden');
}

function clearGlobalSearch() {
  const inp = document.getElementById('global-search-input');
  const box = document.getElementById('global-search-results');
  const clr = document.getElementById('global-search-clear');
  if (inp) inp.value = '';
  if (box) box.classList.add('hidden');
  if (clr) clr.classList.add('hidden');
}

function animateCountUps() {
  document.querySelectorAll('[data-countup]').forEach(el => {
    const target = parseFloat(el.dataset.countup);
    const type = el.dataset.countType || 'number';
    if (isNaN(target)) return;
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 520;
    const start = performance.now();

    function step(now) {
      const progress = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = target * eased;
      if (type === 'currency-compact') {
        el.textContent = formatCurrency(current, true);
      } else if (type === 'currency') {
        el.textContent = formatCurrency(current, false);
      } else if (type === 'percent') {
        el.textContent = Math.round(current) + '%';
      } else {
        el.textContent = formatNumber(current);
      }
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });
}

function renderCurrentPage() {
  destroyAllCharts();
  const container = document.getElementById('page-content');
  if (!container) return;

  switch (uiState.currentPage) {
    case 'overview':
      renderOverviewPage(container, renderCurrentPage);
      break;
    case 'orders':
      renderOrdersPage(container);
      break;
    case 'analytics':
      renderAnalyticsPage(container);
      break;
    case 'customers':
      renderCustomersPage(container);
      break;
    case 'products':
      renderProductsPage(container);
      break;
    default:
      renderOverviewPage(container, renderCurrentPage);
  }

  renderIcons();
  animateCountUps();
  renderNotifications();
}

function toggleCategorySeries(catId) {
  if (uiState.activeCategoryFilter === catId) {
    uiState.activeCategoryFilter = null;
    if (uiState.hiddenCategories.has(catId)) uiState.hiddenCategories.delete(catId);
  } else {
    uiState.activeCategoryFilter = catId;
    uiState.hiddenCategories.delete(catId);
  }
  uiState.tables.overviewOrders.page = 1;
  renderCurrentPage();
}

function clearChartCrossFilters() {
  uiState.activeDayFilter = null;
  uiState.activeCategoryFilter = null;
  uiState.hiddenCategories.clear();
  renderCurrentPage();
}

const dialogOpeners = new WeakMap();

function showOverlay(overlay) {
  if (overlay.classList.contains('hidden')) dialogOpeners.set(overlay, document.activeElement);
  overlay.classList.remove('hidden');
  overlay.querySelector('button').focus({ preventScroll: true });
}

function hideOverlay(overlay) {
  if (overlay.classList.contains('hidden')) return;
  overlay.classList.add('hidden');
  dialogOpeners.get(overlay)?.focus({ preventScroll: true });
  dialogOpeners.delete(overlay);
}

function openModal(title, bodyHTML) {
  const overlay = document.getElementById('modal-overlay');
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  if (!overlay || !titleEl || !bodyEl) return;
  titleEl.textContent = title;
  bodyEl.innerHTML = bodyHTML;
  renderIcons();
  showOverlay(overlay);
}

function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  hideOverlay(overlay);
}

function openDrawer(subtitle, title, bodyHTML, footerHTML) {
  const overlay = document.getElementById('drawer-overlay');
  if (!overlay) return;
  document.getElementById('drawer-subtitle').textContent = subtitle;
  document.getElementById('drawer-title').textContent = title;
  document.getElementById('drawer-body').innerHTML = bodyHTML;
  document.getElementById('drawer-footer').innerHTML = footerHTML || '';
  renderIcons();
  showOverlay(overlay);
}

function closeDrawer() {
  const overlay = document.getElementById('drawer-overlay');
  hideOverlay(overlay);
}

function openOrderFormModal(editId = null) {
  const existing = editId ? appData.orders.find(o => o.id === editId) : null;
  const isEdit = !!existing;
  openModal(isEdit ? `Edit Order ${existing.id}` : 'Create New Order', `
    <form id="order-crud-form" data-submit="${actions(['submitOrderForm', editId || ''])}" novalidate class="space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Customer Name *</label>
          <input name="customer" value="${escapeHTML(existing ? existing.customer : '')}" placeholder="e.g. Alex Morgan" class="w-full px-3.5 py-2 text-[13px] rounded-xl border border-slate-200 focus:outline-none focus:border-primary-500" />
          <p class="field-err text-[11px] text-rose-500 mt-1 hidden"></p>
        </div>
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Customer Email *</label>
          <input name="email" type="email" value="${escapeHTML(existing ? existing.email : '')}" placeholder="alex@domain.com" class="w-full px-3.5 py-2 text-[13px] rounded-xl border border-slate-200 focus:outline-none focus:border-primary-500" />
          <p class="field-err text-[11px] text-rose-500 mt-1 hidden"></p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Product Name *</label>
          <input name="product" value="${escapeHTML(existing ? existing.product : 'AeroTech Running Jacket')}" class="w-full px-3.5 py-2 text-[13px] rounded-xl border border-slate-200 focus:outline-none focus:border-primary-500" />
          <p class="field-err text-[11px] text-rose-500 mt-1 hidden"></p>
        </div>
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Category</label>
          <select name="category" class="w-full px-3.5 py-2 text-[13px] rounded-xl border border-slate-200 focus:outline-none focus:border-primary-500 bg-white">
            ${CATEGORIES.map(c => `<option value="${c.id}" ${existing && existing.category === c.id ? 'selected' : ''}>${c.id}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Amount (USD) *</label>
          <input name="amount" type="number" step="0.01" min="1" value="${existing ? existing.amount : 2450}" class="w-full px-3.5 py-2 text-[13px] rounded-xl border border-slate-200 focus:outline-none focus:border-primary-500" />
          <p class="field-err text-[11px] text-rose-500 mt-1 hidden"></p>
        </div>
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Day of Week</label>
          <select name="day" class="w-full px-3.5 py-2 text-[13px] rounded-xl border border-slate-200 bg-white">
            ${DAYS.map(d => `<option value="${d}" ${(existing ? existing.day : 'Thu') === d ? 'selected' : ''}>${d}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Status</label>
          <select name="status" class="w-full px-3.5 py-2 text-[13px] rounded-xl border border-slate-200 bg-white">
            ${['Completed', 'Processing', 'Refund', 'Failed'].map(s => `<option value="${s}" ${(existing ? existing.status : 'Completed') === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
        <button type="button" data-click="${actions(['closeModal'])}" class="px-4 py-2 rounded-full border border-slate-200 text-[12.5px] font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
        <button type="submit" class="px-5 py-2 rounded-full bg-primary-600 hover:bg-primary-700 text-white text-[12.5px] font-semibold shadow-xs">${isEdit ? 'Save changes' : 'Create order'}</button>
      </div>
    </form>
  `);
}

function submitOrderForm(e, editId) {
  e.preventDefault();
  const form = e.target;
  const data = Object.fromEntries(new FormData(form).entries());
  let valid = true;

  const setErr = (field, msg) => {
    const inp = form.querySelector(`[name="${field}"]`);
    const errEl = inp && inp.parentElement.querySelector('.field-err');
    if (errEl) {
      errEl.textContent = msg || '';
      errEl.classList.toggle('hidden', !msg);
    }
    if (msg) valid = false;
  };

  setErr('customer', !data.customer.trim() ? 'Customer name is required.' : '');
  setErr('email', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim()) ? 'Enter a valid email address.' : '');
  setErr('product', !data.product.trim() ? 'Product name is required.' : '');
  setErr('amount', !(Number(data.amount) > 0) ? 'Amount must be greater than 0.' : '');
  if (!valid) return;

  if (editId) {
    const idx = appData.orders.findIndex(o => o.id === editId);
    if (idx !== -1) {
      appData.orders[idx] = {
        ...appData.orders[idx],
        customer: data.customer.trim(),
        email: data.email.trim(),
        product: data.product.trim(),
        category: data.category,
        day: data.day,
        amount: Number(data.amount),
        status: data.status
      };
      showToast(`Order ${editId} updated & charts synced`, 'success');
    }
  } else {
    const nextNum = 9415 + appData.orders.length;
    const newOrder = {
      id: `ORD-${nextNum}`,
      customer: data.customer.trim(),
      email: data.email.trim(),
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&q=80',
      product: data.product.trim(),
      category: data.category,
      day: data.day,
      amount: Number(data.amount),
      items: Math.max(1, Math.round(Number(data.amount) / 120)),
      status: data.status,
      date: new Date().toISOString().slice(0, 10),
      payment: 'Visa •• 4242'
    };
    appData.orders.unshift(newOrder);
    showToast(`New order ${newOrder.id} created!`, 'success');
  }

  saveData();
  closeModal();
  updateSidebarBadges();
  renderCurrentPage();
}

function quickCycleOrderStatus(id) {
  const cycle = ['Completed', 'Processing', 'Refund', 'Failed'];
  const order = appData.orders.find(o => o.id === id);
  if (!order) return;
  const next = cycle[(cycle.indexOf(order.status) + 1) % cycle.length];
  order.status = next;
  saveData();
  renderCurrentPage();
  showToast(`${id} status changed to ${next}`, 'info');
}

function bulkUpdateOrdersStatus(tableKey, status) {
  const selected = uiState.tables[tableKey].selected;
  appData.orders.forEach(o => { if (selected.has(o.id)) o.status = status; });
  const count = selected.size;
  selected.clear();
  saveData();
  renderCurrentPage();
  showToast(`${count} orders updated to ${status}`, 'success');
}

/* --- PRODUCT CREATE / UPDATE MODAL (With Live Image Preview) --- */
function openProductFormModal(editId = null) {
  const existing = editId ? appData.products.find(p => p.id === editId) : null;
  const isEdit = !!existing;
  const defaultImg = existing ? existing.image : 'https://images.unsplash.com/photo-1556906781-9a412961c28c?auto=format&fit=crop&w=160&q=80';

  openModal(isEdit ? `Edit Product — ${existing.sku}` : 'Add New Product', `
    <form data-submit="${actions(['submitProductForm', editId || ''])}" novalidate class="space-y-4">
      <div class="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
        <img id="prd-img-preview" src="${escapeHTML(defaultImg)}" data-avatar-name="PR" data-avatar-color="#4F46E5" alt="" loading="lazy" class="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0" />
        <div class="flex-1 min-w-0">
          <label class="block text-[11.5px] font-semibold text-slate-700 mb-1">Product Image URL</label>
          <input name="image" value="${escapeHTML(defaultImg)}" data-input="${actions(['setImagePreview', 'prd-img-preview'])}" placeholder="https://..." class="w-full px-3 py-1.5 text-[12px] bg-white rounded-lg border border-slate-200 focus:outline-none focus:border-primary-500" />
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Product Name *</label>
          <input name="name" value="${escapeHTML(existing ? existing.name : '')}" placeholder="e.g. HyperGlide Pro Tee" class="w-full px-3.5 py-2 text-[13px] rounded-xl border border-slate-200 focus:outline-none focus:border-primary-500" />
          <p class="field-err text-[11px] text-rose-500 mt-1 hidden"></p>
        </div>
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">SKU Code *</label>
          <input name="sku" value="${escapeHTML(existing ? existing.sku : 'HR-NEW-' + Math.floor(100 + Math.random() * 899))}" class="w-full px-3.5 py-2 text-[13px] rounded-xl border border-slate-200 focus:outline-none focus:border-primary-500" />
          <p class="field-err text-[11px] text-rose-500 mt-1 hidden"></p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Category</label>
          <select name="category" class="w-full px-3 py-2 text-[13px] rounded-xl border border-slate-200 bg-white">
            ${CATEGORIES.map(c => `<option value="${c.id}" ${existing && existing.category === c.id ? 'selected' : ''}>${c.id}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Price (USD) *</label>
          <input name="price" type="number" step="0.01" min="1" value="${existing ? existing.price : 98}" class="w-full px-3 py-2 text-[13px] rounded-xl border border-slate-200" />
          <p class="field-err text-[11px] text-rose-500 mt-1 hidden"></p>
        </div>
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Stock Units *</label>
          <input name="stock" type="number" min="0" value="${existing ? existing.stock : 35}" class="w-full px-3 py-2 text-[13px] rounded-xl border border-slate-200" />
          <p class="field-err text-[11px] text-rose-500 mt-1 hidden"></p>
        </div>
      </div>

      <div class="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
        <button type="button" data-click="${actions(['closeModal'])}" class="px-4 py-2 rounded-full border border-slate-200 text-[12.5px] font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
        <button type="submit" class="px-5 py-2 rounded-full bg-primary-600 hover:bg-primary-700 text-white text-[12.5px] font-semibold shadow-xs">${isEdit ? 'Update product' : 'Add product'}</button>
      </div>
    </form>
  `);
}

function submitProductForm(e, editId) {
  e.preventDefault();
  const form = e.target;
  const data = Object.fromEntries(new FormData(form).entries());
  let valid = true;
  const setErr = (field, msg) => {
    const inp = form.querySelector(`[name="${field}"]`);
    const errEl = inp && inp.parentElement.querySelector('.field-err');
    if (errEl) { errEl.textContent = msg || ''; errEl.classList.toggle('hidden', !msg); }
    if (msg) valid = false;
  };

  setErr('name', !data.name.trim() ? 'Product name required.' : '');
  setErr('sku', !data.sku.trim() ? 'SKU code required.' : '');
  setErr('price', !(Number(data.price) > 0) ? 'Invalid price.' : '');
  setErr('stock', Number(data.stock) < 0 || data.stock === '' ? 'Stock cannot be negative.' : '');
  if (!valid) return;

  if (editId) {
    const idx = appData.products.findIndex(p => p.id === editId);
    if (idx !== -1) {
      appData.products[idx] = {
        ...appData.products[idx],
        name: data.name.trim(),
        sku: data.sku.trim(),
        category: data.category,
        price: Number(data.price),
        stock: Number(data.stock),
        image: data.image.trim() || appData.products[idx].image
      };
      showToast(`Product "${data.name.trim()}" updated`, 'success');
    }
  } else {
    appData.products.unshift({
      id: 'PRD-' + (112 + appData.products.length),
      sku: data.sku.trim(),
      name: data.name.trim(),
      category: data.category,
      price: Number(data.price),
      stock: Number(data.stock),
      sales: 0,
      rating: 5.0,
      image: data.image.trim() || makeFallbackAvatar(data.name, '#4F46E5')
    });
    showToast(`Product "${data.name.trim()}" added to catalog`, 'success');
  }

  saveData();
  closeModal();
  updateSidebarBadges();
  renderCurrentPage();
}

function bulkRestockProducts() {
  const selected = uiState.tables.products.selected;
  appData.products.forEach(p => { if (selected.has(p.id)) p.stock = Number(p.stock) + 25; });
  const n = selected.size;
  selected.clear();
  saveData();
  renderCurrentPage();
  showToast(`Added +25 stock units to ${n} products`, 'success');
}

/* --- CUSTOMER CREATE / UPDATE MODAL --- */
function openCustomerFormModal(editId = null) {
  const existing = editId ? appData.customers.find(c => c.id === editId) : null;
  const isEdit = !!existing;
  const defaultAvatar = existing ? existing.avatar : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&q=80';

  openModal(isEdit ? `Edit Customer — ${existing.name}` : 'Add New Customer', `
    <form data-submit="${actions(['submitCustomerForm', editId || ''])}" novalidate class="space-y-4">
      <div class="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
        <img id="cus-avatar-preview" src="${escapeHTML(defaultAvatar)}" data-avatar-name="CU" data-avatar-color="#4F46E5" alt="" loading="lazy" class="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0" />
        <div class="flex-1 min-w-0">
          <label class="block text-[11.5px] font-semibold text-slate-700 mb-1">Avatar URL</label>
          <input name="avatar" value="${escapeHTML(defaultAvatar)}" data-input="${actions(['setImagePreview', 'cus-avatar-preview'])}" class="w-full px-3 py-1.5 text-[12px] bg-white rounded-lg border border-slate-200" />
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Full Name *</label>
          <input name="name" value="${escapeHTML(existing ? existing.name : '')}" class="w-full px-3.5 py-2 text-[13px] rounded-xl border border-slate-200" />
          <p class="field-err text-[11px] text-rose-500 mt-1 hidden"></p>
        </div>
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Email Address *</label>
          <input name="email" type="email" value="${escapeHTML(existing ? existing.email : '')}" class="w-full px-3.5 py-2 text-[13px] rounded-xl border border-slate-200" />
          <p class="field-err text-[11px] text-rose-500 mt-1 hidden"></p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Location</label>
          <input name="location" value="${escapeHTML(existing ? existing.location : 'New York, US')}" class="w-full px-3 py-2 text-[13px] rounded-xl border border-slate-200" />
        </div>
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Lifetime Spent ($)</label>
          <input name="spent" type="number" step="0.01" min="0" value="${existing ? existing.spent : 450}" class="w-full px-3 py-2 text-[13px] rounded-xl border border-slate-200" />
        </div>
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Tier</label>
          <select name="tier" class="w-full px-3 py-2 text-[13px] rounded-xl border border-slate-200 bg-white">
            ${['VIP', 'Returning', 'New'].map(t => `<option value="${t}" ${(existing ? existing.tier : 'Returning') === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
        <button type="button" data-click="${actions(['closeModal'])}" class="px-4 py-2 rounded-full border border-slate-200 text-[12.5px] font-semibold text-slate-600">Cancel</button>
        <button type="submit" class="px-5 py-2 rounded-full bg-primary-600 hover:bg-primary-700 text-white text-[12.5px] font-semibold">${isEdit ? 'Save changes' : 'Add customer'}</button>
      </div>
    </form>
  `);
}

function submitCustomerForm(e, editId) {
  e.preventDefault();
  const form = e.target;
  const data = Object.fromEntries(new FormData(form).entries());
  let valid = true;
  const setErr = (field, msg) => {
    const inp = form.querySelector(`[name="${field}"]`);
    const errEl = inp && inp.parentElement.querySelector('.field-err');
    if (errEl) { errEl.textContent = msg || ''; errEl.classList.toggle('hidden', !msg); }
    if (msg) valid = false;
  };
  setErr('name', !data.name.trim() ? 'Name is required.' : '');
  setErr('email', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim()) ? 'Valid email required.' : '');
  if (!valid) return;

  if (editId) {
    const idx = appData.customers.findIndex(c => c.id === editId);
    if (idx !== -1) {
      appData.customers[idx] = {
        ...appData.customers[idx],
        name: data.name.trim(),
        email: data.email.trim(),
        location: data.location.trim() || 'Remote',
        spent: Number(data.spent) || 0,
        tier: data.tier,
        avatar: data.avatar.trim() || appData.customers[idx].avatar
      };
      showToast(`Customer profile updated`, 'success');
    }
  } else {
    appData.customers.unshift({
      id: 'CUS-' + (310 + appData.customers.length),
      name: data.name.trim(),
      email: data.email.trim(),
      location: data.location.trim() || 'New York, US',
      ordersCount: 1,
      spent: Number(data.spent) || 0,
      tier: data.tier,
      joined: new Date().toISOString().slice(0, 10),
      avatar: data.avatar.trim() || makeFallbackAvatar(data.name, '#4F46E5')
    });
    showToast(`Customer "${data.name.trim()}" added`, 'success');
  }

  saveData();
  closeModal();
  updateSidebarBadges();
  renderCurrentPage();
}

/* --- CAMPAIGN CREATE / UPDATE MODAL --- */
function openCampaignFormModal(editId = null) {
  const existing = editId ? appData.campaigns.find(c => c.id === editId) : null;
  const isEdit = !!existing;
  openModal(isEdit ? 'Edit Campaign' : 'Add Acquisition Campaign', `
    <form data-submit="${actions(['submitCampaignForm', editId || ''])}" class="space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Channel *</label>
          <input name="channel" required value="${escapeHTML(existing ? existing.channel : 'YouTube Shorts')}" class="w-full px-3.5 py-2 text-[13px] rounded-xl border border-slate-200" />
        </div>
        <div>
          <label class="block text-[12px] font-semibold text-slate-700 mb-1">Campaign Name *</label>
          <input name="campaign" required value="${escapeHTML(existing ? existing.campaign : '')}" placeholder="e.g. Q1 Running Series" class="w-full px-3.5 py-2 text-[13px] rounded-xl border border-slate-200" />
        </div>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <label class="block text-[11.5px] font-semibold text-slate-700 mb-1">Visits</label>
          <input name="visits" type="number" min="0" value="${existing ? existing.visits : 12000}" class="w-full px-3 py-2 text-[13px] rounded-xl border border-slate-200" />
        </div>
        <div>
          <label class="block text-[11.5px] font-semibold text-slate-700 mb-1">Conversions</label>
          <input name="conversions" type="number" min="0" value="${existing ? existing.conversions : 380}" class="w-full px-3 py-2 text-[13px] rounded-xl border border-slate-200" />
        </div>
        <div>
          <label class="block text-[11.5px] font-semibold text-slate-700 mb-1">Revenue ($)</label>
          <input name="revenue" type="number" min="0" value="${existing ? existing.revenue : 14800}" class="w-full px-3 py-2 text-[13px] rounded-xl border border-slate-200" />
        </div>
        <div>
          <label class="block text-[11.5px] font-semibold text-slate-700 mb-1">ROAS (x)</label>
          <input name="roas" type="number" step="0.1" min="0" value="${existing ? existing.roas : 4.5}" class="w-full px-3 py-2 text-[13px] rounded-xl border border-slate-200" />
        </div>
      </div>
      <div class="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
        <button type="button" data-click="${actions(['closeModal'])}" class="px-4 py-2 rounded-full border border-slate-200 text-[12.5px] font-semibold text-slate-600">Cancel</button>
        <button type="submit" class="px-5 py-2 rounded-full bg-primary-600 hover:bg-primary-700 text-white text-[12.5px] font-semibold">${isEdit ? 'Save changes' : 'Launch campaign'}</button>
      </div>
    </form>
  `);
}

function submitCampaignForm(e, editId) {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());
  if (!data.campaign.trim() || !data.channel.trim()) return;
  if (editId) {
    const idx = appData.campaigns.findIndex(c => c.id === editId);
    if (idx !== -1) {
      appData.campaigns[idx] = {
        ...appData.campaigns[idx],
        channel: data.channel.trim(),
        campaign: data.campaign.trim(),
        visits: Number(data.visits) || 0,
        conversions: Number(data.conversions) || 0,
        revenue: Number(data.revenue) || 0,
        roas: Number(data.roas) || 0
      };
      showToast('Campaign metrics updated', 'success');
    }
  } else {
    appData.campaigns.unshift({
      id: 'CMP-' + (10 + appData.campaigns.length),
      channel: data.channel.trim(),
      campaign: data.campaign.trim(),
      visits: Number(data.visits) || 0,
      conversions: Number(data.conversions) || 0,
      revenue: Number(data.revenue) || 0,
      roas: Number(data.roas) || 0,
      status: 'Active'
    });
    showToast('New campaign created', 'success');
  }
  saveData();
  closeModal();
  renderCurrentPage();
}

function toggleCampaignStatus(id) {
  const c = appData.campaigns.find(x => x.id === id);
  if (!c) return;
  c.status = c.status === 'Active' ? 'Paused' : 'Active';
  saveData();
  renderCurrentPage();
  showToast(`Campaign ${c.campaign} is now ${c.status}`, 'info');
}

/* --- DELETE & BULK DELETE WITH CONFIRMATION MODAL --- */
function confirmDeleteEntity(collection, id, label) {
  openModal('Confirm Deletion', `
    <div class="space-y-4">
      <div class="flex items-start gap-3 p-3.5 rounded-2xl bg-rose-50 border border-rose-100">
        <div class="w-9 h-9 rounded-full bg-white text-rose-600 flex items-center justify-center shrink-0 shadow-xs">
          <i data-lucide="trash-2" class="w-4 h-4"></i>
        </div>
        <div>
          <p class="text-[13.5px] font-semibold text-slate-900">Delete "${escapeHTML(label)}"?</p>
          <p class="text-[12px] text-slate-500 mt-0.5">This action permanently removes the record and recalculates all KPIs and charts in real time.</p>
        </div>
      </div>
      <div class="flex justify-end gap-2.5">
        <button data-click="${actions(['closeModal'])}" class="px-4 py-2 rounded-full border border-slate-200 text-[12.5px] font-semibold text-slate-600">Cancel</button>
        <button data-click="${actions(['executeDeleteEntity', collection, id])}" class="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[12.5px] font-semibold">Yes, Delete</button>
      </div>
    </div>
  `);
}

function executeDeleteEntity(collection, id) {
  if (!Array.isArray(appData[collection])) return;
  appData[collection] = appData[collection].filter(item => item.id !== id);
  Object.values(uiState.tables).forEach(t => t.selected.delete(id));
  saveData();
  closeModal();
  closeDrawer();
  updateSidebarBadges();
  renderCurrentPage();
  showToast('Record deleted & dashboard synced', 'success');
}

function bulkDeleteEntities(collection, tableKey) {
  const selected = uiState.tables[tableKey].selected;
  const count = selected.size;
  if (!count) return;
  openModal('Bulk Delete Confirmation', `
    <div class="space-y-4">
      <p class="text-[13.5px] text-slate-700">Are you sure you want to permanently delete <b>${count} selected records</b> from ${collection}?</p>
      <div class="flex justify-end gap-2.5">
        <button data-click="${actions(['closeModal'])}" class="px-4 py-2 rounded-full border border-slate-200 text-[12.5px] font-semibold text-slate-600">Cancel</button>
        <button data-click="${actions(['executeBulkDelete', collection, tableKey])}" class="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[12.5px] font-semibold">Delete ${count} items</button>
      </div>
    </div>
  `);
}

function executeBulkDelete(collection, tableKey) {
  const selected = uiState.tables[tableKey].selected;
  const count = selected.size;
  appData[collection] = appData[collection].filter(item => !selected.has(item.id));
  selected.clear();
  saveData();
  closeModal();
  updateSidebarBadges();
  renderCurrentPage();
  showToast(`${count} records removed`, 'success');
}

function openDetailDrawer(type, id) {
  if (type === 'order') {
    const o = appData.orders.find(x => x.id === id);
    if (!o) return;
    openDrawer('Order Details', o.id, `
      <div class="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
        <img src="${escapeHTML(o.avatar)}" data-avatar-name="${escapeHTML(o.customer)}" data-avatar-color="#4F46E5" alt="" loading="lazy" class="w-11 h-11 rounded-full object-cover" />
        <div>
          <div class="font-semibold text-slate-900">${escapeHTML(o.customer)}</div>
          <div class="text-[12px] text-slate-500">${escapeHTML(o.email)}</div>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div class="p-3.5 rounded-2xl border border-slate-100"><div class="text-[11px] text-slate-400">Total Amount</div><div class="font-display text-[18px] font-bold text-slate-900 mt-0.5">${formatCurrency(o.amount)}</div></div>
        <div class="p-3.5 rounded-2xl border border-slate-100"><div class="text-[11px] text-slate-400">Status</div><div class="mt-1"><span class="px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold border ${getStatusBadge(o.status)}">${escapeHTML(o.status)}</span></div></div>
      </div>
      <div class="space-y-2.5 text-[13px]">
        <div class="flex justify-between py-2 border-b border-slate-100"><span class="text-slate-400">Product</span><span class="font-semibold text-slate-800">${escapeHTML(o.product)}</span></div>
        <div class="flex justify-between py-2 border-b border-slate-100"><span class="text-slate-400">Category</span><span class="font-medium text-slate-700">${escapeHTML(o.category)}</span></div>
        <div class="flex justify-between py-2 border-b border-slate-100"><span class="text-slate-400">Order Date</span><span class="text-slate-700">${formatDate(o.date)} (${escapeHTML(o.day)})</span></div>
        <div class="flex justify-between py-2 border-b border-slate-100"><span class="text-slate-400">Units Included</span><span class="text-slate-700">${o.items} items</span></div>
        <div class="flex justify-between py-2"><span class="text-slate-400">Payment Method</span><span class="text-slate-700">${escapeHTML(o.payment || 'Visa •• 4242')}</span></div>
      </div>
    `, `
      <button data-click="${actions(['closeDrawer'], ['openOrderFormModal', o.id])}" class="px-4 py-2 rounded-full bg-primary-600 text-white text-[12.5px] font-semibold hover:bg-primary-700">Edit Order</button>
      <button data-click="${actions(['confirmDeleteEntity', 'orders', o.id, o.id])}" class="px-4 py-2 rounded-full bg-rose-50 text-rose-600 text-[12.5px] font-semibold hover:bg-rose-100">Delete</button>
    `);
  } else if (type === 'product') {
    const p = appData.products.find(x => x.id === id);
    if (!p) return;
    const stockStatus = p.stock === 0 ? 'Out of Stock' : (p.stock <= 12 ? 'Low Stock' : 'In Stock');
    openDrawer('Product SKU', p.name, `
      <img src="${escapeHTML(p.image)}" data-avatar-name="${escapeHTML(p.name)}" data-avatar-color="#4F46E5" alt="" loading="lazy" class="w-full h-44 rounded-2xl object-cover border border-slate-200" />
      <div class="grid grid-cols-2 gap-3">
        <div class="p-3.5 rounded-2xl bg-primary-50/70"><div class="text-[11px] text-primary-600 font-medium">Retail Price</div><div class="font-display text-[20px] font-bold text-slate-900 mt-0.5">${formatCurrency(p.price)}</div></div>
        <div class="p-3.5 rounded-2xl bg-slate-50"><div class="text-[11px] text-slate-500 font-medium">Available Stock</div><div class="font-display text-[20px] font-bold text-slate-900 mt-0.5">${p.stock} units</div></div>
      </div>
      <div class="space-y-2.5 text-[13px]">
        <div class="flex justify-between py-2 border-b border-slate-100"><span class="text-slate-400">SKU</span><span class="font-semibold text-slate-800">${escapeHTML(p.sku)}</span></div>
        <div class="flex justify-between py-2 border-b border-slate-100"><span class="text-slate-400">Category</span><span class="font-medium text-slate-700">${escapeHTML(p.category)}</span></div>
        <div class="flex justify-between py-2 border-b border-slate-100"><span class="text-slate-400">Inventory Health</span><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusBadge(stockStatus)}">${stockStatus}</span></div>
        <div class="flex justify-between py-2"><span class="text-slate-400">Total Units Sold</span><span class="font-semibold text-slate-800">${formatNumber(p.sales)} (★ ${p.rating})</span></div>
      </div>
    `, `
      <button data-click="${actions(['closeDrawer'], ['openProductFormModal', p.id])}" class="px-4 py-2 rounded-full bg-primary-600 text-white text-[12.5px] font-semibold hover:bg-primary-700">Edit Product</button>
    `);
  } else if (type === 'customer') {
    const c = appData.customers.find(x => x.id === id);
    if (!c) return;
    openDrawer('Customer Profile', c.name, `
      <div class="flex items-center gap-3.5">
        <img src="${escapeHTML(c.avatar)}" data-avatar-name="${escapeHTML(c.name)}" data-avatar-color="#6366F1" alt="" loading="lazy" class="w-16 h-16 rounded-full object-cover ring-2 ring-primary-100" />
        <div>
          <div class="font-display text-[17px] font-bold text-slate-900">${escapeHTML(c.name)}</div>
          <div class="text-[12.5px] text-slate-500">${escapeHTML(c.email)}</div>
          <span class="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusBadge(c.tier)}">${escapeHTML(c.tier)} Member</span>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div class="p-3.5 rounded-2xl bg-primary-50/70"><div class="text-[11px] text-primary-600">Lifetime Spent</div><div class="font-display text-[19px] font-bold text-slate-900 mt-0.5">${formatCurrency(c.spent)}</div></div>
        <div class="p-3.5 rounded-2xl bg-slate-50"><div class="text-[11px] text-slate-500">Total Orders</div><div class="font-display text-[19px] font-bold text-slate-900 mt-0.5">${c.ordersCount}</div></div>
      </div>
      <div class="space-y-2.5 text-[13px]">
        <div class="flex justify-between py-2 border-b border-slate-100"><span class="text-slate-400">Location</span><span class="text-slate-800 font-medium">${escapeHTML(c.location)}</span></div>
        <div class="flex justify-between py-2"><span class="text-slate-400">Member Since</span><span class="text-slate-800 font-medium">${formatDate(c.joined)}</span></div>
      </div>
    `, `
      <button data-click="${actions(['closeDrawer'], ['openCustomerFormModal', c.id])}" class="px-4 py-2 rounded-full bg-primary-600 text-white text-[12.5px] font-semibold hover:bg-primary-700">Edit Customer</button>
    `);
  }
}

function openReviewsModerationDrawer() {
  const renderList = () => {
    if (!appData.pendingReviews.length) {
      return `<div class="py-12 text-center text-slate-400 text-[13px]">All customer reviews have been moderated!</div>`;
    }
    return appData.pendingReviews.map(r => `
      <div class="p-4 rounded-2xl border border-slate-200/70 bg-slate-50/50 space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-[13px] font-semibold text-slate-900">${escapeHTML(r.author)}</span>
          <span class="text-[11px] text-amber-500 font-bold">${'★'.repeat(r.rating)}</span>
        </div>
        <div class="text-[11.5px] font-medium text-primary-600">${escapeHTML(r.product)} · ${escapeHTML(r.date)}</div>
        <p class="text-[12.5px] text-slate-600 leading-relaxed">"${escapeHTML(r.text)}"</p>
        <div class="flex items-center gap-2 pt-1">
          <button data-click="${actions(['moderateReview', r.id, true])}" class="px-3 py-1 rounded-full bg-emerald-600 text-white text-[11.5px] font-semibold hover:bg-emerald-700">Approve</button>
          <button data-click="${actions(['moderateReview', r.id, false])}" class="px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-600 text-[11.5px] font-semibold hover:text-rose-600">Dismiss</button>
        </div>
      </div>
    `).join('');
  };
  openDrawer('Moderation Queue', `Pending Reviews (${appData.pendingReviews.length})`, `<div class="space-y-3">${renderList()}</div>`, `
    <button data-click="${actions(['closeDrawer'])}" class="px-4 py-2 rounded-full border border-slate-200 text-[12.5px] font-semibold text-slate-600">Done</button>
  `);
}

function moderateReview(id, approved) {
  appData.pendingReviews = appData.pendingReviews.filter(r => r.id !== id);
  saveData();
  renderCurrentPage();
  openReviewsModerationDrawer();
  showToast(approved ? 'Review published to storefront' : 'Review dismissed', approved ? 'success' : 'info');
}

function openAttentionSummaryDrawer() {
  const att = computeDashboardStats().attention;
  openDrawer('Operational Center', 'All Action Items', `
    <p class="text-[12.5px] text-slate-500">Click any category below to jump straight into the filtered workspace.</p>
    <div class="space-y-2.5">
      ${renderAttentionRow('ban', 'bg-rose-50 text-rose-500', 'Out of stock SKUs', 'Immediate replenishment required', att.outOfStock, 'bg-rose-50 text-rose-600', actions(['closeDrawer'], ['navigateTo', 'products', { stockStatus: 'Out of Stock' }]))}
      ${renderAttentionRow('alert-triangle', 'bg-amber-50 text-amber-500', 'Low stock alerts', 'Under 12 units remaining', att.lowStock, 'bg-amber-50 text-amber-700', actions(['closeDrawer'], ['navigateTo', 'products', { stockStatus: 'Low Stock' }]))}
      ${renderAttentionRow('clock', 'bg-primary-50 text-primary-600', 'Pending reviews', 'Approve or dismiss customer feedback', att.pendingReviews, 'bg-primary-50 text-primary-700', 'openReviewsModerationDrawer()')}
      ${renderAttentionRow('x-circle', 'bg-rose-50 text-rose-500', 'Failed payments', 'Declined cards needing follow-up', att.failedPayments, 'bg-rose-50 text-rose-600', actions(['closeDrawer'], ['navigateTo', 'orders', { orderStatus: 'Failed' }]))}
      ${renderAttentionRow('shield-alert', 'bg-slate-100 text-slate-600', 'Refund requests', 'Review customer returns', att.refundRequests, 'bg-slate-100 text-slate-700', actions(['closeDrawer'], ['navigateTo', 'orders', { orderStatus: 'Refund' }]))}
    </div>
  `, `<button data-click="${actions(['closeDrawer'])}" class="px-4 py-2 rounded-full bg-primary-600 text-white text-[12.5px] font-semibold">Close</button>`);
}

function openExportModal() {
  openModal('Export Heroes Commerce Report', `
    <div class="space-y-4">
      <p class="text-[13px] text-slate-600">Download all orders as a spreadsheet or save a copy of the demo data in JSON.</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button data-click="${actions(['exportReportCSV'], ['closeModal'])}" class="p-4 rounded-2xl border border-slate-200 hover:border-primary-400 hover:bg-primary-50/40 text-left transition-all">
          <i data-lucide="file-spreadsheet" class="w-5 h-5 text-primary-600 mb-2"></i>
          <div class="text-[13.5px] font-semibold text-slate-900">Orders Report (.CSV)</div>
          <div class="text-[11.5px] text-slate-400 mt-0.5">All ${appData.orders.length} transactions ready for Excel</div>
        </button>
        <button data-click="${actions(['exportReportJSON'], ['closeModal'])}" class="p-4 rounded-2xl border border-slate-200 hover:border-primary-400 hover:bg-primary-50/40 text-left transition-all">
          <i data-lucide="file-json" class="w-5 h-5 text-amber-500 mb-2"></i>
          <div class="text-[13.5px] font-semibold text-slate-900">Full Store Snapshot (.JSON)</div>
          <div class="text-[11.5px] text-slate-400 mt-0.5">Orders, products, customers & campaigns</div>
        </button>
      </div>
    </div>
  `);
}

function exportReportCSV() {
  const headers = ['Order ID', 'Customer', 'Email', 'Product', 'Category', 'Day', 'Amount', 'Status', 'Date'];
  const lines = [headers.join(',')].concat(
    appData.orders.map(o => [o.id, o.customer, o.email, o.product, o.category, o.day, o.amount, o.status, o.date].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
  );
  downloadBlob(lines.join('\n'), `heroes-orders-${uiState.globalPeriod.toLowerCase().replace(/\s+/g, '-')}.csv`, 'text/csv;charset=utf-8;');
  showToast('Orders CSV report downloaded', 'success');
}

function exportReportJSON() {
  downloadBlob(JSON.stringify(appData, null, 2), 'heroes-commerce-snapshot.json', 'application/json');
  showToast('Full store JSON snapshot downloaded', 'success');
}

function downloadBlob(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function openSettingsModal() {
  openModal('Store Preferences', `
    <div class="space-y-4">
      <div class="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
        <div class="flex justify-between text-[13px]"><span class="text-slate-500">Store Name</span><span class="font-semibold text-slate-900">Heroes Official Store</span></div>
        <div class="flex justify-between text-[13px]"><span class="text-slate-500">Primary Currency</span><span class="font-semibold text-slate-900">USD ($)</span></div>
        <div class="flex justify-between text-[13px]"><span class="text-slate-500">Weekly Revenue Goal</span><span class="font-semibold text-primary-600">$20,000 / day</span></div>
      </div>
      <div class="flex justify-end gap-2">
        <button data-click="${actions(['closeModal'])}" class="px-5 py-2 rounded-full bg-primary-600 text-white text-[12.5px] font-semibold">Done</button>
      </div>
    </div>
  `);
}


function confirmResetDefaultData() {
  openModal('Reset demo data?', `
    <div class="space-y-4">
      <p class="text-[13px] text-slate-600">This will restore all original Heroes orders, products, customers, campaigns, and notifications to their factory defaults.</p>
      <div class="flex justify-end gap-2.5">
        <button data-click="${actions(['closeModal'])}" class="px-4 py-2 rounded-full border border-slate-200 text-[12.5px] font-semibold text-slate-600">Cancel</button>
        <button data-click="${actions(['executeResetDefaultData'])}" class="px-5 py-2 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-[12.5px] font-semibold">Reset demo data</button>
      </div>
    </div>
  `);
}

function executeResetDefaultData() {
  resetData();
  uiState.activeDayFilter = null;
  uiState.activeCategoryFilter = null;
  uiState.hiddenCategories.clear();
  Object.values(uiState.tables).forEach(t => { t.selected.clear(); t.search = ''; t.status = 'All'; if ('category' in t) t.category = 'All'; t.page = 1; });
  closeModal();
  updateSidebarBadges();
  renderCurrentPage();
  showToast('Demo data restored', 'success');
}

function openDemoInfo() {
  openModal('About this demo', `
    <div class="space-y-4">
      <p class="text-[13px] leading-relaxed text-slate-600">This workspace uses sample data. Changes are saved in this browser and are not shared with other visitors.</p>
      <div class="flex justify-end">
        <button data-click="${actions(['closeModal'])}" class="px-5 py-2 rounded-full bg-primary-600 text-white text-[12.5px] font-semibold">Done</button>
      </div>
    </div>
  `);
}

function listenForActions(type, handlers, invoke) {
  const attribute = `data-${type}`;
  document.addEventListener(type, event => {
    const control = event.target.closest(`[${attribute}]`);
    if (!control || (control.hasAttribute('data-backdrop') && control !== event.target)) return;
    for (const [name, ...args] of JSON.parse(control.getAttribute(attribute))) {
      if (Object.hasOwn(handlers, name)) invoke(handlers[name], event, control, args);
    }
  });
}

// Template actions are explicit function calls, never executable markup.
listenForActions('click', {
  bulkDeleteEntities,
  bulkRestockProducts,
  bulkUpdateOrdersStatus,
  clearChartCrossFilters,
  clearGlobalSearch,
  closeAllDropdowns,
  closeDrawer,
  closeModal,
  confirmDeleteEntity,
  confirmResetDefaultData,
  executeBulkDelete,
  executeDeleteEntity,
  executeResetDefaultData,
  exportReportCSV,
  exportReportJSON,
  markAllNotificationsRead,
  moderateReview,
  navigateTo,
  openAttentionSummaryDrawer,
  openCampaignFormModal,
  openCustomerFormModal,
  openDemoInfo,
  openDetailDrawer,
  openExportModal,
  openOrderFormModal,
  openProductFormModal,
  openSettingsModal,
  quickCycleOrderStatus,
  resetTableFilters: tableKey => resetTableFilters(tableKey, renderCurrentPage),
  setGlobalPeriod,
  setMetricsPeriod,
  setRevenueRange,
  setTablePage,
  setTableSort,
  toggleCampaignStatus,
  toggleCategorySeries,
  toggleDropdown,
  toggleMobileSidebar,
  toggleNotificationRead,
  toggleSidebarCollapse,
}, (handler, _event, _control, args) => handler(...args));

listenForActions('input', {
  setTableSearch: (input, tableKey) => setTableSearch(tableKey, input),
  setImagePreview: (input, id) => { document.getElementById(id).src = input.value; },
}, (handler, _event, control, args) => handler(control, ...args));

listenForActions('change', {
  setTablePerPage: (control, tableKey) => setTablePerPage(tableKey, control.value),
  setTableFilter: (control, tableKey, field) => setTableFilter(tableKey, field, control.value),
  toggleRowSelection: (_control, ...args) => toggleRowSelection(...args),
  toggleSelectAllPage: (_control, ...args) => toggleSelectAllPage(...args),
}, (handler, _event, control, args) => handler(control, ...args));

listenForActions('submit', {
  submitOrderForm, submitProductForm, submitCustomerForm, submitCampaignForm,
}, (handler, event, _control, args) => handler(event, ...args));

const globalSearch = document.getElementById('global-search-input');
for (const type of ['input', 'focus']) {
  globalSearch.addEventListener(type, () => handleGlobalSearch(globalSearch.value));
}

document.addEventListener('click', ({ target }) => {
  if (!target.closest('.dropdown-panel, [aria-controls$="-dropdown"], #global-search-input')) {
    closeAllDropdowns();
  }
});

document.addEventListener('keydown', event => {
  const dialog = document.querySelector('#modal-overlay:not(.hidden) [role="dialog"], #drawer-overlay:not(.hidden) [role="dialog"]');
  if (event.key === 'Escape') {
    if (dialog?.id === 'modal-container') closeModal();
    else if (dialog?.id === 'drawer-container') closeDrawer();
    else {
      closeAllDropdowns();
      toggleMobileSidebar(false);
    }
  } else if (event.key === 'Tab' && dialog) {
    const controls = [...dialog.querySelectorAll('button, input, select, textarea, a[href]')]
      .filter(control => !control.disabled && control.getClientRects().length);
    const edge = event.shiftKey ? controls[0] : controls.at(-1);
    if (edge === document.activeElement) {
      event.preventDefault();
      (event.shiftKey ? controls.at(-1) : controls[0]).focus();
    }
  }
});

installAvatarFallbacks();
navigateTo('overview');
