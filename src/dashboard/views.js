import { appData, uiState } from '../data/store.js';
import { escapeHTML, formatCurrency, formatNumber } from '../lib/format.js';
import { actions } from '../lib/ui.js';
import { computeDashboardStats, getStoreMetricsData } from './metrics.js';
import { initOverviewRevenueChart, initOrdersBreakdownChart, initAnalyticsCharts } from './charts.js';
import { renderOrdersTable, renderCampaignsTable, renderCustomersTable, renderProductsTable } from './tables.js';

export function renderOverviewPage(container, onDayFilter) {
  const stats = computeDashboardStats();
  const metrics = getStoreMetricsData(uiState.metricsPeriod, stats.returningRate);
  const periodWord = uiState.globalPeriod.toLowerCase();

  container.innerHTML = `
    <section class="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4" aria-label="Sales key figures">
      <!-- Revenue -->
      <div class="saas-card animate-stagger stagger-1 rounded-2xl bg-[#EEF2FF] border border-primary-100/80 px-3 sm:px-4 py-3.5 sm:py-4 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3.5">
        <div class="w-10 h-10 rounded-full bg-white flex items-center justify-center text-primary-600 shadow-xs shrink-0">
          <i data-lucide="credit-card" class="w-[18px] h-[18px]"></i>
        </div>
        <div class="min-w-0">
          <div class="text-[12px] font-medium text-slate-600">Revenue</div>
          <div class="flex items-baseline gap-1.5 mt-0.5 flex-wrap">
            <span class="font-display text-[21px] font-bold text-slate-900 tracking-tight" data-countup="${stats.totalRevenue}" data-count-type="currency-compact">${formatCurrency(stats.totalRevenue, true)}</span>
            <span class="text-[11.5px] text-slate-500">${escapeHTML(periodWord)}</span>
          </div>
        </div>
      </div>

      <!-- Orders -->
      <div class="saas-card animate-stagger stagger-2 rounded-2xl bg-[#FEF3C7]/75 border border-amber-200/60 px-3 sm:px-4 py-3.5 sm:py-4 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3.5">
        <div class="w-10 h-10 rounded-full bg-white flex items-center justify-center text-amber-600 shadow-xs shrink-0">
          <i data-lucide="shopping-bag" class="w-[18px] h-[18px]"></i>
        </div>
        <div class="min-w-0">
          <div class="text-[12px] font-medium text-slate-600">Orders</div>
          <div class="flex items-baseline gap-1.5 mt-0.5 flex-wrap">
            <span class="font-display text-[21px] font-bold text-slate-900 tracking-tight" data-countup="${stats.scaledOrders}" data-count-type="number">${formatNumber(stats.scaledOrders)}</span>
            <span class="text-[11.5px] text-slate-500">orders</span>
          </div>
        </div>
      </div>

      <!-- Average order value -->
      <div class="saas-card animate-stagger stagger-3 rounded-2xl bg-[#E0F2FE]/80 border border-sky-200/60 px-3 sm:px-4 py-3.5 sm:py-4 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3.5">
        <div class="w-10 h-10 rounded-full bg-white flex items-center justify-center text-sky-600 shadow-xs shrink-0">
          <i data-lucide="tag" class="w-[18px] h-[18px]"></i>
        </div>
        <div class="min-w-0">
          <div class="text-[12px] font-medium text-slate-600">Avg. order value</div>
          <div class="flex items-baseline gap-1.5 mt-0.5 flex-wrap">
            <span class="font-display text-[21px] font-bold text-slate-900 tracking-tight" data-countup="${stats.aov}" data-count-type="currency">${formatCurrency(stats.aov)}</span>
            <span class="text-[11.5px] text-slate-500">per order</span>
          </div>
        </div>
      </div>

      <!-- Returning customers -->
      <div class="saas-card animate-stagger stagger-4 rounded-2xl bg-[#ECFDF5] border border-emerald-200/60 px-3 sm:px-4 py-3.5 sm:py-4 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3.5">
        <div class="w-10 h-10 rounded-full bg-white flex items-center justify-center text-emerald-600 shadow-xs shrink-0">
          <i data-lucide="heart" class="w-[18px] h-[18px]"></i>
        </div>
        <div class="min-w-0">
          <div class="text-[12px] font-medium text-slate-600">Returning customers</div>
          <div class="flex items-baseline gap-1.5 mt-0.5 flex-wrap">
            <span class="font-display text-[21px] font-bold text-slate-900 tracking-tight" data-countup="${stats.returningRate}" data-count-type="percent">${stats.returningRate}%</span>
            <span class="text-[11.5px] text-slate-500">of buyers</span>
          </div>
        </div>
      </div>
    </section>

    <!-- ROW 2: STORE METRICS (Header + Segmented Pill Switcher + 3x2 Metric Cards) -->
    <section class="animate-stagger stagger-2 space-y-3">
      <div class="flex items-center justify-between gap-3 flex-wrap">
        <h2 class="font-display text-[15.5px] font-semibold text-slate-800">Store metrics</h2>
        <div class="inline-flex items-center bg-slate-100/90 border border-slate-200/70 rounded-full p-0.5">
          ${['Daily', 'Weekly', 'Monthly'].map(p => `
            <button
              data-click="${actions(['setMetricsPeriod', p])}"
              class="px-3.5 py-1 rounded-full text-[12px] transition-all ${uiState.metricsPeriod === p ? 'bg-white text-slate-900 font-semibold shadow-pill' : 'text-slate-500 hover:text-slate-800 font-medium'}"
            >${p}</button>
          `).join('')}
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        ${metrics.map(m => `
          <div class="saas-card bg-white rounded-2xl border border-slate-200/60 px-5 py-4 flex flex-col justify-between min-h-[104px] shadow-card">
            <div class="text-[12px] font-medium text-slate-500">${escapeHTML(m.label)}</div>
            <div class="flex items-end justify-between gap-2 mt-3">
              <div class="font-display text-[25px] font-bold text-slate-900 leading-none tracking-tight">${escapeHTML(m.value)}</div>
              <div class="text-right">
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${m.up ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}">
                  <i data-lucide="${m.up ? 'trending-up' : 'trending-down'}" class="w-3 h-3"></i>
                  ${escapeHTML(m.delta)}
                </span>
                <div class="text-[10.5px] text-slate-400 mt-1">${escapeHTML(m.suffix)}</div>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </section>

    <!-- ROW 3: ASYMMETRIC 8:4 SPLIT (REVENUE BAR CHART + NEEDS ATTENTION PANEL) -->
    <section class="grid grid-cols-1 xl:grid-cols-12 gap-4 animate-stagger stagger-3">

      <!-- LEFT (8 cols): Revenue Bar Chart Card -->
      <div class="xl:col-span-8 bg-white rounded-2xl border border-slate-200/60 p-5 shadow-card flex flex-col justify-between">
        <div>
          <!-- Card Header -->
          <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div class="flex items-center gap-3">
              <h2 class="font-display text-[15.5px] font-semibold text-slate-900">Revenue</h2>
              <span class="h-4 w-px bg-slate-200"></span>
              <div class="relative">
                <button data-click="${actions(['toggleDropdown', 'rev-range-dropdown'])}" aria-controls="rev-range-dropdown" aria-expanded="false" class="flex items-center gap-1.5 text-[12.5px] font-medium text-slate-600 hover:text-primary-600 transition-colors">
                  <span>${escapeHTML(uiState.revenueRange)}</span>
                  <i data-lucide="chevron-down" class="w-3.5 h-3.5 text-slate-400"></i>
                </button>
                <div id="rev-range-dropdown" class="dropdown-panel hidden absolute left-0 top-full mt-2 w-36 bg-white rounded-2xl border border-slate-200/80 shadow-float p-1.5 z-40">
                  ${['This week', 'Last week', 'This month'].map(r => `
                    <button data-click="${actions(['setRevenueRange', r])}" class="w-full text-left px-3 py-1.5 text-[12px] rounded-xl hover:bg-primary-50 hover:text-primary-700 ${uiState.revenueRange === r ? 'bg-primary-50 text-primary-700 font-semibold' : 'text-slate-600'}">${r}</button>
                  `).join('')}
                </div>
              </div>
              ${(uiState.activeDayFilter || uiState.activeCategoryFilter) ? `
                <button data-click="${actions(['clearChartCrossFilters'])}" class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-700 text-[11px] font-semibold hover:bg-primary-100 transition-colors">
                  Filter: ${escapeHTML(uiState.activeDayFilter || uiState.activeCategoryFilter)}
                  <i data-lucide="x" class="w-3 h-3"></i>
                </button>
              ` : ''}
            </div>

            <div class="flex items-baseline gap-1.5">
              <span class="font-display text-[22px] font-bold text-slate-900 tracking-tight">${formatCurrency(stats.totalRevenue, true)}</span>
              <span class="text-[12px] text-slate-400">revenue (total)</span>
            </div>
          </div>

          <!-- Interactive Chart.js Canvas -->
          <div class="relative h-[265px] w-full">
            <canvas id="overview-revenue-chart"></canvas>
          </div>
        </div>

        <!-- Interactive 5-Category Legend Footer (Click to Toggle & Cross-Filter) -->
        <div class="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-5 gap-3">
          ${stats.categoryTotals.map(cat => {
            const isHidden = uiState.hiddenCategories.has(cat.id);
            const isActiveFilter = uiState.activeCategoryFilter === cat.id;
            return `
              <button
                data-click="${actions(['toggleCategorySeries', cat.id])}"
                class="text-left p-2 rounded-xl transition-all ${isActiveFilter ? 'bg-primary-50 ring-1 ring-primary-200' : 'hover:bg-slate-50'} ${isHidden ? 'opacity-40 line-through' : ''}"
                title="Click to filter or toggle ${escapeHTML(cat.id)}"
              >
                <div class="flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500">
                  <span class="w-2 h-2 rounded-full shrink-0" style="background:${cat.color}"></span>
                  <span class="truncate">${escapeHTML(cat.id)}</span>
                </div>
                <div class="font-display text-[14.5px] font-bold text-slate-900 mt-1">${formatCurrency(cat.total, true)}</div>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <!-- RIGHT (4 cols): Needs Attention Card (1:1 Exact 6-Row Operational Feed) -->
      <div class="xl:col-span-4 bg-white rounded-2xl border border-slate-200/60 p-5 shadow-card flex flex-col">
        <div class="flex items-center justify-between mb-3.5">
          <h2 class="font-display text-[15.5px] font-semibold text-slate-900">Needs attention</h2>
          <button data-click="${actions(['openAttentionSummaryDrawer'])}" class="text-[12px] font-medium text-slate-400 hover:text-primary-600 transition-colors">See all</button>
        </div>

        <div class="flex-1 flex flex-col justify-between divide-y divide-slate-100/80">
          ${renderAttentionRow('ban', 'bg-rose-50 text-rose-500', 'Out of stock', 'Bestsellers with zero inventory', stats.attention.outOfStock, 'bg-rose-50 text-rose-600', actions(['navigateTo', 'products', { stockStatus: 'Out of Stock' }]))}
          ${renderAttentionRow('alert-triangle', 'bg-amber-50 text-amber-500', 'Low stock', 'Less than 2 weeks of cover left', stats.attention.lowStock, 'bg-amber-50 text-amber-700', actions(['navigateTo', 'products', { stockStatus: 'Low Stock' }]))}
          ${renderAttentionRow('clock', 'bg-primary-50 text-primary-600', 'Pending reviews', 'New reviews awaiting moderation', stats.attention.pendingReviews, 'bg-primary-50 text-primary-700', 'openReviewsModerationDrawer()')}
          ${renderAttentionRow('x-circle', 'bg-rose-50 text-rose-500', 'Failed payments', 'Orders with declined cards', stats.attention.failedPayments, 'bg-rose-50 text-rose-600', actions(['navigateTo', 'orders', { orderStatus: 'Failed' }]))}
          ${renderAttentionRow('shield-alert', 'bg-slate-100 text-slate-600', 'Refund requests', 'Waiting for approval', stats.attention.refundRequests, 'bg-slate-100 text-slate-700', actions(['navigateTo', 'orders', { orderStatus: 'Refund' }]))}
          ${renderAttentionRow('shopping-cart', 'bg-amber-50 text-amber-600', 'Abandoned carts', 'High-value carts from the last 24h', stats.attention.abandonedCarts, 'bg-amber-50 text-amber-700', actions(['navigateTo', 'analytics']))}
        </div>
      </div>
    </section>

    <!-- ROW 4: INTERACTIVE LIVE ORDERS TABLE (Cross-filtered by Revenue Chart + Full CRUD) -->
    <section class="animate-stagger stagger-4 bg-white rounded-2xl border border-slate-200/60 shadow-card overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div class="flex items-center gap-2">
            <h2 class="font-display text-[15.5px] font-semibold text-slate-900">Recent orders</h2>
            ${uiState.activeDayFilter ? `<span class="px-2 py-0.5 rounded-full bg-primary-50 text-primary-700 text-[11px] font-semibold">Day: ${escapeHTML(uiState.activeDayFilter)}</span>` : ''}
            ${uiState.activeCategoryFilter ? `<span class="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-semibold">Category: ${escapeHTML(uiState.activeCategoryFilter)}</span>` : ''}
          </div>
          <p class="text-[12px] text-slate-400 mt-0.5">Click any chart bar or category above to cross-filter, or manage records directly.</p>
        </div>
        <button data-click="${actions(['openOrderFormModal'])}" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-primary-600 hover:bg-primary-700 text-white text-[12px] font-semibold shadow-xs transition-all">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i>
          Add order
        </button>
      </div>
      <div id="overview-orders-table-mount"></div>
    </section>
  `;

  initOverviewRevenueChart(stats.dayTotals, onDayFilter);
  renderOrdersTable('overview-orders-table-mount', 'overviewOrders', true);
}

export function renderAttentionRow(icon, iconBg, title, subtitle, count, pillCls, binding) {
  return `
    <button data-click="${binding}" class="w-full py-2.5 px-2 -mx-2 rounded-xl hover:bg-slate-50/90 transition-colors flex items-center justify-between gap-3 text-left group">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-8 h-8 rounded-full ${iconBg} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
          <i data-lucide="${icon}" class="w-4 h-4"></i>
        </div>
        <div class="min-w-0">
          <div class="text-[13px] font-semibold text-slate-800 group-hover:text-primary-600 transition-colors truncate">${escapeHTML(title)}</div>
          <div class="text-[11px] text-slate-400 truncate">${escapeHTML(subtitle)}</div>
        </div>
      </div>
      <span class="px-2.5 py-0.5 rounded-full text-[11.5px] font-bold shrink-0 ${pillCls}">${count}</span>
    </button>
  `;
}

export function renderOrdersPage(container) {
  const total = appData.orders.length;
  const completed = appData.orders.filter(o => o.status === 'Completed').length;
  const processing = appData.orders.filter(o => o.status === 'Processing').length;
  const issues = appData.orders.filter(o => o.status === 'Failed' || o.status === 'Refund').length;
  const totalValue = appData.orders.reduce((s, o) => s + Number(o.amount || 0), 0);

  container.innerHTML = `
    <section class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      ${renderMiniKpi('bg-[#EEF2FF] border-primary-100', 'text-primary-600', 'shopping-bag', 'Total Orders', total, 'records', 'number')}
      ${renderMiniKpi('bg-[#ECFDF5] border-emerald-200/60', 'text-emerald-600', 'check-circle-2', 'Completed', completed, 'fulfilled', 'number')}
      ${renderMiniKpi('bg-[#FEF3C7]/75 border-amber-200/60', 'text-amber-600', 'loader', 'Processing', processing, 'in queue', 'number')}
      ${renderMiniKpi('bg-[#FFE4E6]/75 border-rose-200/60', 'text-rose-600', 'alert-circle', 'Failed / Refund', issues, formatCurrency(totalValue, true) + ' vol', 'number')}
    </section>

    <section class="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-card animate-stagger stagger-2">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h2 class="font-display text-[15.5px] font-semibold text-slate-900">Order volume by status & category</h2>
          <p class="text-[12px] text-slate-400">Real-time distribution automatically synchronized with order edits.</p>
        </div>
        <button data-click="${actions(['openOrderFormModal'])}" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary-600 hover:bg-primary-700 text-white text-[12.5px] font-semibold shadow-xs transition-all">
          <i data-lucide="plus" class="w-4 h-4"></i>
          Create order
        </button>
      </div>
      <div class="h-[200px] w-full">
        <canvas id="orders-breakdown-chart"></canvas>
      </div>
    </section>

    <section class="bg-white rounded-2xl border border-slate-200/60 shadow-card overflow-hidden animate-stagger stagger-3">
      <div id="orders-main-table-mount"></div>
    </section>
  `;

  initOrdersBreakdownChart();
  renderOrdersTable('orders-main-table-mount', 'orders', false);
}

export function renderAnalyticsPage(container) {
  const totalVisits = appData.campaigns.reduce((s, c) => s + Number(c.visits || 0), 0);
  const totalConv = appData.campaigns.reduce((s, c) => s + Number(c.conversions || 0), 0);
  const totalRev = appData.campaigns.reduce((s, c) => s + Number(c.revenue || 0), 0);
  const avgRoas = appData.campaigns.length ? (appData.campaigns.reduce((s, c) => s + Number(c.roas || 0), 0) / appData.campaigns.length).toFixed(1) : '0.0';

  container.innerHTML = `
    <section class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      ${renderMiniKpi('bg-[#EEF2FF] border-primary-100', 'text-primary-600', 'mouse-pointer-click', 'Total Visits', totalVisits, 'sessions', 'number')}
      ${renderMiniKpi('bg-[#ECFDF5] border-emerald-200/60', 'text-emerald-600', 'target', 'Conversions', totalConv, ((totalConv / Math.max(1, totalVisits)) * 100).toFixed(1) + '% CVR', 'number')}
      ${renderMiniKpi('bg-[#E0F2FE]/80 border-sky-200/60', 'text-sky-600', 'dollar-sign', 'Attributed Revenue', totalRev, 'campaigns', 'currency-compact')}
      ${renderMiniKpi('bg-[#FEF3C7]/75 border-amber-200/60', 'text-amber-600', 'zap', 'Average ROAS', avgRoas + 'x', 'return on ad spend', 'static')}
    </section>

    <section class="grid grid-cols-1 xl:grid-cols-12 gap-4 animate-stagger stagger-2">
      <!-- Smooth Area Trend Chart -->
      <div class="xl:col-span-8 bg-white rounded-2xl border border-slate-200/60 p-5 shadow-card">
        <div class="flex items-center justify-between mb-4">
          <div>
            <h2 class="font-display text-[15.5px] font-semibold text-slate-900">Revenue & Conversion Velocity</h2>
            <p class="text-[12px] text-slate-400">Interactive dual-metric trajectory — click legend items to toggle series.</p>
          </div>
        </div>
        <div class="h-[260px] w-full">
          <canvas id="analytics-trend-chart"></canvas>
        </div>
      </div>

      <!-- Category Share Doughnut Chart -->
      <div class="xl:col-span-4 bg-white rounded-2xl border border-slate-200/60 p-5 shadow-card flex flex-col">
        <div class="mb-3">
          <h2 class="font-display text-[15.5px] font-semibold text-slate-900">Category Share</h2>
          <p class="text-[12px] text-slate-400">Live proportion from active orders</p>
        </div>
        <div class="flex-1 min-h-[240px] relative">
          <canvas id="analytics-doughnut-chart"></canvas>
        </div>
      </div>
    </section>

    <section class="bg-white rounded-2xl border border-slate-200/60 shadow-card overflow-hidden animate-stagger stagger-3">
      <div class="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="font-display text-[15.5px] font-semibold text-slate-900">Acquisition Channels & Campaigns</h2>
          <p class="text-[12px] text-slate-400">Track marketing attribution, edit ROAS targets, or launch new channels.</p>
        </div>
        <button data-click="${actions(['openCampaignFormModal'])}" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-primary-600 hover:bg-primary-700 text-white text-[12px] font-semibold shadow-xs transition-all">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i>
          Add campaign
        </button>
      </div>
      <div id="campaigns-table-mount"></div>
    </section>
  `;

  initAnalyticsCharts();
  renderCampaignsTable();
}

export function renderCustomersPage(container) {
  const total = appData.customers.length;
  const vips = appData.customers.filter(c => c.tier === 'VIP').length;
  const totalLtv = appData.customers.reduce((s, c) => s + Number(c.spent || 0), 0);
  const avgLtv = total ? totalLtv / total : 0;

  container.innerHTML = `
    <section class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      ${renderMiniKpi('bg-[#EEF2FF] border-primary-100', 'text-primary-600', 'users', 'Total Customers', total, 'active profiles', 'number')}
      ${renderMiniKpi('bg-[#FEF3C7]/75 border-amber-200/60', 'text-amber-600', 'crown', 'VIP Members', vips, 'top tier', 'number')}
      ${renderMiniKpi('bg-[#ECFDF5] border-emerald-200/60', 'text-emerald-600', 'wallet', 'Lifetime Revenue', totalLtv, 'total spent', 'currency-compact')}
      ${renderMiniKpi('bg-[#E0F2FE]/80 border-sky-200/60', 'text-sky-600', 'trending-up', 'Avg. Customer LTV', avgLtv, 'per buyer', 'currency')}
    </section>

    <section class="bg-white rounded-2xl border border-slate-200/60 shadow-card overflow-hidden animate-stagger stagger-2">
      <div class="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="font-display text-[15.5px] font-semibold text-slate-900">Customer Accounts</h2>
          <p class="text-[12px] text-slate-400">Manage tiers, inspect purchase profiles, or onboard new customers.</p>
        </div>
        <button data-click="${actions(['openCustomerFormModal'])}" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-primary-600 hover:bg-primary-700 text-white text-[12px] font-semibold shadow-xs transition-all">
          <i data-lucide="user-plus" class="w-3.5 h-3.5"></i>
          Add customer
        </button>
      </div>
      <div id="customers-table-mount"></div>
    </section>
  `;

  renderCustomersTable();
}

export function renderProductsPage(container) {
  const total = appData.products.length;
  const inStock = appData.products.filter(p => Number(p.stock) > 12).length;
  const lowStock = appData.products.filter(p => Number(p.stock) > 0 && Number(p.stock) <= 12).length;
  const outStock = appData.products.filter(p => Number(p.stock) === 0).length;

  container.innerHTML = `
    <section class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      ${renderMiniKpi('bg-[#EEF2FF] border-primary-100', 'text-primary-600', 'package', 'Total SKUs', total, 'catalog items', 'number')}
      ${renderMiniKpi('bg-[#ECFDF5] border-emerald-200/60', 'text-emerald-600', 'check-circle', 'Healthy Stock', inStock, '> 12 units', 'number')}
      ${renderMiniKpi('bg-[#FEF3C7]/75 border-amber-200/60', 'text-amber-600', 'alert-triangle', 'Low Stock', lowStock, 'needs restock', 'number')}
      ${renderMiniKpi('bg-[#FFE4E6]/75 border-rose-200/60', 'text-rose-600', 'ban', 'Out of Stock', outStock, '0 units left', 'number')}
    </section>

    <section class="bg-white rounded-2xl border border-slate-200/60 shadow-card overflow-hidden animate-stagger stagger-2">
      <div class="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="font-display text-[15.5px] font-semibold text-slate-900">Product Catalog & Stock Control</h2>
          <p class="text-[12px] text-slate-400">Stock adjustments automatically update the Overview "Needs attention" alerts.</p>
        </div>
        <button data-click="${actions(['openProductFormModal'])}" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-primary-600 hover:bg-primary-700 text-white text-[12px] font-semibold shadow-xs transition-all">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i>
          Add product
        </button>
      </div>
      <div id="products-table-mount"></div>
    </section>
  `;

  renderProductsTable();
}

function renderMiniKpi(cardClasses, iconColor, icon, label, value, suffix, countType) {
  const displayVal = countType === 'currency-compact' ? formatCurrency(value, true)
    : countType === 'currency' ? formatCurrency(value)
    : countType === 'number' ? formatNumber(value) : value;
  const dataAttr = countType !== 'static' ? `data-countup="${value}" data-count-type="${countType}"` : '';
  return `
    <div class="saas-card animate-stagger rounded-2xl ${cardClasses} border px-4 py-4 flex items-center gap-3.5">
      <div class="w-10 h-10 rounded-full bg-white flex items-center justify-center ${iconColor} shadow-xs shrink-0">
        <i data-lucide="${icon}" class="w-[18px] h-[18px]"></i>
      </div>
      <div class="min-w-0">
        <div class="text-[12px] font-medium text-slate-600">${escapeHTML(label)}</div>
        <div class="flex items-baseline gap-1.5 mt-0.5 flex-wrap">
          <span class="font-display text-[21px] font-bold text-slate-900 tracking-tight" ${dataAttr}>${escapeHTML(displayVal)}</span>
          <span class="text-[11.5px] text-slate-500">${escapeHTML(suffix)}</span>
        </div>
      </div>
    </div>
  `;
}
